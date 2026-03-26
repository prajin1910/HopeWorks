const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Resume = require('../models/Resume');
const { protect, adminOnly, studentOnly } = require('../middleware/auth');

const router = express.Router();

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${req.user.id}_${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Upload / Replace Resume (Student)
router.post('/upload', protect, studentOnly, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    // Delete old resume file if exists
    const existingResume = await Resume.findOne({ userId: req.user.id });
    if (existingResume) {
      const oldPath = path.join(__dirname, '..', existingResume.filePath);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      existingResume.fileName = req.file.filename;
      existingResume.filePath = `uploads/${req.file.filename}`;
      existingResume.originalName = req.file.originalname;
      existingResume.submittedToPlacement = false;
      existingResume.uploadedAt = new Date();
      await existingResume.save();
      return res.status(200).json({ message: 'Resume replaced successfully', resume: existingResume });
    }

    const resume = new Resume({
      userId: req.user.id,
      fileName: req.file.filename,
      filePath: `uploads/${req.file.filename}`,
      originalName: req.file.originalname
    });

    await resume.save();
    res.status(201).json({ message: 'Resume uploaded successfully', resume });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Error uploading resume' });
  }
});

// Submit Resume to Placement (Student)
router.put('/submit', protect, studentOnly, async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user.id });
    if (!resume) {
      return res.status(404).json({ message: 'No resume found. Please upload a resume first.' });
    }

    resume.submittedToPlacement = true;
    await resume.save();

    res.status(200).json({ message: 'Resume submitted to placement successfully', resume });
  } catch (error) {
    console.error('Submit error:', error);
    res.status(500).json({ message: 'Error submitting resume' });
  }
});

// Get My Resume (Student)
router.get('/mine', protect, studentOnly, async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user.id });
    res.status(200).json({ resume: resume || null });
  } catch (error) {
    console.error('Get resume error:', error);
    res.status(500).json({ message: 'Error fetching resume' });
  }
});

// Get All Submitted Resumes (Admin/Mentor)
router.get('/all', protect, adminOnly, async (req, res) => {
  try {
    const resumes = await Resume.find({ submittedToPlacement: true })
      .populate('userId', 'name email')
      .sort({ uploadedAt: -1 });

    res.status(200).json({ resumes });
  } catch (error) {
    console.error('Get all resumes error:', error);
    res.status(500).json({ message: 'Error fetching resumes' });
  }
});

// Download Resume File (Admin/Mentor)
router.get('/file/:id', protect, adminOnly, async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    const filePath = path.join(__dirname, '..', resume.filePath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Resume file not found' });
    }

    res.download(filePath, resume.originalName);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ message: 'Error downloading resume' });
  }
});

module.exports = router;
