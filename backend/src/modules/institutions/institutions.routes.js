import { Router } from 'express';
import { requireSuperAdmin } from '../../middleware/auth.js';
import * as controller from './institutions.controller.js';

const router = Router();

router.get('/', controller.list); // publik: daftar instansi aktif (untuk filter)
router.post('/', requireSuperAdmin, controller.create);
router.put('/:id', requireSuperAdmin, controller.update);
router.patch('/:id/status', requireSuperAdmin, controller.setStatus);

export default router;
