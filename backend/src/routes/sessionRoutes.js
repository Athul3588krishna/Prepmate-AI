import { Router } from 'express';
import { z } from 'zod';
import { protect } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import {
  createSession,
  sendMessage,
  completeAndEvaluateSession,
  listPracticeHistory,
  getSessionDetails,
} from '../controllers/sessionController.js';

const router = Router();
router.use(protect);

const createSessionSchema = z.object({
  mode: z.enum(['interview', 'presentation', 'viva', 'group_discussion', 'communication']),
  title: z.string().min(2).max(180),
  topic: z.string().max(240).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  interactionMode: z.enum(['text', 'voice', 'mixed']).optional(),
  resourceIds: z.array(z.string()).max(10).optional(),
  config: z
    .object({
      interviewType: z.enum(['hr', 'technical', 'mixed']).optional(),
      targetRole: z.string().max(120).optional(),
      totalSlides: z.number().int().min(1).max(200).optional(),
    })
    .optional(),
});

const messageSchema = z.object({
  content: z.string().min(1).max(5000),
  inputType: z.enum(['text', 'voice']).optional(),
  slideNumber: z.number().int().min(1).max(200).optional(),
  voiceMetrics: z
    .object({
      durationSec: z.number().min(0).max(3600).optional(),
      wordCount: z.number().int().min(0).optional(),
      wpm: z.number().min(0).max(500).optional(),
      confidence: z.number().min(0).max(1).optional(),
    })
    .optional(),
});

router.get('/', listPracticeHistory);
router.post('/', aiLimiter, validateBody(createSessionSchema), createSession);
router.get('/:id', validateObjectId('id'), getSessionDetails);
router.post('/:id/messages', aiLimiter, validateObjectId('id'), validateBody(messageSchema), sendMessage);
router.post('/:id/evaluate', aiLimiter, validateObjectId('id'), completeAndEvaluateSession);

export default router;
