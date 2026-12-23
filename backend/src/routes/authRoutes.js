import { Router } from 'express';
import { z } from 'zod';
import { register, login, getMe, updateMe } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['student', 'job_seeker', 'professional']).optional(),
  targetRole: z.string().max(120).optional(),
  preferredDifficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  role: z.enum(['student', 'job_seeker', 'professional']).optional(),
  targetRole: z.string().max(120).optional(),
  preferredDifficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
});

router.post('/register', authLimiter, validateBody(registerSchema), register);
router.post('/login', authLimiter, validateBody(loginSchema), login);
router.get('/me', protect, getMe);
router.patch('/me', protect, validateBody(updateProfileSchema), updateMe);

export default router;
