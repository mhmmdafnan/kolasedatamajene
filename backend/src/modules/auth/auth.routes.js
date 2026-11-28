import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireLoginAllowPending } from '../../middleware/auth.js';
import * as controller from './auth.controller.js';

const limiter = (limit, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: message, code: 'RATE_LIMITED' }
});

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
