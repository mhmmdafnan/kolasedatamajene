import { Router } from 'express';
import { requireSuperAdmin } from '../../middleware/auth.js';
import { uploadSingle } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import * as controller from './legalBases.controller.js';

const router = Router();

// Publik hanya melihat dasar hukum yang ditandai publik dan aktif.
router.get('/', controller.list);
router.get('/:id', controller.detail);
router.get('/:id/file', controller.downloadFile);

router.post('/', requireSuperAdmin, uploadLimiter, uploadSingle('file'), controller.create);
router.put('/:id', requireSuperAdmin, uploadLimiter, uploadSingle('file'), controller.update);
router.delete('/:id', requireSuperAdmin, controller.remove);

export default router;
