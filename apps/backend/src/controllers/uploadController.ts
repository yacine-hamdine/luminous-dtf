import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import multer from 'multer';
import { r2 } from '../lib/r2.js';
import { HttpError } from '../lib/httpError.js';

const MAX_SIZE = 10 * 1024 * 1024;

/**
 * Raster formats only. SVG is deliberately excluded: it is an XML document that
 * can carry <script>, and served from the public bucket it would execute on the
 * media origin.
 */
const ALLOWED = [
  { mime: 'image/png', ext: '.png', matches: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/jpeg', ext: '.jpg', matches: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/webp', ext: '.webp', matches: (b: Buffer) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
  { mime: 'image/gif', ext: '.gif', matches: (b: Buffer) => b.subarray(0, 6).toString('ascii') === 'GIF87a' || b.subarray(0, 6).toString('ascii') === 'GIF89a' },
] as const;

const ALLOWED_MIMES = new Set<string>(ALLOWED.map((f) => f.mime));

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1, fields: 0 },
  fileFilter: (_req, file, cb) => {
    // A first, cheap gate. The declared mimetype is attacker-controlled, so the
    // authoritative check is the magic-byte sniff in uploadFile below.
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error('Only PNG, JPEG, WebP or GIF images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const uploadSingle = upload.single('file');

/** Identifies the real format from the file's leading bytes. */
function detectFormat(buffer: Buffer): (typeof ALLOWED)[number] | null {
  if (buffer.length < 12) return null;
  return ALLOWED.find((format) => format.matches(buffer)) ?? null;
}

export async function uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const bucket = process.env.R2_BUCKET;
    const publicUrl = process.env.R2_PUBLIC_URL;
    if (!bucket || !publicUrl) {
      throw new HttpError(503, 'File uploads are not configured');
    }

    // Content sniffing: a polyglot or a renamed HTML/SVG file passes the
    // mimetype gate but fails here.
    const format = detectFormat(req.file.buffer);
    if (!format) {
      res.status(400).json({ error: 'File is not a valid PNG, JPEG, WebP or GIF image' });
      return;
    }

    // Derive the stored name from the detected format, never from user input,
    // so the extension can never disagree with the bytes.
    const baseName = req.file.originalname
      .slice(0, req.file.originalname.length - extname(req.file.originalname).length)
      .replace(/[^\w-]+/g, '_')
      .slice(0, 60)
      .replace(/^_+|_+$/g, '');
    const key = `uploads/${randomUUID()}${baseName ? `-${baseName}` : ''}${format.ext}`;

    await r2.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: req.file.buffer,
        ContentType: format.mime,
        // Stops the browser from re-interpreting the object as another type.
        ContentDisposition: 'inline',
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    res.status(201).json({ url: `${publicUrl.replace(/\/+$/, '')}/${key}` });
  } catch (err) {
    next(err);
  }
}
