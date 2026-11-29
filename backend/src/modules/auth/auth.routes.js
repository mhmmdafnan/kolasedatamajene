import { Router } from 'express';
import { requireLoginAllowPending } from '../../middleware/auth.js';
import { createLimiter as limiter } from '../../middleware/rateLimit.js';
import * as controller from './auth.controller.js';

const router = Router();

router.post('/login', limiter(10, 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.'), controller.login);
router.post('/logout', controller.logout);
router.get('/me', requireLoginAllowPending, controller.me);
router.post(
  '/change-password',
  limiter(10, 'Terlalu banyak percobaan ganti password. Coba lagi beberapa menit lagi.'),
  requireLoginAllowPending,
  controller.changePassword
);

export default router;
