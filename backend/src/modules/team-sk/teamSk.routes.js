import { Router } from 'express';
import { requireLogin, requireSuperAdmin } from '../../middleware/auth.js';
import { uploadSingle } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import * as controller from './teamSk.controller.js';

const router = Router();

// SK Tim bersifat sensitif: hanya pengguna login yang bisa melihat.
router.get('/', requireLogin, controller.list);
router.get('/:id', requireLogin, controller.detail);
router.get('/:id/file', requireLogin, controller.downloadFile);

// Kelola SK hanya super admin. Body: multipart/form-data (field "file" opsional) atau JSON.
router.post('/', requireSuperAdmin, uploadLimiter, uploadSingle('file'), controller.create);
router.put('/:id', requireSuperAdmin, uploadLimiter, uploadSingle('file'), controller.update);
router.delete('/:id', requireSuperAdmin, controller.remove);

export default router;
