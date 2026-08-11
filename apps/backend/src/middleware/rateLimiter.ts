import rateLimit from 'express-rate-limit';

function createApiLimiter(): ReturnType<typeof rateLimit> {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly' },
  });
}

export const orderLimiter = createApiLimiter();
export const uploadLimiter = createApiLimiter();