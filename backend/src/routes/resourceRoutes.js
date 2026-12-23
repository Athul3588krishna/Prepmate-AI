import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validate.js';
import { AppError } from '../utils/apiResponse.js';
import {
  createResource,
  listResources,
  getResource,
  deleteResource,
} from '../controllers/resourceController.js';

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxFileSizeBytes },
  fileFilter: (_req, file, cb) => {
    const lower = (file.originalname || '').toLowerCase();
    if (
      ALLOWED_MIMES.has(file.mimetype) ||
      lower.endsWith('.pdf') ||
      lower.endsWith('.docx') ||
      lower.endsWith('.txt') ||
      lower.endsWith('.md')
    ) {
      return cb(null, true);
    }
    return cb(new AppError('Unsupported file type. Upload PDF, DOCX, TXT, or MD files.', 400, 'UNSUPPORTED_FILE'));
  },
});

const router = Router();
router.use(protect);

router.get('/', listResources);
router.post('/', upload.single('file'), createResource);
router.get('/:id', validateObjectId('id'), getResource);
router.delete('/:id', validateObjectId('id'), deleteResource);

export default router;
