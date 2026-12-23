import { Router } from 'express';
import { z } from 'zod';
import { protect } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import {
  getLatestRecommendations,
  regenerateRecommendations,
  updatePlanStepStatus,
} from '../controllers/recommendationController.js';

const router = Router();
router.use(protect);

const stepStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed']),
});

router.get('/', getLatestRecommendations);
router.post('/generate', aiLimiter, regenerateRecommendations);
router.patch(
  '/:planId/steps/:stepId',
  validateObjectId('planId'),
  validateObjectId('stepId'),
  validateBody(stepStatusSchema),
  updatePlanStepStatus
);

export default router;
