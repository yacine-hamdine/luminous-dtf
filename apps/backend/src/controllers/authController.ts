import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma.js';
import { signAdminToken } from '../lib/jwt.js';
import { loginSchema } from '../validation/authSchemas.js';

/**
 * A valid bcrypt hash of a value no user can supply. Comparing against it when
 * the account is missing keeps the response time of "unknown email" and "wrong
 * password" indistinguishable, so the endpoint cannot be used to enumerate
 * which admin addresses exist.
 */
const DUMMY_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const { email, password } = parsed.data;
    const admin = await prisma.admin.findUnique({ where: { email } });

    const passwordMatches = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);

    if (!admin || !passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signAdminToken(admin.id, admin.email);
    res.json({ token, admin: { id: admin.id, email: admin.email } });
  } catch (err) {
    next(err);
  }
}
