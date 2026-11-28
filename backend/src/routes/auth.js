import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { clearAuthCookie, requireAuth, setAuthCookie } from '../middleware/auth.js';
import { audit } from '../services/audit.js';

const router = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.' } });

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password || email.length > 190) return res.status(400).json({ error: 'Email dan password wajib diisi.' });

    const [rows] = await pool.execute(
      'SELECT id, name, email, password_hash, role, institution, is_active FROM users WHERE email = ? LIMIT 1', [email]
    );
    const user = rows[0];
    const valid = user && user.is_active && await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Email atau password tidak sesuai.' });

    setAuthCookie(res, user);
    await audit({ ...req, user }, 'login', 'user', user.id);
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, institution: user.institution } });
  } catch (err) { next(err); }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id, name, email, role, institution, is_active FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    const user = rows[0];
    if (!user || !user.is_active) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Akun tidak aktif.' });
    }
    res.json({ user });
  } catch (err) { next(err); }
});

export default router;
