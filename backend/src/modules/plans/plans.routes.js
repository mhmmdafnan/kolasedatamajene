import { Router } from 'express';
import { requireLogin } from '../../middleware/auth.js';
import * as controller from './plans.controller.js';

const router = Router();

// Publik: hanya rencana visibilitas publik dan bukan draft.
router.get('/', controller.list);
router.get('/:id', controller.detail);

// Internal (BPS/OPD) & super admin. Ubah/hapus dicek kepemilikan instansi di controller.
router.post('/', requireLogin, controller.create);
router.put('/:id', requireLogin, controller.update);
router.delete('/:id', requireLogin, controller.remove);

export default router;
