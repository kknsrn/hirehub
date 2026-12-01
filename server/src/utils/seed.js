import User from '../models/User.js';
import Job from '../models/Job.js';

const JOBS = [
  ['Senior React Developer', 'Chennai', 'full-time', 'hybrid', 4, 7, 14, 22, ['react', 'typescript', 'redux', 'jest'], 'Build and own customer-facing web apps used by millions. You will architect reusable component libraries, drive performance improvements and mentor junior engineers.'],
  ['MERN Stack Developer', 'Bengaluru', 'full-time', 'remote', 3, 6, 12, 18, ['react', 'node.js', 'express', 'mongodb'], 'Design REST APIs with Node.js and Express, model data in MongoDB and ship polished React features end-to-end in a fast-moving product team.'],
  ['Frontend Engineer (Next.js)', 'Hyderabad', 'full-time', 'onsite', 2, 5, 10, 16, ['react', 'next.js', 'tailwind'], 'Work on our marketing and dashboard surfaces using Next.js, server components and a design system shared across teams.'],
  ['Node.js Backend Developer', 'Pune', 'contract', 'remote', 3, 8, 15, 20, ['node.js', 'express', 'mongodb', 'aws'], 'Six-month contract to build scalable microservices, message queues and integrations with third-party payment providers.'],
  ['Full Stack Developer Intern', 'Chennai', 'internship', 'onsite', 0, 1, 2, 3, ['javascript', 'react', 'node.js'], 'Learn by shipping real features with our engineering team. Strong JavaScript fundamentals and curiosity are all you need.'],
  ['React Native Developer', 'Remote', 'full-time', 'remote', 2, 5, 9, 15, ['react native', 'typescript', 'redux'], 'Build cross-platform mobile apps for iOS and Android, integrate native modules and own release pipelines.'],
  ['UI Engineer — Design Systems', 'Bengaluru', 'full-time', 'hybrid', 4, 8, 18, 28, ['react', 'storybook', 'css', 'accessibility'], 'Lead our design system: accessible, themeable React components, documentation in Storybook and tooling adopted by 20+ teams.'],
  ['Part-time JavaScript Mentor', 'Remote', 'part-time', 'remote', 3, 10, 4, 6, ['javascript', 'react', 'teaching'], 'Mentor bootcamp students in the evenings, review projects and run weekly live doubt-clearing sessions.'],
];

export async function seed() {
  let employer = await User.findOne({ email: 'employer@hirehub.dev' });
  if (!employer) {
    employer = await User.create({ name: 'Priya (Recruiter)', email: 'employer@hirehub.dev', password: 'demo1234', role: 'employer', company: 'TechNova Labs' });
  }
  if (!(await User.exists({ email: 'candidate@hirehub.dev' }))) {
    await User.create({ name: 'Demo Candidate', email: 'candidate@hirehub.dev', password: 'demo1234', role: 'candidate', headline: 'React Developer · 4 yrs' });
  }
  if ((await Job.estimatedDocumentCount()) === 0) {
    await Job.insertMany(
      JOBS.map(([title, location, type, workMode, experienceMin, experienceMax, salaryMin, salaryMax, skills, description]) => ({
        title, location, type, workMode, experienceMin, experienceMax, salaryMin, salaryMax, skills, description,
        company: employer.company, employer: employer._id,
      }))
    );
    console.log('Seeded jobs');
  }
}
