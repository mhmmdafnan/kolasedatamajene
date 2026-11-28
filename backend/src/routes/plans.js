import { Router } from 'express';
import { pool } from '../db.js';
import { canReadVisibility, requireAdmin } from '../middleware/auth.js';
import { audit } from '../services/audit.js';

const router = Router();
const fields = ['year','title','target_institution','objective','topic','planned_date','responsible_person','status','visibility'];
function validate(body) {
  const data = {};
  for (const f of fields) data[f] = body?.[f] ?? null;
  data.year = Number(data.year);
  data.title = String(data.title || '').trim();
  if (!data.title || !Number.isInteger(data.year) || data.year < 2000 || data.year > 2200) return { error: 'Nama kegiatan dan tahun yang valid wajib diisi.' };
  if (!['draft','planned','completed','cancelled'].includes(data.status)) data.status = 'draft';
  if (!['public','internal','admin'].includes(data.visibility)) data.visibility = 'internal';
  return { data };
}

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT p.*, u.name AS created_by_name FROM plans p LEFT JOIN users u ON u.id=p.created_by ORDER BY p.year DESC, p.planned_date IS NULL, p.planned_date DESC, p.id DESC');
    res.json({ plans: rows.filter(p => canReadVisibility(req.user, p.visibility) && (req.user.role !== 'public' || p.status !== 'draft')) });
  } catch (err) { next(err); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { data, error } = validate(req.body);
    if (error) return res.status(400).json({ error });
    const [result] = await pool.execute(
      `INSERT INTO plans (${fields.join(',')}, created_by) VALUES (${fields.map(() => '?').join(',')}, ?)`,
      [...fields.map(f => data[f]), req.user.id]
    );
    await audit(req, 'create', 'plan', result.insertId, { title: data.title });
    res.status(201).json({ id: result.insertId, ...data });
  } catch (err) { next(err); }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { data, error } = validate(req.body);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID tidak valid.' });
    if (error) return res.status(400).json({ error });
    const [result] = await pool.execute(`UPDATE plans SET ${fields.map(f => `${f}=?`).join(', ')} WHERE id=?`, [...fields.map(f => data[f]), id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Rencana tidak ditemukan.' });
    await audit(req, 'update', 'plan', id, { title: data.title });
    res.json({ id, ...data });
  } catch (err) { next(err); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID tidak valid.' });
    const [result] = await pool.execute('DELETE FROM plans WHERE id=?', [id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Rencana tidak ditemukan.' });
    await audit(req, 'delete', 'plan', id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
