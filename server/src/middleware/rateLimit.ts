import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';

interface RateEntry {
  count: number;
  resetAt: number;
}

/**
 * Simple, dependency-free in-memory sliding-window rate limiter keyed by user ID or IP.
 * Helps protect corroboration, evidence upload, and inspection endpoints from burst abuse.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  testMaxRequests?: number;
  message?: string;
}) {
  const store = new Map<string, RateEntry>();

  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const limit =
      process.env.NODE_ENV === 'test' && options.testMaxRequests !== undefined
        ? options.testMaxRequests
        : options.maxRequests;

    const key = `${req.user?.id || req.ip || 'anon'}:${req.baseUrl}${req.route?.path || ''}`;
    const now = Date.now();
    const existing = store.get(key);

    if (!existing || now > existing.resetAt) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (existing.count >= limit) {
      res.status(429).json({
        success: false,
        message:
          options.message ||
          'Too many requests in a short time. Please wait a moment and try again.',
      });
      return;
    }

    existing.count += 1;
    next();
  };
}
