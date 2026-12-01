import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGetJobQuery, useSaveJobMutation, type JobInput } from '../features/jobs/jobsApi';
import { errorMessage } from '../app/api';

const EMPTY: JobInput = {
  title: '',
  location: '',
  type: 'full-time',
  workMode: 'hybrid',
  experienceMin: 0,
  experienceMax: 3,
  salaryMin: 0,
  salaryMax: 0,
  skills: [],
  description: '',
  status: 'open',
};

export default function JobFormPage() {
  const { id } = useParams();
  const { data } = useGetJobQuery(id!, { skip: !id });
  const [form, setForm] = useState<JobInput>(EMPTY);
  const [skillsText, setSkillsText] = useState('');
  const [error, setError] = useState('');
  const [save, { isLoading }] = useSaveJobMutation();
  const navigate = useNavigate();

  useEffect(() => {
    if (data) {
      const { job } = data;
      setForm({
        title: job.title, location: job.location, type: job.type, workMode: job.workMode,
        experienceMin: job.experienceMin, experienceMax: job.experienceMax, salaryMin: job.salaryMin,
        salaryMax: job.salaryMax, skills: job.skills, description: job.description, status: job.status,
      });
      setSkillsText(job.skills.join(', '));
    }
  }, [data]);

  const num = (k: keyof JobInput) => (e: { target: { value: string } }) => setForm({ ...form, [k]: Number(e.target.value) });
  const str = (k: keyof JobInput) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const skills = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      await save({ id, body: { ...form, skills } }).unwrap();
      navigate('/dashboard');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="container narrow">
      <form className="card form-grid" onSubmit={submit}>
        <h1 className="span2">{id ? 'Edit job' : 'Post a new job'}</h1>
        <label className="span2">Job title<input value={form.title} onChange={str('title')} required minLength={3} /></label>
        <label>Location<input value={form.location} onChange={str('location')} required /></label>
        <label>
          Job type
          <select value={form.type} onChange={str('type')}>
            <option value="full-time">Full-time</option>
            <option value="part-time">Part-time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>
        </label>
        <label>
          Work mode
          <select value={form.workMode} onChange={str('workMode')}>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </label>
        {id && (
          <label>
            Status
            <select value={form.status} onChange={str('status')}>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </label>
        )}
        <label>Min experience (yrs)<input type="number" min={0} value={form.experienceMin} onChange={num('experienceMin')} /></label>
        <label>Max experience (yrs)<input type="number" min={0} value={form.experienceMax} onChange={num('experienceMax')} /></label>
        <label>Min salary (LPA)<input type="number" min={0} value={form.salaryMin} onChange={num('salaryMin')} /></label>
        <label>Max salary (LPA)<input type="number" min={0} value={form.salaryMax} onChange={num('salaryMax')} /></label>
        <label className="span2">Skills (comma separated)<input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="react, node.js, mongodb" /></label>
        <label className="span2">Description<textarea rows={8} value={form.description} onChange={str('description')} required minLength={30} /></label>
        {error && <p className="error span2">{error}</p>}
        <div className="row span2">
          <button className="btn primary" disabled={isLoading}>{id ? 'Save changes' : 'Publish job'}</button>
          <button type="button" className="btn" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
