import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { salaryText, timeAgo, useApplyMutation, useGetJobQuery, useToggleSaveMutation } from '../features/jobs/jobsApi';
import { useAppSelector } from '../app/store';
import { errorMessage } from '../app/api';

export default function JobDetailPage() {
  const { id = '' } = useParams();
  const { data, isLoading, isError } = useGetJobQuery(id);
  const user = useAppSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const [showApply, setShowApply] = useState(false);
  const [resumeUrl, setResumeUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [error, setError] = useState('');
  const [apply, applyState] = useApplyMutation();
  const [toggleSave] = useToggleSaveMutation();

  if (isLoading) return <div className="container muted">Loading…</div>;
  if (isError || !data) return <div className="container error">Job not found.</div>;
  const { job, applied, saved } = data;
  const isCandidate = user?.role === 'candidate';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apply({ id, resumeUrl, coverLetter }).unwrap();
      setShowApply(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="container detail-layout">
      <div className="stack">
        <Link to="/" className="muted">← All jobs</Link>
        <div className="card stack">
          <div className="row">
            <div className="logo lg">{job.company[0]}</div>
            <div>
              <h1>{job.title}</h1>
              <p className="muted">{job.company} · Posted {timeAgo(job.createdAt)}</p>
            </div>
          </div>
          <div className="row meta">
            <span>📍 {job.location}</span>
            <span>💼 {job.experienceMin}–{job.experienceMax} yrs</span>
            <span>💰 {salaryText(job)}</span>
            <span className="badge">{job.type}</span>
            <span className="badge alt">{job.workMode}</span>
          </div>
          {job.status === 'closed' && <p className="error">This job is no longer accepting applications.</p>}
          <h3>Job description</h3>
          <p className="pre">{job.description}</p>
          <h3>Skills</h3>
          <div className="row">{job.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div>
        </div>
      </div>

      <aside className="card stack sticky">
        {!user && (
          <>
            <p>Log in as a candidate to apply.</p>
            <button className="btn primary" onClick={() => navigate('/login', { state: { from: `/jobs/${id}` } })}>Log in to apply</button>
          </>
        )}
        {isCandidate && (
          <>
            {applied ? (
              <p className="success">✓ You have applied to this job</p>
            ) : (
              <button className="btn primary" disabled={job.status !== 'open'} onClick={() => setShowApply(true)}>Apply now</button>
            )}
            <button className="btn" onClick={() => toggleSave(id)}>{saved ? '★ Saved' : '☆ Save job'}</button>
          </>
        )}
        {user?.role === 'employer' && <p className="muted">You are signed in as an employer.</p>}
      </aside>

      {showApply && (
        <div className="modal-backdrop" onClick={() => setShowApply(false)}>
          <form className="card modal stack" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <h2>Apply to {job.title}</h2>
            <label>
              Resume link
              <input type="url" placeholder="https://drive.google.com/…" value={resumeUrl} onChange={(e) => setResumeUrl(e.target.value)} required />
            </label>
            <label>
              Cover letter (optional)
              <textarea rows={5} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} maxLength={3000} />
            </label>
            {error && <p className="error">{error}</p>}
            <div className="row">
              <button className="btn primary" disabled={applyState.isLoading}>Submit application</button>
              <button type="button" className="btn" onClick={() => setShowApply(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
