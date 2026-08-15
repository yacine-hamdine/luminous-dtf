import nodemailer, { Transporter } from 'nodemailer';

let cached: Transporter | null | undefined;

/**
 * Built lazily. The transport used to be constructed at import time from
 * unvalidated env vars, which produced `port: NaN` and an auth block with
 * undefined credentials whenever SMTP was not configured. Returns null when
 * SMTP is disabled so callers can no-op cleanly.
 */
export function getTransporter(): Transporter | null {
  if (cached !== undefined) return cached;

  const host = process.env.SMTP_HOST?.trim();
  const portRaw = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  if (!host || !portRaw || !user || !pass) {
    cached = null;
    return cached;
  }

  const port = Number.parseInt(portRaw, 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    console.warn(`[mailer] SMTP_PORT is not a valid port (${portRaw}); email notifications disabled`);
    cached = null;
    return cached;
  }

  cached = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return cached;
}

/** Test seam: forces the transport to be rebuilt from the current environment. */
export function resetTransporter(): void {
  cached = undefined;
}
