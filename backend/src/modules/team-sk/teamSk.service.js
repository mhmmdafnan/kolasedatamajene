import { pool, withTransaction } from '../../config/db.js';

const SK_COLUMNS = `sk.id, sk.document_number, sk.title, sk.sk_date, sk.valid_from, sk.valid_until,
  sk.file_original_name, sk.file_mime, sk.file_size, sk.created_at, sk.updated_at`;

export async function list() {
  const [rows] = await pool.query(
    `SELECT ${SK_COLUMNS}, COUNT(m.id) AS member_count,
       (sk.valid_until IS NULL OR sk.valid_until >= CURDATE()) AS is_valid
     FROM team_sk sk LEFT JOIN team_members m ON m.team_sk_id = sk.id
     GROUP BY sk.id
     ORDER BY sk.sk_date IS NULL, sk.sk_date DESC, sk.id DESC`
  );
  return rows;
}

export async function findById(id) {
  const [rows] = await pool.query(
    `SELECT ${SK_COLUMNS}, sk.file_stored_name,
       (sk.valid_until IS NULL OR sk.valid_until >= CURDATE()) AS is_valid
     FROM team_sk sk WHERE sk.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function listMembers(skId) {
  const [rows] = await pool.query(
    `SELECT m.id, m.name, m.nip, m.position, m.institution_id, i.name AS institution_name, m.sequence_no
     FROM team_members m LEFT JOIN institutions i ON i.id = m.institution_id
     WHERE m.team_sk_id = ? ORDER BY m.sequence_no, m.id`,
    [skId]
  );
  return rows;
}

async function replaceMembers(conn, skId, members) {
  await conn.query('DELETE FROM team_members WHERE team_sk_id = ?', [skId]);
  if (!members.length) return;
  const values = members.map((m, idx) => [skId, m.name, m.nip, m.position, m.institution_id, idx + 1]);
  await conn.query('INSERT INTO team_members (team_sk_id, name, nip, position, institution_id, sequence_no) VALUES ?', [values]);
}

export async function create(data, file, members, userId) {
  return withTransaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO team_sk (document_number, title, sk_date, valid_from, valid_until,
         file_original_name, file_stored_name, file_mime, file_size, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.document_number, data.title, data.sk_date, data.valid_from, data.valid_until,
        file?.originalName ?? null, file?.storedName ?? null, file?.mime ?? null, file?.size ?? null, userId, userId]
    );
    if (members) await replaceMembers(conn, result.insertId, members);
    return result.insertId;
  });
}

/** fileChange: undefined = file tidak diubah, null = file dihapus, objek = file baru. */
export async function update(id, data, fileChange, members, userId) {
  return withTransaction(async (conn) => {
    const fields = ['document_number = ?', 'title = ?', 'sk_date = ?', 'valid_from = ?', 'valid_until = ?', 'updated_by = ?'];
    const params = [data.document_number, data.title, data.sk_date, data.valid_from, data.valid_until, userId];
    if (fileChange !== undefined) {
      fields.push('file_original_name = ?', 'file_stored_name = ?', 'file_mime = ?', 'file_size = ?');
      params.push(fileChange?.originalName ?? null, fileChange?.storedName ?? null, fileChange?.mime ?? null, fileChange?.size ?? null);
    }
    await conn.query(`UPDATE team_sk SET ${fields.join(', ')} WHERE id = ?`, [...params, id]);
    if (members) await replaceMembers(conn, id, members);
  });
}

export async function remove(id) {
  await pool.query('DELETE FROM team_sk WHERE id = ?', [id]);
}
