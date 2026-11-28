import { pool } from '../../config/db.js';
import { visibilityWhere } from '../../utils/permissions.js';

const COLUMNS = `lb.id, lb.title, lb.regulation_number, lb.regulation_year, lb.description, lb.external_url,
  lb.file_original_name, lb.file_mime, lb.file_size, lb.visibility, lb.is_active, lb.created_at, lb.updated_at`;

export async function list(user, { q, year }) {
  const where = [visibilityWhere(user, 'legalBases', 'lb')];
  const params = [];
  if (q) { where.push('(lb.title LIKE ? OR lb.regulation_number LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (year) { where.push('lb.regulation_year = ?'); params.push(year); }
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM legal_bases lb WHERE ${where.join(' AND ')}
     ORDER BY lb.regulation_year IS NULL, lb.regulation_year DESC, lb.title`,
    params
  );
  return rows;
}

/** Mengembalikan null juga jika data ada tapi tidak boleh dilihat user ini. */
export async function findVisible(user, id) {
  const [rows] = await pool.query(
    `SELECT ${COLUMNS}, lb.file_stored_name FROM legal_bases lb
     WHERE lb.id = ? AND ${visibilityWhere(user, 'legalBases', 'lb')} LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

const DATA_FIELDS = ['title', 'regulation_number', 'regulation_year', 'description', 'external_url', 'visibility', 'is_active'];

export async function create(data, file, userId) {
  const [result] = await pool.query(
    `INSERT INTO legal_bases (${DATA_FIELDS.join(', ')}, file_original_name, file_stored_name, file_mime, file_size, created_by, updated_by)
     VALUES (${DATA_FIELDS.map(() => '?').join(', ')}, ?, ?, ?, ?, ?, ?)`,
    [...DATA_FIELDS.map((f) => data[f]), file?.originalName ?? null, file?.storedName ?? null, file?.mime ?? null, file?.size ?? null, userId, userId]
  );
  return result.insertId;
}

/** fileChange: undefined = tidak diubah, null = dihapus, objek = file baru. */
export async function update(id, data, fileChange, userId) {
  const sets = DATA_FIELDS.map((f) => `${f} = ?`);
  const params = DATA_FIELDS.map((f) => data[f]);
  sets.push('updated_by = ?');
  params.push(userId);
  if (fileChange !== undefined) {
    sets.push('file_original_name = ?', 'file_stored_name = ?', 'file_mime = ?', 'file_size = ?');
    params.push(fileChange?.originalName ?? null, fileChange?.storedName ?? null, fileChange?.mime ?? null, fileChange?.size ?? null);
  }
  await pool.query(`UPDATE legal_bases SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
}

export async function remove(id) {
  await pool.query('DELETE FROM legal_bases WHERE id = ?', [id]);
}
