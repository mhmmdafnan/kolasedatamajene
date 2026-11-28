import { pool } from '../../config/db.js';
import { visibilityWhere } from '../../utils/permissions.js';

export const DOCUMENT_TYPES = ['invitation', 'material', 'documentation', 'minutes', 'report', 'other'];

const SELECT = `SELECT d.id, d.realisation_id, r.title AS realisation_title, d.document_type, d.original_name,
  d.mime_type, d.file_size, d.visibility, d.uploaded_by, u.name AS uploaded_by_name, d.created_at,
  r.owner_institution_id
  FROM realisation_documents d
  JOIN realisations r ON r.id = d.realisation_id
  LEFT JOIN users u ON u.id = d.uploaded_by`;

export async function list(user, { realisationId, documentType, limit, offset }) {
  const where = [visibilityWhere(user, 'documents', 'd', 'r')];
  const params = [];
  if (realisationId) { where.push('d.realisation_id = ?'); params.push(realisationId); }
  if (documentType) { where.push('d.document_type = ?'); params.push(documentType); }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM realisation_documents d JOIN realisations r ON r.id = d.realisation_id WHERE ${whereSql}`,
    params
  );
  const [rows] = await pool.query(
    `${SELECT} WHERE ${whereSql} ORDER BY d.created_at DESC, d.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total: Number(total) };
}

export async function listForRealisation(user, realisationId) {
  const [rows] = await pool.query(
    `${SELECT} WHERE d.realisation_id = ? AND ${visibilityWhere(user, 'documents', 'd', 'r')}
     ORDER BY FIELD(d.document_type, 'invitation','material','documentation','minutes','report','other'), d.created_at`,
    [realisationId]
  );
  return rows;
}

/** Termasuk stored_name (untuk unduh/hapus). Null jika tidak ada atau tidak boleh dilihat. */
export async function findVisible(user, id) {
  const [rows] = await pool.query(
    `SELECT d.*, r.owner_institution_id FROM realisation_documents d
     JOIN realisations r ON r.id = d.realisation_id
     WHERE d.id = ? AND ${visibilityWhere(user, 'documents', 'd', 'r')} LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function findRowById(id) {
  const [rows] = await pool.query(`${SELECT} WHERE d.id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function create({ realisationId, documentType, visibility, file, userId }) {
  const [result] = await pool.query(
    `INSERT INTO realisation_documents
       (realisation_id, document_type, original_name, stored_name, mime_type, file_size, sha256, visibility, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [realisationId, documentType, file.originalName, file.storedName, file.mime, file.size, file.sha256, visibility, userId]
  );
  return result.insertId;
}

export async function updateMeta(id, { documentType, visibility }) {
  await pool.query('UPDATE realisation_documents SET document_type = ?, visibility = ? WHERE id = ?', [documentType, visibility, id]);
}

export async function remove(id) {
  await pool.query('DELETE FROM realisation_documents WHERE id = ?', [id]);
}
