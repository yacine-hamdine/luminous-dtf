import jwt from 'jsonwebtoken';

const TOKEN_EXPIRY = '7d';

export interface AdminTokenPayload {
  id: string;
  email: string;
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return secret;
}

export function signAdminToken(adminId: string, email: string): string {
  return jwt.sign({ id: adminId, email } satisfies AdminTokenPayload, getSecret(), {
    expiresIn: TOKEN_EXPIRY,
  });
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  const payload = jwt.verify(token, getSecret());
  if (typeof payload === 'string' || !payload.id || !payload.email) {
    throw new Error('Invalid token payload');
  }
  return { id: payload.id, email: payload.email };
}