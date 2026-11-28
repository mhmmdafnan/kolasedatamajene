import { pool } from '../../config/db.js';

const SELECT = `SELECT u.id, u.name, u.email, u.role, u.institution_id, i.name AS institution_name,
  u.is_active, u.must_change_password, u.last_login_at, u.created_at, u.updated_at
  FROM users u LEFT JOIN institutions i ON i.id = u.institution_id`;

export async function list({ q, role, institutionId, active, limit, offset }) {
  const where = [];
  const params = [];
  if (q) { where.push('(u.name LIKE ? OR u.email LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (role) { where.push('u.role = ?'); params.push(role); }
  if (institutionId) { where.push('u.institution_id = ?'); params.push(institutionId); }
  if (active !== null && active !== undefined) { where.push('u.is_active = ?'); params.push(active); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, params);
  const [rows] = await pool.query(`${SELECT} ${whereSql} ORDER BY u.name LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return { rows, total: Number(total) };
}

export async function findById(id) {
  const [rows] = await pool.query(`${SELECT} WHERE u.id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function create(data, passwordHash, createdBy) {
  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, institution_id, must_change_password, created_by)
     VALUES (?, ?, ?, ?, ?, TRUE, ?)`,
    [data.name, data.email, passwordHash, data.role, data.institution_id, createdBy]
  );
  return findById(result.insertId);
}

export async function update(id, data) {
  await pool.query(
    'UPDATE users SET name = ?, email = ?, role = ?, institution_id = ? WHERE id = ?',
    [data.name, data.email, data.role, data.institution_id, id]
  );
  return findById(id);
}

export async function setActive(id, isActive) {
  await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [isActive, id]);
}

/** Reset oleh super admin: password sementara + wajib ganti + semua sesi lama keluar. */
export async function resetPassword(id, passwordHash) {
  await pool.query(
    'UPDATE users SET password_hash = ?, must_change_password = TRUE, password_changed_at = NOW() WHERE id = ?',
    [passwordHash, id]
  );
}

export async function countActiveSuperAdmins() {
  const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM users WHERE role = 'super_admin' AND is_active = 1");
  return Number(total);
}

export async function institutionIsActive(id) {
  const [rows] = await pool.query('SELECT is_active FROM institutions WHERE id = ? LIMIT 1', [id]);
  return Boolean(rows[0]?.is_active);
}
