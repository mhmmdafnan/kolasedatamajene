import { Router } from 'express';
import { pool } from '../db.js';
import { canReadVisibility, requireAdmin } from '../middleware/auth.js';
import { audit } from '../services/audit.js';

const router = Router();
const fields = ['plan_id','title','target_institution','actual_date','location','description','results','is_incidental','status','visibility'];
function validate(body) {
  const data = {};
  for (const f of fields) data[f] = body?.[f] ?? null;
  data.plan_id = data.plan_id ? Number(data.plan_id) : null;
  data.title = String(data.title || '').trim();
  data.is_incidental = Boolean(data.is_incidental);
  if (!data.title) return { error: 'Nama kegiatan wajib diisi.' };
  if (!data.plan_id) data.is_incidental = true;
  if (!['draft','published'].includes(data.status)) data.status = 'draft';
  if (!['public','internal','admin'].includes(data.visibility)) data.visibility = 'internal';
  return { data };
}

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`SELECT r.*, p.title AS plan_title, u.name AS created_by_name
      FROM realisations r LEFT JOIN plans p ON p.id=r.plan_id LEFT JOIN users u ON u.id=r.created_by
      ORDER BY r.actual_date DESC, r.id DESC`);
    res.json({ realisations: rows.filter(r => canReadVisibility(req.user, r.visibility) && (req.user.role !== 'public' || r.status === 'published')) });
  } catch (err) { next(err); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { data, error } = validate(req.body);
    if (error) return res.status(400).json({ error });
    const [result] = await pool.execute(
      `INSERT INTO realisations (${fields.join(',')}, created_by) VALUES (${fields.map(() => '?').join(',')}, ?)`,
      [...fields.map(f => data[f]), req.user.id]
    );
    await audit(req, 'create', 'realisation', result.insertId, { title: data.title });
    res.status(201).json({ id: result.insertId, ...data });
  } catch (err) { next(err); }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { data, error } = validate(req.body);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID tidak valid.' });
    if (error) return res.status(400).json({ error });
    const [result] = await pool.execute(`UPDATE realisations SET ${fields.map(f => `${f}=?`).join(', ')} WHERE id=?`, [...fields.map(f => data[f]), id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Realisasi tidak ditemukan.' });
    await audit(req, 'update', 'realisation', id, { title: data.title });
    res.json({ id, ...data });
  } catch (err) { next(err); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID tidak valid.' });
    const [result] = await pool.execute('DELETE FROM realisations WHERE id=?', [id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Realisasi tidak ditemukan.' });
    await audit(req, 'delete', 'realisation', id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
