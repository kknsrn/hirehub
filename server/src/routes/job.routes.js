import { Router } from 'express';
import * as c from '../controllers/job.controller.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', c.listJobs);
router.get('/mine', protect, authorize('employer'), c.myJobs);
router.get('/saved', protect, authorize('candidate'), c.savedJobs);
router.get('/:id', optionalAuth, c.getJob);
router.post('/', protect, authorize('employer'), validate(c.jobSchema), c.createJob);
router.put('/:id', protect, authorize('employer'), validate(c.jobSchema), c.updateJob);
router.delete('/:id', protect, authorize('employer'), c.deleteJob);
router.post('/:id/apply', protect, authorize('candidate'), validate(c.applySchema), c.apply);
router.post('/:id/save', protect, authorize('candidate'), c.toggleSave);
router.get('/:id/applications', protect, authorize('employer'), c.jobApplications);

export default router;
