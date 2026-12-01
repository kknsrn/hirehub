import { z } from 'zod';
import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

export const jobSchema = z
  .object({
    title: z.string().min(3).max(100),
    location: z.string().min(2).max(60),
    type: z.enum(['full-time', 'part-time', 'contract', 'internship']),
    workMode: z.enum(['remote', 'hybrid', 'onsite']),
    experienceMin: z.coerce.number().min(0).max(40),
    experienceMax: z.coerce.number().min(0).max(40),
    salaryMin: z.coerce.number().min(0).default(0),
    salaryMax: z.coerce.number().min(0).default(0),
    skills: z.array(z.string().min(1).max(30)).max(15).default([]),
    description: z.string().min(30).max(5000),
    status: z.enum(['open', 'closed']).optional(),
  })
  .refine((j) => j.experienceMax >= j.experienceMin, { message: 'Max experience must be ≥ min', path: ['experienceMax'] })
  .refine((j) => !j.salaryMax || j.salaryMax >= j.salaryMin, { message: 'Max salary must be ≥ min', path: ['salaryMax'] });

export const applySchema = z.object({
  resumeUrl: z.string().url('Enter a valid resume link (Google Drive, Dropbox, etc.)'),
  coverLetter: z.string().max(3000).optional().default(''),
});

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/jobs?q=&location=&type=&workMode=&experience=&skill=&page=
export const listJobs = asyncHandler(async (req, res) => {
  const { q, location, type, workMode, experience, skill } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 10;
  const filter = { status: 'open' };
  if (q) {
    const rx = new RegExp(escape(q), 'i');
    filter.$or = [{ title: rx }, { company: rx }, { skills: String(q).toLowerCase() }];
  }
  if (location) filter.location = new RegExp(escape(location), 'i');
  if (type) filter.type = type;
  if (workMode) filter.workMode = workMode;
  if (skill) filter.skills = String(skill).toLowerCase();
  if (experience !== undefined && experience !== '') {
    const yrs = Number(experience);
    filter.experienceMin = { $lte: yrs };
    filter.experienceMax = { $gte: yrs };
  }
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Job.countDocuments(filter),
  ]);
  res.json({ jobs, page, pages: Math.ceil(total / limit) || 1, total });
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');
  let applied = false;
  let saved = false;
  if (req.user) {
    applied = Boolean(await Application.exists({ job: job._id, candidate: req.user._id }));
    saved = req.user.savedJobs?.some((id) => id.equals(job._id)) || false;
  }
  res.json({ job, applied, saved });
});

export const createJob = asyncHandler(async (req, res) => {
  const job = await Job.create({ ...req.body, company: req.user.company, employer: req.user._id });
  res.status(201).json(job);
});

async function ownJob(req) {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');
  if (!job.employer.equals(req.user._id)) throw new ApiError(403, 'You can only manage your own jobs');
  return job;
}

export const updateJob = asyncHandler(async (req, res) => {
  const job = await ownJob(req);
  Object.assign(job, req.body);
  res.json(await job.save());
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await ownJob(req);
  await Application.deleteMany({ job: job._id });
  await job.deleteOne();
  res.json({ message: 'Job deleted' });
});

// Employer: own jobs with applicant counts by status
export const myJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ employer: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: { job: '$job', status: '$status' }, n: { $sum: 1 } } },
  ]);
  const byJob = {};
  counts.forEach(({ _id, n }) => {
    byJob[_id.job] ??= { total: 0 };
    byJob[_id.job][_id.status] = n;
    byJob[_id.job].total += n;
  });
  res.json(jobs.map((j) => ({ ...j, applicants: byJob[j._id] || { total: 0 } })));
});

export const apply = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || job.status !== 'open') throw new ApiError(400, 'This job is not accepting applications');
  try {
    const application = await Application.create({ ...req.body, job: job._id, candidate: req.user._id });
    res.status(201).json(application);
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'You have already applied to this job');
    throw err;
  }
});

export const jobApplications = asyncHandler(async (req, res) => {
  const job = await ownJob(req);
  const apps = await Application.find({ job: job._id })
    .populate('candidate', 'name email headline')
    .sort({ createdAt: -1 });
  res.json({ job, applications: apps });
});

export const toggleSave = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !(await Job.exists({ _id: req.params.id }))) {
    throw new ApiError(404, 'Job not found');
  }
  const isSaved = req.user.savedJobs.some((id) => id.equals(req.params.id));
  await User.updateOne(
    { _id: req.user._id },
    isSaved ? { $pull: { savedJobs: req.params.id } } : { $addToSet: { savedJobs: req.params.id } }
  );
  res.json({ saved: !isSaved });
});

export const savedJobs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('savedJobs');
  res.json(user.savedJobs);
});
