import { Router } from 'express';
import { requireLogin } from '../../middleware/auth.js';
import * as controller from './realisations.controller.js';

const router = Router();

// Publik: hanya realisasi visibilitas publik dan berstatus published.
router.get('/', controller.list);
router.get('/:id', controller.detail);

// Internal (BPS/OPD) & super admin. Ubah/hapus dicek kepemilikan instansi di controller.
router.post('/', requireLogin, controller.create);
router.put('/:id', requireLogin, controller.update);
router.delete('/:id', requireLogin, controller.remove);

export default router;
