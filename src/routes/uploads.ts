import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { requireAuth } from '../lib/auth.js';
import { ApiError } from '../lib/errors.js';

const ALLOWED = /^(image\/(jpeg|png|webp)|audio\/(mpeg|mp4|m4a|x-m4a|aac|wav|x-wav))$/;

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadsDir,
    filename: (_req, file, cb) => cb(null, randomUUID() + (extname(file.originalname) || '')),
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => cb(null, ALLOWED.test(file.mimetype)),
});

const router = Router();

// POST /v1/uploads  (multipart/form-data, field name "file")  ->  { url }
// Use the returned url as coverUrl or audioUrl when creating an event.
router.post('/', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) throw new ApiError(400, 'NO_FILE', 'Send an image (jpeg/png/webp) or audio file in the "file" field, max 10 MB');
  const url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.status(201).json({ url, mimeType: req.file.mimetype, size: req.file.size });
});

export default router;
