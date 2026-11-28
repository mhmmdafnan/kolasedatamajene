import { pool } from '../../config/db.js';
import { visibilityWhere } from '../../utils/permissions.js';

const SELECT = `SELECT r.id, r.plan_id, p.title AS plan_title, r.title,
  r.target_institution_id, ti.name AS target_institution_name,
  r.actual_date, r.location, r.description, r.results, r.is_incidental, r.status, r.visibility,
  r.owner_institution_id, oi.name AS owner_institution_name,
  r.created_by, cu.name AS created_by_name, r.created_at, r.updated_at
  FROM realisations r
  LEFT JOIN plans p ON p.id = r.plan_id
  LEFT JOIN institutions ti ON ti.id = r.target_institution_id
  LEFT JOIN institutions oi ON oi.id = r.owner_institution_id
  LEFT JOIN users cu ON cu.id = r.created_by`;

export const FIELDS = ['plan_id', 'title', 'target_institution_id', 'actual_date', 'location', 'description', 'results', 'is_incidental', 'status', 'visibility'];

export async function list(user, { year, planId, targetInstitutionId, status, q, mine, limit, offset }) {
  const where = [visibilityWhere(user, 'realisations', 'r')];
  const params = [];
  if (year) { where.push('YEAR(r.actual_date) = ?'); params.push(year); }
  if (planId) { where.push('r.plan_id = ?'); params.push(planId); }
  if (targetInstitutionId) { where.push('r.target_institution_id = ?'); params.push(targetInstitutionId); }
  if (status) { where.push('r.status = ?'); params.push(status); }
  if (q) { where.push('(r.title LIKE ? OR r.location LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (mine && user.institution_id) { where.push('r.owner_institution_id = ?'); params.push(user.institution_id); }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM realisations r WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `${SELECT} WHERE ${whereSql}
     ORDER BY r.actual_date IS NULL, r.actual_date DESC, r.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total: Number(total) };
}

export async function findVisible(user, id) {
  const [rows] = await pool.query(`${SELECT} WHERE r.id = ? AND ${visibilityWhere(user, 'realisations', 'r')} LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function findPlanBasic(planId) {
  const [rows] = await pool.query('SELECT id, target_institution_id FROM plans WHERE id = ? LIMIT 1', [planId]);
  return rows[0] || null;
}

export async function listStoredFileNames(realisationId) {
  const [rows] = await pool.query('SELECT stored_name FROM realisation_documents WHERE realisation_id = ?', [realisationId]);
  return rows.map((r) => r.stored_name);
}

export async function create(data, ownerInstitutionId, userId) {
  const [result] = await pool.query(
    `INSERT INTO realisations (${FIELDS.join(', ')}, owner_institution_id, created_by, updated_by)
     VALUES (${FIELDS.map(() => '?').join(', ')}, ?, ?, ?)`,
    [...FIELDS.map((f) => data[f]), ownerInstitutionId, userId, userId]
  );
  return result.insertId;
}

export async function update(id, data, userId, ownerInstitutionId) {
  const sets = [...FIELDS.map((f) => `${f} = ?`), 'updated_by = ?'];
  const params = [...FIELDS.map((f) => data[f]), userId];
  if (ownerInstitutionId !== undefined) { sets.push('owner_institution_id = ?'); params.push(ownerInstitutionId); }
  await pool.query(`UPDATE realisations SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
}

export async function remove(id) {
  // Dokumen ikut terhapus dari database lewat ON DELETE CASCADE.
  await pool.query('DELETE FROM realisations WHERE id = ?', [id]);
}
