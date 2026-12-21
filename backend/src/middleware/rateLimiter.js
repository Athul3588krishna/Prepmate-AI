import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const createLimitHandler = (message, code) => (req, res) => {
  res.status(429).json({
    success: false,
    message,
    error: { code },
  });
};

export const generalLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Too many requests from this IP. Please try again later.', 'RATE_LIMIT_EXCEEDED'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('Too many authentication attempts. Please wait 15 minutes.', 'AUTH_RATE_LIMIT_EXCEEDED'),
});

export const aiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.aiRateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler: createLimitHandler('AI request quota reached for this window. Please slow down.', 'AI_RATE_LIMIT_EXCEEDED'),
});
