import { pool } from '../../config/db.js';
import { SESSION_USER_SELECT } from '../../middleware/auth.js';

export async function findUserForLogin(email) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.institution_id, i.name AS institution_name,
       u.is_active, u.must_change_password, UNIX_TIMESTAMP(u.password_changed_at) AS pwd_ts
     FROM users u LEFT JOIN institutions i ON i.id = u.institution_id
     WHERE u.email = ? LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

export async function findSessionUser(id) {
  const [rows] = await pool.query(`${SESSION_USER_SELECT} WHERE u.id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function getPasswordHash(id) {
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0]?.password_hash || null;
}

export async function touchLastLogin(id) {
  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [id]);
}

export async function updateOwnPassword(id, hash) {
  await pool.query(
    'UPDATE users SET password_hash = ?, must_change_password = FALSE, password_changed_at = NOW() WHERE id = ?',
    [hash, id]
  );
}
