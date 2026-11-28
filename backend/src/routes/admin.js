import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { audit } from '../services/audit.js';

const router = Router();
router.use(requireAdmin);

router.post('/users', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'admin' ? 'admin' : 'internal';
    const institution = String(req.body?.institution || '').trim() || null;
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Nama dan email valid wajib diisi.' });
    if (password.length < 12) return res.status(400).json({ error: 'Password awal minimal 12 karakter.' });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password_hash, role, institution) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, role, institution]
    );
    await audit(req, 'create', 'user', result.insertId, { email, role, institution });
    res.status(201).json({ user: { id: result.insertId, name, email, role, institution, is_active: 1 } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email sudah terdaftar.' });
    next(err);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const isActive = req.body?.is_active;
    if (!Number.isInteger(id) || id < 1 || typeof isActive !== 'boolean') return res.status(400).json({ error: 'ID atau status tidak valid.' });
    if (id === req.user.id && !isActive) return res.status(400).json({ error: 'Admin tidak dapat menonaktifkan akun yang sedang digunakan.' });
    const [result] = await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [isActive, id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    await audit(req, 'update_status', 'user', id, { is_active: isActive });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.get('/users', async (_req, res, next) => {
  try {
    const [users] = await pool.execute('SELECT id, name, email, role, institution, is_active, created_at FROM users ORDER BY name');
    res.json({ users });
  } catch (err) { next(err); }
});

export default router;
