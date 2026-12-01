import request from 'supertest';
import { setupDB, clearDB, teardownDB } from './setup.js';

let app;

beforeAll(async () => {
  await setupDB();
  app = (await import('../src/app.js')).default;
});
afterEach(clearDB);
afterAll(teardownDB);

async function register(role, email) {
  const body = { name: role, email, password: 'secret123', role };
  if (role === 'employer') body.company = 'Acme';
  const res = await request(app).post('/api/auth/register').send(body);
  return res.body.token;
}

const job = {
  title: 'React Developer',
  location: 'Chennai',
  type: 'full-time',
  workMode: 'remote',
  experienceMin: 2,
  experienceMax: 5,
  salaryMin: 8,
  salaryMax: 14,
  skills: ['React', 'Redux'],
  description: 'Build delightful React applications with a great team of engineers.',
};

describe('Jobs & applications', () => {
  it('employer registration requires a company', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'E', email: 'e@x.com', password: 'secret123', role: 'employer' });
    expect(res.status).toBe(400);
  });

  it('only employers can post jobs; company comes from profile', async () => {
    const cand = await register('candidate', 'c@x.com');
    expect((await request(app).post('/api/jobs').set('Authorization', `Bearer ${cand}`).send(job)).status).toBe(403);
    const emp = await register('employer', 'e@x.com');
    const res = await request(app).post('/api/jobs').set('Authorization', `Bearer ${emp}`).send(job);
    expect(res.status).toBe(201);
    expect(res.body.company).toBe('Acme');
    expect(res.body.skills).toEqual(['react', 'redux']);
  });

  it('filters jobs by experience and skill', async () => {
    const emp = await register('employer', 'e@x.com');
    await request(app).post('/api/jobs').set('Authorization', `Bearer ${emp}`).send(job);
    expect((await request(app).get('/api/jobs?experience=4')).body.total).toBe(1);
    expect((await request(app).get('/api/jobs?experience=8')).body.total).toBe(0);
    expect((await request(app).get('/api/jobs?skill=redux')).body.total).toBe(1);
  });

  it('candidate applies once; employer sees applicants and updates status', async () => {
    const emp = await register('employer', 'e@x.com');
    const cand = await register('candidate', 'c@x.com');
    const { body: created } = await request(app).post('/api/jobs').set('Authorization', `Bearer ${emp}`).send(job);

    const apply = () =>
      request(app)
        .post(`/api/jobs/${created._id}/apply`)
        .set('Authorization', `Bearer ${cand}`)
        .send({ resumeUrl: 'https://drive.google.com/resume', coverLetter: 'Hi' });
    expect((await apply()).status).toBe(201);
    expect((await apply()).status).toBe(409);

    const mine = await request(app).get('/api/jobs/mine').set('Authorization', `Bearer ${emp}`);
    expect(mine.body[0].applicants.total).toBe(1);

    const { body } = await request(app).get(`/api/jobs/${created._id}/applications`).set('Authorization', `Bearer ${emp}`);
    const appId = body.applications[0]._id;
    const upd = await request(app).patch(`/api/applications/${appId}/status`).set('Authorization', `Bearer ${emp}`).send({ status: 'shortlisted' });
    expect(upd.body.status).toBe('shortlisted');

    const candApps = await request(app).get('/api/applications/mine').set('Authorization', `Bearer ${cand}`);
    expect(candApps.body[0].status).toBe('shortlisted');
  });

  it('other employers cannot manage a job', async () => {
    const emp = await register('employer', 'e@x.com');
    const other = await register('employer', 'o@x.com');
    const { body: created } = await request(app).post('/api/jobs').set('Authorization', `Bearer ${emp}`).send(job);
    const res = await request(app).delete(`/api/jobs/${created._id}`).set('Authorization', `Bearer ${other}`);
    expect(res.status).toBe(403);
  });

  it('candidate can save and unsave jobs', async () => {
    const emp = await register('employer', 'e@x.com');
    const cand = await register('candidate', 'c@x.com');
    const { body: created } = await request(app).post('/api/jobs').set('Authorization', `Bearer ${emp}`).send(job);
    const s1 = await request(app).post(`/api/jobs/${created._id}/save`).set('Authorization', `Bearer ${cand}`);
    expect(s1.body.saved).toBe(true);
    const saved = await request(app).get('/api/jobs/saved').set('Authorization', `Bearer ${cand}`);
    expect(saved.body).toHaveLength(1);
    const s2 = await request(app).post(`/api/jobs/${created._id}/save`).set('Authorization', `Bearer ${cand}`);
    expect(s2.body.saved).toBe(false);
  });
});
