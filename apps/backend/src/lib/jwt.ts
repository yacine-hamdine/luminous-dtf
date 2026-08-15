import jwt from 'jsonwebtoken';

const TOKEN_EXPIRY = '7d';
/** Pinned so a token cannot be presented under a different (or "none") algorithm. */
const ALGORITHM = 'HS256' as const;
const ISSUER = 'luminous-dtf';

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
    algorithm: ALGORITHM,
    issuer: ISSUER,
  });
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  const payload = jwt.verify(token, getSecret(), {
    algorithms: [ALGORITHM],
    issuer: ISSUER,
  });
  if (
    typeof payload === 'string' ||
    typeof payload.id !== 'string' ||
    typeof payload.email !== 'string'
  ) {
    throw new Error('Invalid token payload');
  }
  return { id: payload.id, email: payload.email };
}
