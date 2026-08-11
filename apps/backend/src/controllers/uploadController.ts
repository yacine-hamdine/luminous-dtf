import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import multer from 'multer';
import { r2 } from '../lib/r2.js';

const MAX_SIZE = 10 * 1024 * 1024;

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const uploadSingle = upload.single('file');

export async function uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const originalName = req.file.originalname.replace(/[^\w.-]+/g, '_');
    const key = `uploads/${randomUUID()}-${originalName}`;

    await r2.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );

    res.status(201).json({ url: `${process.env.R2_PUBLIC_URL}/${key}` });
  } catch (err) {
    next(err);
  }
}