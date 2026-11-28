import multer from 'multer';
import { env } from '../config/env.js';
import { badRequest } from '../utils/httpError.js';

/**
 * Menerima satu file di memori (belum ditulis ke disk).
 * Isi file dicek dulu di services/storage.js sebelum disimpan.
 */
export function uploadSingle(field = 'file') {
  const handler = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1, fields: 30 }
  }).single(field);

  return (req, res, next) => handler(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(badRequest(`Ukuran file maksimal ${env.maxUploadMb} MB.`, 'FILE_TOO_LARGE'));
    if (err instanceof multer.MulterError) return next(badRequest(`Upload gagal: hanya boleh satu file pada field "${field}".`, 'UPLOAD_FAILED'));
    return next(err);
  });
}
