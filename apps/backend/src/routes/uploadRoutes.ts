import { Router } from 'express';
import { uploadSingle, uploadFile } from '../controllers/uploadController.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post(
  '/',
  uploadLimiter,
  (req, res, next) => {
    uploadSingle(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message });
        return;
      }
      next();
    });
  },
  uploadFile
);

export default router;