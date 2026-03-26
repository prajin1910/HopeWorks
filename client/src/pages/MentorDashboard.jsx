import { useState, useEffect } from 'react';
import { getAllResumes, getResumeFile, rankResumes } from '../api';
import Navbar from '../components/Navbar';
import { FiFile, FiDownload, FiSearch, FiAward, FiStar, FiTrendingUp, FiChevronUp, FiChevronDown, FiZap } from 'react-icons/fi';

const MentorDashboard = () => {
  const [resumes, setResumes] = useState([]);
  const [rankings, setRankings] = useState(null);
  const [criteria, setCriteria] = useState('');
  const [loading, setLoading] = useState(true);
  const [ranking, setRanking] = useState(false);
  const [error, setError] = useState('');
  const [activeView, setActiveView] = useState('resumes'); // 'resumes' or 'rankings'
  const [expandedRank, setExpandedRank] = useState(null);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const res = await getAllResumes();
      setResumes(res.data.resumes);
    } catch (err) {
      setError('Failed to fetch resumes');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (resumeId, originalName) => {
    try {
      const res = await getResumeFile(resumeId);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = originalName;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download resume');
    }
  };

  const handleRank = async (customCriteria = '') => {
    setRanking(true);
    setError('');
    try {
      const res = await rankResumes(customCriteria || criteria);
      setRankings(res.data);
      setActiveView('rankings');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to rank resumes');
    } finally {
      setRanking(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 85) return '#10b981';
    if (score >= 70) return '#f59e0b';
    if (score >= 50) return '#f97316';
    return '#ef4444';
  };

  const getMedalEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  return (
    <div className="dashboard-page">
      <Navbar />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1>Mentor Dashboard 🎓</h1>
          <p>View submitted resumes and use AI to rank candidates</p>
        </div>

        {/* AI Ranking Section */}
        <div className="card ai-card">
          <div className="card-header">
            <FiZap className="card-icon ai-icon" />
            <h2>AI Resume Ranking</h2>
          </div>
          <div className="ai-controls">
            <div className="ai-input-row">
              <div className="input-group search-input">
                <FiSearch className="input-icon" />
                <input
                  type="text"
                  placeholder='Enter criteria (e.g., "top app developer", "best web developer") or leave empty for overall ranking'
                  value={criteria}
                  onChange={(e) => setCriteria(e.target.value)}
                />
              </div>
              <button
                className="btn-ai"
                onClick={() => handleRank()}
                disabled={ranking || resumes.length === 0}
              >
                {ranking ? <span className="spinner-sm"></span> : <FiTrendingUp />}
                {ranking ? 'Analyzing...' : 'Rank Resumes'}
              </button>
            </div>
            <div className="quick-filters">
              <span>Quick:</span>
              {['Top Resumes', 'Top App Developer', 'Top Web Developer', 'Best Problem Solver', 'Best in Data Science'].map((q) => (
                <button
                  key={q}
                  className="chip"
                  onClick={() => { setCriteria(q); handleRank(q); }}
                  disabled={ranking}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* View Switcher */}
        <div className="view-switcher">
          <button
            className={`view-btn ${activeView === 'resumes' ? 'active' : ''}`}
            onClick={() => setActiveView('resumes')}
          >
            <FiFile /> All Resumes ({resumes.length})
          </button>
          {rankings && (
            <button
              className={`view-btn ${activeView === 'rankings' ? 'active' : ''}`}
              onClick={() => setActiveView('rankings')}
            >
              <FiAward /> AI Rankings
            </button>
          )}
        </div>

        {error && <div className="error-msg">{error}</div>}

        {/* Resumes List */}
        {activeView === 'resumes' && (
          <div className="resumes-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading resumes...</p>
              </div>
            ) : resumes.length === 0 ? (
              <div className="empty-state">
                <FiFile className="empty-icon" />
                <h3>No Resumes Submitted Yet</h3>
                <p>Students haven't submitted any resumes to placement yet.</p>
              </div>
            ) : (
              <div className="resume-table-wrapper">
                <table className="resume-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>File</th>
                      <th>Uploaded</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumes.map((r, i) => (
                      <tr key={r._id}>
                        <td className="row-num">{i + 1}</td>
                        <td className="student-name">{r.userId?.name || 'Unknown'}</td>
                        <td className="student-email">{r.userId?.email || 'Unknown'}</td>
                        <td className="file-name">{r.originalName}</td>
                        <td className="upload-date">
                          {new Date(r.uploadedAt).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          })}
                        </td>
                        <td>
                          <button
                            className="btn-icon"
                            onClick={() => handleDownload(r._id, r.originalName)}
                            title="Download Resume"
                          >
                            <FiDownload />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* AI Rankings View */}
        {activeView === 'rankings' && rankings && (
          <div className="rankings-view">
            <div className="rankings-header">
              <h3>
                <FiAward /> Rankings by: <span className="criteria-tag">{rankings.criteria}</span>
              </h3>
              <p>{rankings.totalResumes} resume{rankings.totalResumes !== 1 ? 's' : ''} analyzed</p>
            </div>

            <div className="rankings-list">
              {rankings.rankings?.map((r, i) => (
                <div
                  key={i}
                  className={`rank-card ${expandedRank === i ? 'expanded' : ''} ${r.rank <= 3 ? 'top-three' : ''}`}
                  onClick={() => setExpandedRank(expandedRank === i ? null : i)}
                >
                  <div className="rank-main">
                    <div className="rank-medal">
                      <span className="medal">{getMedalEmoji(r.rank)}</span>
                    </div>
                    <div className="rank-info">
                      <h4>{r.name}</h4>
                      <p>{r.email}</p>
                    </div>
                    <div className="rank-score">
                      <div className="score-circle" style={{ '--score-color': getScoreColor(r.score) }}>
                        <span className="score-value">{r.score}</span>
                        <span className="score-label">Score</span>
                      </div>
                    </div>
                    <div className="rank-expand">
                      {expandedRank === i ? <FiChevronUp /> : <FiChevronDown />}
                    </div>
                  </div>

                  {expandedRank === i && (
                    <div className="rank-details">
                      <p className="rank-summary">{r.summary}</p>
                      <div className="rank-tags">
                        <div className="tag-group">
                          <h5><FiStar /> Strengths</h5>
                          <div className="tags">
                            {r.strengths?.map((s, j) => (
                              <span key={j} className="tag tag-green">{s}</span>
                            ))}
                          </div>
                        </div>
                        {r.improvements?.length > 0 && (
                          <div className="tag-group">
                            <h5><FiTrendingUp /> Areas to Improve</h5>
                            <div className="tags">
                              {r.improvements?.map((s, j) => (
                                <span key={j} className="tag tag-amber">{s}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {r.resumeId && (
                        <button
                          className="btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            const matchedResume = resumes.find(res => res._id === r.resumeId);
                            if (matchedResume) handleDownload(r.resumeId, matchedResume.originalName);
                          }}
                        >
                          <FiDownload /> Download Resume
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {rankings.rawResponse && !rankings.rankings && (
              <div className="raw-response">
                <h4>AI Response:</h4>
                <pre>{rankings.rawResponse}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MentorDashboard;
