import { AdminTokenPayload } from '../lib/jwt.js';

declare global {
  namespace Express {
    interface Request {
      admin?: AdminTokenPayload;
    }
  }
}

export {};