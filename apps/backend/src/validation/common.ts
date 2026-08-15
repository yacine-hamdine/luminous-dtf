import { z } from 'zod';

const MAX_URL_LENGTH = 2048;

/**
 * Image URLs are rendered by the admin UI as `<img src>` and as a downloadable
 * `<a href>`. Accepting a bare string let `javascript:` URIs through, which the
 * admin panel then turned into a clickable script link (stored XSS).
 *
 * Only absolute http(s) URLs are accepted. When R2_PUBLIC_URL is configured we
 * additionally pin the origin: every image in this app is produced by our own
 * upload endpoint, and next/image only whitelists that host anyway, so an
 * off-origin URL is always either an attack or a broken image.
 */
export const imageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_URL_LENGTH)
  .superRefine((value, ctx) => {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Image URL must be an absolute URL' });
      return;
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Image URL must use http or https',
      });
      return;
    }

    const publicBase = process.env.R2_PUBLIC_URL?.trim();
    if (publicBase) {
      try {
        if (new URL(publicBase).origin !== parsed.origin) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Image URL must point at the configured media host',
          });
        }
      } catch {
        // R2_PUBLIC_URL is validated at boot; ignore here rather than reject valid input.
      }
    }
  });

/** Rejects `{}` so a PATCH cannot silently perform a no-op write. */
export function requireNonEmpty<T extends z.ZodTypeAny>(schema: T): z.ZodEffects<T> {
  return schema.refine((value) => value != null && Object.keys(value as object).length > 0, {
    message: 'Provide at least one field to update',
  });
}
