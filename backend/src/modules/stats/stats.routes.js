import { Router } from 'express';
import { requireLogin, requireSuperAdmin } from '../../middleware/auth.js';
import { createLimiter } from '../../middleware/rateLimit.js';
import * as controller from './stats.controller.js';

const router = Router();
const visitLimiter = createLimiter(300, 'Terlalu banyak permintaan.');

router.post('/visit', visitLimiter, controller.visit);
router.get('/public', controller.publicSummary);
router.get('/institution', requireLogin, controller.institution);
router.get('/overview', requireSuperAdmin, controller.overview);
router.get('/export', requireSuperAdmin, controller.exportXlsx);

export default router;
