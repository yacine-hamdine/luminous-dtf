import { Router } from 'express';
import { uploadSingle, uploadFile } from '../controllers/uploadController.js';

const router = Router();

router.post(
  '/',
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