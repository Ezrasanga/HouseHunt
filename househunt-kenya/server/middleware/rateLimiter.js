import process from 'node:process';
import rateLimit from 'express-rate-limit';

function readPositiveInteger(name, fallback) {
  const configured = process.env[name];
  if (configured === undefined || configured === '') return fallback;

  const value = Number(configured);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

const windowMs = readPositiveInteger('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000);

export function createRateLimiter({ limitEnv, defaultLimit, message, field = 'request', skip }) {
  const limit = readPositiveInteger(limitEnv, defaultLimit);

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip,
    handler(_req, res) {
      return res.status(429).json({
        success: false,
        message,
        data: null,
        errors: [{ field, message }],
      });
    },
  });
}
