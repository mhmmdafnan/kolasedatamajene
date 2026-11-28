import { Router } from 'express';
import { pool } from '../../config/db.js';
import { requireSuperAdmin } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as v from '../../utils/validate.js';

const router = Router();

// GET /api/activity-logs?user_id=&entity_type=&action=&page=&limit=  (super admin)
router.get('/', requireSuperAdmin, asyncHandler(async (req, res) => {
  const page = v.pagination(req.query, { defaultLimit: 50, maxLimit: 200 });
  const where = [];
  const params = [];
  const userId = v.optionalId(req.query.user_id, 'Pengguna');
  const entityType = v.text(req.query.entity_type, 'Jenis data', { max: 80 });
  const action = v.text(req.query.action, 'Aksi', { max: 80 });
  if (userId) { where.push('l.user_id = ?'); params.push(userId); }
  if (entityType) { where.push('l.entity_type = ?'); params.push(entityType); }
  if (action) { where.push('l.action = ?'); params.push(action); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM activity_logs l ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT l.id, l.user_id, u.name AS user_name, u.email AS user_email, l.action, l.entity_type, l.entity_id,
       l.details, l.ip_address, l.created_at
     FROM activity_logs l LEFT JOIN users u ON u.id = l.user_id
     ${whereSql} ORDER BY l.id DESC LIMIT ? OFFSET ?`,
    [...params, page.limit, page.offset]
  );
  const data = rows.map((r) => ({ ...r, details: typeof r.details === 'string' ? safeJson(r.details) : r.details }));
  res.json({ data, meta: v.pageMeta(page, Number(total)) });
}));

function safeJson(s) {
  try { return JSON.parse(s); } catch { return s; }
}

export default router;
