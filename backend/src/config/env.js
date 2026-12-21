import dotenv from 'dotenv';

dotenv.config();

const parsePositiveInt = (val, fallback) => {
  const parsed = Number.parseInt(val, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: parsePositiveInt(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/prepmate_ai',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev_only_prepmate_secret_change_in_prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  rateLimitMaxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 200),
  aiRateLimitMaxRequests: parsePositiveInt(process.env.AI_RATE_LIMIT_MAX_REQUESTS, 40),
  maxFileSizeBytes: parsePositiveInt(process.env.MAX_FILE_SIZE_MB, 10) * 1024 * 1024,
};

export function validateEnv() {
  if (env.isProd) {
    if (!env.jwtSecret || env.jwtSecret.length < 32) {
      throw new Error('Production error: JWT_SECRET must be set and at least 32 characters long.');
    }
    if (!process.env.MONGO_URI) {
      throw new Error('Production error: MONGO_URI must be configured.');
    }
  }
}
