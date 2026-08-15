import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * Limits are configurable so they can be tuned per deployment (and raised in
 * integration tests) without editing code. Values fall back to the production
 * defaults when unset or malformed.
 */
function limitFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function createApiLimiter(limit: number): ReturnType<typeof rateLimit> {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly' },
  });
}

export const orderLimiter = createApiLimiter(limitFromEnv('ORDER_RATE_LIMIT', 20));
export const uploadLimiter = createApiLimiter(limitFromEnv('UPLOAD_RATE_LIMIT', 20));

/**
 * The admin login endpoint had no throttling at all, so an attacker could grind
 * the single admin password at full request rate. Failed attempts are counted
 * per IP+email so one attacker cannot lock out a legitimate admin by flooding
 * a different account, and successful logins are not counted.
 */
export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: limitFromEnv('LOGIN_RATE_LIMIT', 10),
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : '';
    // ipKeyGenerator normalises IPv6 into a /64 subnet so a single client
    // cannot cycle addresses within its own prefix to reset the counter.
    return `${ipKeyGenerator(req.ip ?? '')}:${email}`;
  },
  message: { error: 'Too many login attempts, please try again in 15 minutes' },
});
