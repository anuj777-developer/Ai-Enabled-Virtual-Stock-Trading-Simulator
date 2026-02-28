import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const apiRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW * 60 * 1000,
  max: env.RATE_LIMIT_MAX,
  skip: () => env.NODE_ENV === 'development',
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests from this IP' }
});
