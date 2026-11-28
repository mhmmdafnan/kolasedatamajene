import { pool } from '../../config/db.js';

const COLUMNS = 'id, name, short_name, type, is_active, created_at, updated_at';

export async function list({ includeInactive = false } = {}) {
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM institutions ${includeInactive ? '' : 'WHERE is_active = 1'}
     ORDER BY type = 'bps' DESC, name`
  );
  return rows;
}

export async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM institutions WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function create(data) {
  const [result] = await pool.query(
    'INSERT INTO institutions (name, short_name, type) VALUES (?, ?, ?)',
    [data.name, data.short_name, data.type]
  );
  return findById(result.insertId);
}

export async function update(id, data) {
  const [result] = await pool.query(
    'UPDATE institutions SET name = ?, short_name = ?, type = ? WHERE id = ?',
    [data.name, data.short_name, data.type, id]
  );
  return result.affectedRows ? findById(id) : null;
}

export async function setActive(id, isActive) {
  const [result] = await pool.query('UPDATE institutions SET is_active = ? WHERE id = ?', [isActive, id]);
  return result.affectedRows > 0;
}
