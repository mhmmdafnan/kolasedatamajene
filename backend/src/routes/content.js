import { Router } from 'express';
import { pool } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { audit } from '../services/audit.js';
const router = Router();

router.get('/general', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT title, body, updated_at FROM general_content WHERE id=1');
    res.json({ content: rows[0] || { title: 'Pembinaan Statistik', body: '' } });
  } catch (err) { next(err); }
});

router.put('/general', requireAdmin, async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    if (!title || !body) return res.status(400).json({ error: 'Judul dan isi informasi umum wajib diisi.' });
    await pool.execute('UPDATE general_content SET title=?, body=?, updated_by=? WHERE id=1', [title, body, req.user.id]);
    await audit(req, 'update', 'general_content', 1);
    res.json({ content: { title, body } });
  } catch (err) { next(err); }
});
export default router;
