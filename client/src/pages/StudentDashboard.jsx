import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { uploadResume, submitResume, getMyResume } from '../api';
import Navbar from '../components/Navbar';
import { FiUploadCloud, FiFile, FiCheck, FiRefreshCw, FiSend } from 'react-icons/fi';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [resume, setResume] = useState(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    fetchResume();
  }, []);

  const fetchResume = async () => {
    try {
      const res = await getMyResume();
      setResume(res.data.resume);
    } catch (err) {
      console.error('Error fetching resume:', err);
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (selected.type !== 'application/pdf') {
        setMessage({ text: 'Only PDF files are allowed', type: 'error' });
        return;
      }
      setFile(selected);
      setMessage({ text: '', type: '' });
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) {
      if (dropped.type !== 'application/pdf') {
        setMessage({ text: 'Only PDF files are allowed', type: 'error' });
        return;
      }
      setFile(dropped);
      setMessage({ text: '', type: '' });
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage({ text: 'Please select a PDF file first', type: 'error' });
      return;
    }

    setUploading(true);
    setMessage({ text: '', type: '' });

    try {
      const formData = new FormData();
      formData.append('resume', file);
      await uploadResume(formData);
      setFile(null);
      setMessage({ text: resume ? 'Resume replaced successfully!' : 'Resume uploaded successfully!', type: 'success' });
      fetchResume();
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Upload failed', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setMessage({ text: '', type: '' });

    try {
      await submitResume();
      setMessage({ text: 'Resume submitted to placement successfully! 🎉', type: 'success' });
      fetchResume();
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Submission failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-page">
      <Navbar />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1>Welcome, {user?.name}! 👋</h1>
          <p>Upload your resume and submit it to the placement cell</p>
        </div>

        <div className="dashboard-grid">
          {/* Upload Section */}
          <div className="card upload-card">
            <div className="card-header">
              <FiUploadCloud className="card-icon" />
              <h2>{resume ? 'Replace Resume' : 'Upload Resume'}</h2>
            </div>

            <div
              className={`drop-zone ${dragOver ? 'drag-over' : ''} ${file ? 'has-file' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-input').click()}
            >
              <input
                id="file-input"
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                hidden
              />
              {file ? (
                <div className="file-preview">
                  <FiFile className="file-icon" />
                  <p className="file-name">{file.name}</p>
                  <p className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <div className="drop-content">
                  <FiUploadCloud className="drop-icon" />
                  <p>Drag & drop your resume here</p>
                  <span>or click to browse</span>
                  <span className="file-hint">PDF files only (max 10MB)</span>
                </div>
              )}
            </div>

            <button
              className="btn-primary"
              onClick={handleUpload}
              disabled={!file || uploading}
            >
              {uploading ? <span className="spinner-sm"></span> : <FiUploadCloud />}
              {uploading ? 'Uploading...' : (resume ? 'Replace Resume' : 'Upload Resume')}
            </button>
          </div>

          {/* Status Section */}
          <div className="card status-card">
            <div className="card-header">
              <FiFile className="card-icon" />
              <h2>Resume Status</h2>
            </div>

            {resume ? (
              <div className="resume-status">
                <div className="status-item">
                  <span className="status-label">File</span>
                  <span className="status-value">{resume.originalName}</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Uploaded</span>
                  <span className="status-value">
                    {new Date(resume.uploadedAt).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </span>
                </div>
                <div className="status-item">
                  <span className="status-label">Status</span>
                  <span className={`status-badge ${resume.submittedToPlacement ? 'submitted' : 'pending'}`}>
                    {resume.submittedToPlacement ? (
                      <><FiCheck /> Submitted to Placement</>
                    ) : (
                      <><FiRefreshCw /> Not yet submitted</>
                    )}
                  </span>
                </div>

                {!resume.submittedToPlacement && (
                  <button
                    className="btn-submit"
                    onClick={handleSubmit}
                    disabled={submitting}
                  >
                    {submitting ? <span className="spinner-sm"></span> : <FiSend />}
                    {submitting ? 'Submitting...' : 'Submit to Placement'}
                  </button>
                )}

                {resume.submittedToPlacement && (
                  <div className="submitted-info">
                    <p>✅ Your resume has been submitted! The mentor can now review it.</p>
                    <p className="hint">You can still replace your resume by uploading a new one.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="no-resume">
                <FiFile className="empty-icon" />
                <p>No resume uploaded yet</p>
                <span>Upload your resume to get started</span>
              </div>
            )}
          </div>
        </div>

        {message.text && (
          <div className={`toast ${message.type}`}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
