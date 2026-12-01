import { Link } from 'react-router-dom';
import { salaryText, timeAgo, type Job } from '../features/jobs/jobsApi';

export default function JobCard({ job }: { job: Job }) {
  return (
    <Link to={`/jobs/${job._id}`} className="card job-card">
      <div className="logo">{job.company[0]}</div>
      <div className="stack grow">
        <div>
          <h3>{job.title}</h3>
          <span className="muted">{job.company}</span>
        </div>
        <div className="row meta">
          <span>📍 {job.location}</span>
          <span>💼 {job.experienceMin}–{job.experienceMax} yrs</span>
          <span>💰 {salaryText(job)}</span>
        </div>
        <div className="row">
          <span className="badge">{job.type}</span>
          <span className="badge alt">{job.workMode}</span>
          {job.skills.slice(0, 4).map((s) => (
            <span key={s} className="chip">{s}</span>
          ))}
        </div>
      </div>
      <small className="muted">{timeAgo(job.createdAt)}</small>
    </Link>
  );
}
