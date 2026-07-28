import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' },
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

export const aiLimiter = rateLimit({
  windowMs: 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

export const executeLimiter = rateLimit({
  windowMs: 60_000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
});

export const csrfProtection: RequestHandler = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const allowed = process.env.CLIENT_URL ?? 'http://localhost:5173';
  if (origin && origin !== allowed) {
    return res.status(403).json({
      success: false,
      error: { code: 'CSRF', message: 'Invalid origin' },
    });
  }
  if (!origin && referer && !referer.startsWith(allowed)) {
    return res.status(403).json({
      success: false,
      error: { code: 'CSRF', message: 'Invalid referer' },
    });
  }
  return next();
};
