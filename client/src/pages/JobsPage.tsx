import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGetJobsQuery } from '../features/jobs/jobsApi';
import JobCard from '../components/JobCard';

const KEYS = ['q', 'location', 'type', 'workMode', 'experience'] as const;

export default function JobsPage() {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || ''])) as Record<(typeof KEYS)[number], string>;
  const page = Number(params.get('page') || 1);
  const [draft, setDraft] = useState({ q: filters.q, location: filters.location });
  const { data, isFetching } = useGetJobsQuery({ ...filters, page });

  function set(next: Record<string, string>) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in next)) p.delete('page');
    setParams(p);
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    set(draft);
  }

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Find your next role</h1>
          <p>Thousands of developer jobs from companies that are hiring right now.</p>
          <form className="search" onSubmit={onSearch}>
            <input placeholder="Job title, skill or company" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
            <input placeholder="Location" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
            <button className="btn primary">Search</button>
          </form>
        </div>
      </section>
      <div className="container jobs-layout">
        <aside className="card stack filters">
          <h3>Filters</h3>
          <label>
            Job type
            <select value={filters.type} onChange={(e) => set({ type: e.target.value })}>
              <option value="">Any</option>
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </select>
          </label>
          <label>
            Work mode
            <select value={filters.workMode} onChange={(e) => set({ workMode: e.target.value })}>
              <option value="">Any</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </label>
          <label>
            Experience (years)
            <input type="number" min={0} max={30} value={filters.experience} onChange={(e) => set({ experience: e.target.value })} placeholder="e.g. 4" />
          </label>
          <button className="btn" onClick={() => { setDraft({ q: '', location: '' }); setParams({}); }}>Clear all</button>
        </aside>
        <section className={`stack ${isFetching ? 'loading' : ''}`}>
          <p className="muted">{data ? `${data.total} job${data.total === 1 ? '' : 's'} found` : 'Loading…'}</p>
          {data?.jobs.map((j) => <JobCard key={j._id} job={j} />)}
          {data && data.total === 0 && <div className="empty card">No jobs match these filters. Try widening your search.</div>}
          {data && data.pages > 1 && (
            <div className="row pagination">
              <button className="btn sm" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>← Prev</button>
              <span className="muted">Page {page} of {data.pages}</span>
              <button className="btn sm" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>Next →</button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
