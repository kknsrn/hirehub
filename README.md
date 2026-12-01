# 💼 HireHub

A MERN job portal with role-based dashboards for candidates and employers.

![CI](https://github.com/kknsrn/hirehub/actions/workflows/ci.yml/badge.svg)

**🔗 Live demo:** https://hirehub-4rei.onrender.com  
**📦 Repo:** https://github.com/kknsrn/hirehub

> Hosted on a free tier — the first request after a while can take ~30–50 s while the server wakes up.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Candidate | `candidate@hirehub.dev` | `demo1234` |
| Employer | `employer@hirehub.dev` | `demo1234` |

## Features

- **Two roles** — candidates and employers — chosen at sign-up, enforced by JWT role middleware
- Job search with **keyword, location, job type, work mode and experience filters** + pagination
- Candidates can **apply once per job** (unique compound index), **save jobs**, track application status and withdraw
- Employers can **post, edit, close and delete jobs**; company name comes from their profile
- Employer dashboard with **applicant counts per status** (MongoDB `$group` aggregation)
- Applicant review: view cover letter and resume link, move candidates through **applied → shortlisted → hired / rejected**
- Ownership checks so employers can only manage their own jobs and applicants
- JWT authentication, bcrypt password hashing, request validation with **Zod**, centralised error handling
- Security middleware: Helmet, rate limiting, CORS; production build served by Express as a single service

## Tech stack

- **Frontend:** React 18, TypeScript, Redux Toolkit + RTK Query, React Router, Vite
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, Zod
- **Testing:** Jest + Supertest + mongodb-memory-server (API), Vitest (frontend logic)
- **DevOps:** GitHub Actions CI, Render (app) + MongoDB Atlas (database)

## Architecture

```
client/  React + TS (Vite)        server/  Express REST API
  src/app       store, RTK Query    src/models       Mongoose schemas
  src/features  feature slices/APIs  src/controllers  business logic
  src/pages     route components     src/routes       routers + auth/role guards
  src/components shared UI           src/middleware   auth, validation, errors
                                     tests/           Jest + Supertest
```

In production, `npm run build` builds the React app and Express serves `client/dist` alongside the `/api` routes, so the whole app deploys as one web service.

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in, returns JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/jobs` | Search jobs (q, location, type, workMode, experience, page) |
| GET | `/api/jobs/:id` | Job detail (+ applied/saved flags when logged in) |
| POST | `/api/jobs` | Post job (employer) |
| PUT/DELETE | `/api/jobs/:id` | Edit / delete own job (employer) |
| GET | `/api/jobs/mine` | My jobs with applicant counts (employer) |
| POST | `/api/jobs/:id/apply` | Apply (candidate) |
| POST | `/api/jobs/:id/save` | Toggle saved job (candidate) |
| GET | `/api/jobs/:id/applications` | Applicants for a job (employer) |
| GET | `/api/applications/mine` | My applications (candidate) |
| PATCH | `/api/applications/:id/status` | Update application status (employer) |

## Run locally

Requires Node.js 20+ and a MongoDB connection string (local MongoDB or a free Atlas cluster).

```bash
git clone https://github.com/kknsrn/hirehub.git
cd hirehub
npm run install:all
cp server/.env.example server/.env   # set MONGO_URI and JWT_SECRET

npm run dev:server   # API on http://localhost:5000
npm run dev:client   # React on http://localhost:5173 (proxies /api)
```

Demo data is seeded automatically on first start.

## Tests

```bash
npm test            # server (Jest + Supertest, in-memory MongoDB) and client (Vitest)
```

## Deploy (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster, a database user, and allow access from `0.0.0.0/0`.
2. On Render create an Environment Group named `mern-db` with your `MONGO_URI`.
3. Choose **New → Blueprint** and pick this repo (`render.yaml` is included) (`JWT_SECRET` is generated automatically).

## Author

**Saran B** — Full Stack Developer (MERN) · [GitHub](https://github.com/kknsrn)
