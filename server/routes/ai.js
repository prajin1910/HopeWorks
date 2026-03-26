const express = require('express');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const Resume = require('../models/Resume');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

// Extract text from PDF
async function extractPdfText(filePath) {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text || '';
  } catch (error) {
    console.error('PDF parse error:', error);
    return '';
  }
}

// Call Gemini API
async function callGemini(prompt) {
  const response = await fetch(`${GEMINI_API_URL}?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', errorText);
    throw new Error('Failed to get AI response');
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// AI Rank Resumes (Admin/Mentor)
router.post('/rank', protect, adminOnly, async (req, res) => {
  try {
    const { criteria } = req.body; // optional criteria like "top app developer"

    const resumes = await Resume.find({ submittedToPlacement: true })
      .populate('userId', 'name email');

    if (resumes.length === 0) {
      return res.status(404).json({ message: 'No submitted resumes found' });
    }

    // Extract text from all resumes
    const resumeData = [];
    for (const resume of resumes) {
      const filePath = path.join(__dirname, '..', resume.filePath);
      if (fs.existsSync(filePath)) {
        const text = await extractPdfText(filePath);
        if (text.trim()) {
          resumeData.push({
            id: resume._id.toString(),
            name: resume.userId?.name || 'Unknown',
            email: resume.userId?.email || 'Unknown',
            resumeText: text.substring(0, 3000) // Limit text length
          });
        }
      }
    }

    if (resumeData.length === 0) {
      return res.status(400).json({ message: 'Could not extract text from any resumes' });
    }

    // Build prompt
    let prompt = '';
    if (criteria && criteria.trim()) {
      prompt = `You are an expert recruitment AI. Analyze the following ${resumeData.length} resumes and rank them based on this specific criteria: "${criteria}".

For each resume, evaluate how well the candidate matches the criteria. Consider relevant skills, experience, projects, and qualifications.

`;
    } else {
      prompt = `You are an expert recruitment AI. Analyze the following ${resumeData.length} resumes and rank them from best to worst based on overall quality.

Consider: education, skills, projects, experience, achievements, and presentation quality.

`;
    }

    prompt += `Return the results as a JSON array (and nothing else, no markdown fences) with this exact format:
[
  {
    "rank": 1,
    "name": "Student Name",
    "email": "student@email.com",
    "score": 92,
    "summary": "Brief 1-2 sentence summary of why this resume ranks at this position",
    "strengths": ["strength1", "strength2"],
    "improvements": ["area to improve"]
  }
]

Here are the resumes:

`;

    resumeData.forEach((r, i) => {
      prompt += `--- RESUME ${i + 1} ---
Name: ${r.name}
Email: ${r.email}
Content:
${r.resumeText}

`;
    });

    const aiResponse = await callGemini(prompt);

    // Parse JSON from AI response
    let rankings;
    try {
      // Try to extract JSON from the response
      let jsonStr = aiResponse.trim();
      // Remove markdown code fences if present
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
      }
      rankings = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiResponse);
      return res.status(200).json({
        rankings: null,
        rawResponse: aiResponse,
        message: 'AI provided a response but it could not be parsed as structured data'
      });
    }

    // Add resume IDs back to rankings
    rankings = rankings.map(rank => {
      const match = resumeData.find(r =>
        r.email.toLowerCase() === rank.email?.toLowerCase() ||
        r.name.toLowerCase() === rank.name?.toLowerCase()
      );
      return {
        ...rank,
        resumeId: match?.id || null
      };
    });

    res.status(200).json({
      rankings,
      criteria: criteria || 'Overall Quality',
      totalResumes: resumeData.length
    });
  } catch (error) {
    console.error('AI ranking error:', error);
    res.status(500).json({ message: 'Error ranking resumes with AI' });
  }
});

module.exports = router;
