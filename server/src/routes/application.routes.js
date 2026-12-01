import { Router } from 'express';
import * as c from '../controllers/application.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/mine', authorize('candidate'), c.myApplications);
router.delete('/:id', authorize('candidate'), c.withdraw);
router.patch('/:id/status', authorize('employer'), validate(c.statusSchema), c.updateStatus);

export default router;
