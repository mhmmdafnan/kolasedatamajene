import { Router } from 'express';
import { pool } from '../../config/db.js';
import { requireSuperAdmin } from '../../middleware/auth.js';
import { audit } from '../../services/audit.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { text } from '../../utils/validate.js';

const router = Router();

// GET /api/content/general  (publik)
router.get('/general', asyncHandler(async (_req, res) => {
  const [rows] = await pool.query('SELECT title, body, updated_at FROM general_content WHERE id = 1');
  res.json({ data: rows[0] || { title: 'Sosialisasi Statistik', body: '', updated_at: null } });
}));

// PUT /api/content/general  (super admin)
router.put('/general', requireSuperAdmin, asyncHandler(async (req, res) => {
  const title = text(req.body?.title, 'Judul', { required: true, max: 255 });
  const body = text(req.body?.body, 'Isi', { required: true, max: 200000 });
  // Pastikan baris id=1 ada, lalu perbarui isinya.
  await pool.query("INSERT IGNORE INTO general_content (id, title, body) VALUES (1, '', '')");
  await pool.query('UPDATE general_content SET title = ?, body = ?, updated_by = ? WHERE id = 1', [title, body, req.user.id]);
  await audit(req, 'update', 'general_content', 1);
  res.json({ data: { title, body } });
}));

export default router;
