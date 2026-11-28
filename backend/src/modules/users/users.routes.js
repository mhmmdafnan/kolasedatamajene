import { Router } from 'express';
import { requireSuperAdmin } from '../../middleware/auth.js';
import * as controller from './users.controller.js';

const router = Router();
router.use(requireSuperAdmin); // seluruh pengelolaan akun hanya untuk super admin

router.get('/', controller.list);
router.get('/:id', controller.detail);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.patch('/:id/status', controller.setStatus);
router.post('/:id/reset-password', controller.resetPassword);

export default router;
