/**
 * Fail-fast environment validation.
 *
 * Previously a missing JWT_SECRET only surfaced as a 500 on the first login
 * attempt, and a missing FRONTEND_URL made cors() emit `Access-Control-Allow-Origin: null`,
 * which breaks every browser call with no server-side signal. Both are now
 * caught at boot.
 */

const REQUIRED = ['DATABASE_URL', 'JWT_SECRET', 'FRONTEND_URL'] as const;

/** Set together or not at all — a half-configured group is a silent misconfiguration. */
const GROUPS: { name: string; vars: string[] }[] = [
  {
    name: 'Cloudflare R2 (uploads)',
    vars: ['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_ENDPOINT', 'R2_PUBLIC_URL'],
  },
  { name: 'SMTP (order notifications)', vars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'] },
];

const MIN_JWT_SECRET_LENGTH = 32;

export function validateEnv(): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const key of REQUIRED) {
    if (!process.env[key]?.trim()) {
      errors.push(`${key} is required but not set`);
    }
  }

  const secret = process.env.JWT_SECRET;
  if (secret && secret.length < MIN_JWT_SECRET_LENGTH) {
    errors.push(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters (got ${secret.length})`
    );
  }

  const frontendUrl = process.env.FRONTEND_URL;
  if (frontendUrl) {
    try {
      new URL(frontendUrl);
    } catch {
      errors.push(`FRONTEND_URL is not a valid URL: ${frontendUrl}`);
    }
  }

  const port = process.env.PORT;
  if (port && !/^\d+$/.test(port)) {
    errors.push(`PORT must be numeric (got ${port})`);
  }

  for (const group of GROUPS) {
    const set = group.vars.filter((v) => process.env[v]?.trim());
    if (set.length > 0 && set.length < group.vars.length) {
      const missing = group.vars.filter((v) => !process.env[v]?.trim());
      errors.push(`${group.name} is partially configured — missing: ${missing.join(', ')}`);
    }
    if (set.length === 0) {
      warnings.push(`${group.name} is not configured — related features are disabled`);
    }
  }

  if (process.env.R2_PUBLIC_URL) {
    try {
      new URL(process.env.R2_PUBLIC_URL);
    } catch {
      errors.push(`R2_PUBLIC_URL is not a valid URL: ${process.env.R2_PUBLIC_URL}`);
    }
  }

  for (const warning of warnings) {
    console.warn(`[env] ${warning}`);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n  - ${errors.join('\n  - ')}`);
  }
}

/** Public origin allowed to call this API. Validated at boot, so this is always set. */
export function frontendOrigin(): string {
  return process.env.FRONTEND_URL as string;
}
