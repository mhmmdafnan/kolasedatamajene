import { Router } from 'express';
import { requireLogin } from '../../middleware/auth.js';
import { uploadSingle } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import * as controller from './documents.controller.js';

const router = Router();

// Publik: hanya dokumen publik dari realisasi publik yang sudah published.
router.get('/', controller.list);
router.get('/:id/download', controller.download);

// Upload: multipart/form-data dengan field file, realisation_id, document_type, visibility.
router.post('/', requireLogin, uploadLimiter, uploadSingle('file'), controller.upload);
router.patch('/:id', requireLogin, controller.update);
router.delete('/:id', requireLogin, controller.remove);

export default router;
