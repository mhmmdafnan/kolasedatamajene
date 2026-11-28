import { HttpError } from '../utils/httpError.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.', code: 'NOT_FOUND' });
}

const DB_ERRORS = {
  ER_DUP_ENTRY: [409, 'Data dengan nilai yang sama sudah ada.', 'DUPLICATE'],
  ER_NO_REFERENCED_ROW_2: [400, 'Data rujukan (misalnya instansi atau rencana) tidak ditemukan.', 'INVALID_REFERENCE'],
  ER_ROW_IS_REFERENCED_2: [409, 'Data masih dipakai oleh data lain sehingga tidak bisa dihapus.', 'IN_USE'],
  ER_CHECK_CONSTRAINT_VIOLATED: [400, 'Data tidak memenuhi aturan validasi.', 'CONSTRAINT'],
  ER_CONSTRAINT_FAILED: [400, 'Data tidak memenuhi aturan validasi.', 'CONSTRAINT'],
  ER_NO_SUCH_TABLE: [503, 'Struktur database belum siap. Jalankan schema.sql terlebih dahulu.', 'DB_NOT_READY'],
  ER_BAD_DB_ERROR: [503, 'Database belum dibuat. Jalankan schema.sql terlebih dahulu.', 'DB_NOT_READY'],
  ER_BAD_FIELD_ERROR: [503, 'Struktur database tidak sesuai. Jalankan schema.sql versi terbaru.', 'DB_NOT_READY'],
  ECONNREFUSED: [503, 'Database tidak dapat dihubungi. Pastikan MySQL/MariaDB berjalan.', 'DB_UNAVAILABLE']
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Format JSON tidak valid.', code: 'BAD_JSON' });
  }
  const mapped = DB_ERRORS[err?.code];
  if (mapped) {
    if (mapped[0] >= 500) console.error(err?.message);
    return res.status(mapped[0]).json({ error: mapped[1], code: mapped[2] });
  }
  console.error(err?.stack || err);
  return res.status(500).json({ error: 'Terjadi kesalahan pada server.', code: 'INTERNAL' });
}
