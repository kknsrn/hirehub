import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../app/store';
import {
  useDeleteJobMutation,
  useJobApplicationsQuery,
  useMyApplicationsQuery,
  useMyJobsQuery,
  useSavedJobsQuery,
  useSetAppStatusMutation,
  useWithdrawMutation,
  type AppStatus,
} from '../features/jobs/jobsApi';
import JobCard from '../components/JobCard';

const STATUSES: AppStatus[] = ['applied', 'shortlisted', 'rejected', 'hired'];

export default function DashboardPage() {
  const role = useAppSelector((s) => s.auth.user?.role);
  return role === 'employer' ? <EmployerDashboard /> : <CandidateDashboard />;
}

function CandidateDashboard() {
  const [tab, setTab] = useState<'applications' | 'saved'>('applications');
  const { data: apps = [], isLoading } = useMyApplicationsQuery();
  const { data: saved = [] } = useSavedJobsQuery();
  const [withdraw] = useWithdrawMutation();
  const counts = STATUSES.map((s) => [s, apps.filter((a) => a.status === s).length] as const);

  return (
    <div className="container">
      <h1>My dashboard</h1>
      <div className="stats">
        {counts.map(([s, n]) => (
          <div key={s} className="card"><span className={`status ${s}`}>{s}</span><strong>{n}</strong></div>
        ))}
      </div>
      <div className="row tabs">
        <button className={`btn ${tab === 'applications' ? 'primary' : ''}`} onClick={() => setTab('applications')}>Applications ({apps.length})</button>
        <button className={`btn ${tab === 'saved' ? 'primary' : ''}`} onClick={() => setTab('saved')}>Saved jobs ({saved.length})</button>
      </div>
      {tab === 'applications' ? (
        <div className="stack">
          {isLoading && <p className="muted">Loading…</p>}
          {!isLoading && apps.length === 0 && <div className="empty card">You haven't applied anywhere yet. <Link to="/">Browse jobs</Link></div>}
          {apps.map((a) => (
            <div key={a._id} className="card row between">
              <div>
                <Link to={`/jobs/${a.job._id}`}><strong>{a.job.title}</strong></Link>
                <div className="muted">{a.job.company} · {a.job.location} · Applied {new Date(a.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="row">
                <span className={`status ${a.status}`}>{a.status}</span>
                {a.status === 'applied' && <button className="btn sm danger" onClick={() => confirm('Withdraw this application?') && withdraw(a._id)}>Withdraw</button>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="stack">
          {saved.length === 0 && <div className="empty card">No saved jobs.</div>}
          {saved.map((j) => <JobCard key={j._id} job={j} />)}
        </div>
      )}
    </div>
  );
}

function EmployerDashboard() {
  const { data: jobs = [], isLoading } = useMyJobsQuery();
  const [selected, setSelected] = useState<string | null>(null);
  const [deleteJob] = useDeleteJobMutation();
  const totalApplicants = jobs.reduce((n, j) => n + (j.applicants.total || 0), 0);

  return (
    <div className="container">
      <div className="page-head">
        <h1>Employer dashboard</h1>
        <Link to="/jobs/new" className="btn primary">+ Post a job</Link>
      </div>
      <div className="stats">
        <div className="card"><span className="muted">Jobs posted</span><strong>{jobs.length}</strong></div>
        <div className="card"><span className="muted">Open jobs</span><strong>{jobs.filter((j) => j.status === 'open').length}</strong></div>
        <div className="card"><span className="muted">Total applicants</span><strong>{totalApplicants}</strong></div>
        <div className="card"><span className="muted">Hired</span><strong>{jobs.reduce((n, j) => n + (j.applicants.hired || 0), 0)}</strong></div>
      </div>
      {isLoading && <p className="muted">Loading…</p>}
      {!isLoading && jobs.length === 0 && <div className="empty card">No jobs yet. Post your first job!</div>}
      <div className="table-wrap">
        {jobs.length > 0 && (
          <table>
            <thead><tr><th>Job</th><th>Status</th><th>Applicants</th><th>Shortlisted</th><th /></tr></thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j._id} className={selected === j._id ? 'selected' : ''}>
                  <td><Link to={`/jobs/${j._id}`}>{j.title}</Link><div className="muted small">{j.location}</div></td>
                  <td><span className={`status ${j.status}`}>{j.status}</span></td>
                  <td>{j.applicants.total || 0}</td>
                  <td>{j.applicants.shortlisted || 0}</td>
                  <td><div className="row">
                    <button className="btn sm primary" onClick={() => setSelected(j._id)}>View applicants</button>
                    <Link className="btn sm" to={`/jobs/${j._id}/edit`}>Edit</Link>
                    <button className="btn sm danger" onClick={() => confirm('Delete this job and all its applications?') && deleteJob(j._id)}>Delete</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {selected && <Applicants jobId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function Applicants({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const { data, isLoading } = useJobApplicationsQuery(jobId);
  const [setStatus] = useSetAppStatusMutation();
  return (
    <section className="card stack applicants">
      <div className="row between">
        <h2>Applicants {data && `— ${data.job.title}`}</h2>
        <button className="btn sm" onClick={onClose}>Close</button>
      </div>
      {isLoading && <p className="muted">Loading…</p>}
      {data?.applications.length === 0 && <p className="muted">No applications yet.</p>}
      {data?.applications.map((a) => (
        <div key={a._id} className="applicant">
          <div className="grow">
            <strong>{a.candidate.name}</strong> <span className="muted">· {a.candidate.email}</span>
            {a.candidate.headline && <div className="muted small">{a.candidate.headline}</div>}
            {a.coverLetter && <p className="pre small">{a.coverLetter}</p>}
            <a href={a.resumeUrl} target="_blank" rel="noreferrer">View resume ↗</a>
          </div>
          <select value={a.status} onChange={(e) => setStatus({ id: a._id, status: e.target.value as AppStatus })}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      ))}
    </section>
  );
}
