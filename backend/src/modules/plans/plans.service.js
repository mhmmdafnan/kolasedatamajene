import { pool } from '../../config/db.js';
import { visibilityWhere } from '../../utils/permissions.js';

const SELECT = `SELECT p.id, p.year, p.title, p.target_institution_id, ti.name AS target_institution_name,
  p.objective, p.topic, p.planned_date, p.responsible_person, p.status, p.visibility,
  p.owner_institution_id, oi.name AS owner_institution_name,
  p.created_by, cu.name AS created_by_name, p.created_at, p.updated_at,
  (SELECT COUNT(*) FROM realisations rr WHERE rr.plan_id = p.id) AS realisation_count
  FROM plans p
  LEFT JOIN institutions ti ON ti.id = p.target_institution_id
  LEFT JOIN institutions oi ON oi.id = p.owner_institution_id
  LEFT JOIN users cu ON cu.id = p.created_by`;

export const FIELDS = ['year', 'title', 'target_institution_id', 'objective', 'topic', 'planned_date', 'responsible_person', 'status', 'visibility'];

export async function list(user, { year, status, targetInstitutionId, q, mine, limit, offset }) {
  const where = [visibilityWhere(user, 'plans', 'p')];
  const params = [];
  if (year) { where.push('p.year = ?'); params.push(year); }
  if (status) { where.push('p.status = ?'); params.push(status); }
  if (targetInstitutionId) { where.push('p.target_institution_id = ?'); params.push(targetInstitutionId); }
  if (q) { where.push('(p.title LIKE ? OR p.topic LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (mine && user.institution_id) { where.push('p.owner_institution_id = ?'); params.push(user.institution_id); }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM plans p WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `${SELECT} WHERE ${whereSql}
     ORDER BY p.year DESC, p.planned_date IS NULL, p.planned_date DESC, p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total: Number(total) };
}

export async function findVisible(user, id) {
  const [rows] = await pool.query(`${SELECT} WHERE p.id = ? AND ${visibilityWhere(user, 'plans', 'p')} LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function listRealisations(user, planId) {
  const [rows] = await pool.query(
    `SELECT r.id, r.title, r.actual_date, r.location, r.status, r.visibility
     FROM realisations r WHERE r.plan_id = ? AND ${visibilityWhere(user, 'realisations', 'r')}
     ORDER BY r.actual_date DESC, r.id DESC`,
    [planId]
  );
  return rows;
}

export async function create(data, ownerInstitutionId, userId) {
  const [result] = await pool.query(
    `INSERT INTO plans (${FIELDS.join(', ')}, owner_institution_id, created_by, updated_by)
     VALUES (${FIELDS.map(() => '?').join(', ')}, ?, ?, ?)`,
    [...FIELDS.map((f) => data[f]), ownerInstitutionId, userId, userId]
  );
  return result.insertId;
}

export async function update(id, data, userId, ownerInstitutionId) {
  const sets = [...FIELDS.map((f) => `${f} = ?`), 'updated_by = ?'];
  const params = [...FIELDS.map((f) => data[f]), userId];
  if (ownerInstitutionId !== undefined) { sets.push('owner_institution_id = ?'); params.push(ownerInstitutionId); }
  await pool.query(`UPDATE plans SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
}

export async function remove(id) {
  await pool.query('DELETE FROM plans WHERE id = ?', [id]);
}
