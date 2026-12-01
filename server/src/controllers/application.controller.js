import { z } from 'zod';
import Application from '../models/Application.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

export const statusSchema = z.object({ status: z.enum(['applied', 'shortlisted', 'rejected', 'hired']) });

export const myApplications = asyncHandler(async (req, res) => {
  const apps = await Application.find({ candidate: req.user._id })
    .populate('job', 'title company location status')
    .sort({ createdAt: -1 });
  res.json(apps);
});

export const updateStatus = asyncHandler(async (req, res) => {
  const app = await Application.findById(req.params.id).populate('job', 'employer');
  if (!app) throw new ApiError(404, 'Application not found');
  if (!app.job.employer.equals(req.user._id)) throw new ApiError(403, 'Forbidden');
  app.status = req.body.status;
  await app.save();
  res.json(app);
});

export const withdraw = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, candidate: req.user._id });
  if (!app) throw new ApiError(404, 'Application not found');
  await app.deleteOne();
  res.json({ message: 'Application withdrawn' });
});
