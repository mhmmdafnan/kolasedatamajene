import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pool } from '../db.js';
import { canReadVisibility, requireAdmin } from '../middleware/auth.js';
import { audit } from '../services/audit.js';

const router = Router();
const here = path.dirname(fileURLToPath(import.meta.url));
const storageDir = path.resolve(here, '../../storage/private');
fs.mkdirSync(storageDir, { recursive: true });
const allowedMimes = new Set(['application/pdf','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
const maxBytes = Math.max(1, Number(process.env.MAX_UPLOAD_MB || 15)) * 1024 * 1024;
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, storageDir),
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase().slice(0, 10)}`)
  }),
  limits: { fileSize: maxBytes, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, allowedMimes.has(file.mimetype))
});

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`SELECT d.id, d.realisation_id, d.document_type, d.original_name, d.mime_type, d.file_size, d.visibility, d.created_at, r.status AS realisation_status
      FROM realisation_documents d JOIN realisations r ON r.id=d.realisation_id ORDER BY d.created_at DESC`);
    res.json({ documents: rows.filter(d => canReadVisibility(req.user, d.visibility) && (req.user.role !== 'public' || d.realisation_status === 'published')) });
  } catch (err) { next(err); }
});

router.post('/', requireAdmin, (req, res, next) => {
  upload.single('file')(req, res, async (uploadErr) => {
    if (uploadErr) return res.status(400).json({ error: uploadErr.code === 'LIMIT_FILE_SIZE' ? `Ukuran file maksimal ${process.env.MAX_UPLOAD_MB || 15} MB.` : 'File tidak didukung atau gagal diunggah.' });
    if (!req.file) return res.status(400).json({ error: 'File wajib diunggah. Format yang diizinkan: PDF, JPG, PNG, WEBP, DOCX, PPTX, XLSX.' });
    try {
      const realisationId = Number(req.body.realisation_id);
      const documentType = String(req.body.document_type || 'other');
      const visibility = ['public','internal','admin'].includes(req.body.visibility) ? req.body.visibility : 'internal';
      if (!Number.isInteger(realisationId) || realisationId < 1 || !['invitation','material','documentation','minutes','report','other'].includes(documentType)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: 'Realisasi atau kategori dokumen tidak valid.' });
      }
      const [realisation] = await pool.execute('SELECT id FROM realisations WHERE id=?', [realisationId]);
      if (!realisation.length) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Realisasi tidak ditemukan.' });
      }
      const [result] = await pool.execute(`INSERT INTO realisation_documents
        (realisation_id, document_type, original_name, stored_name, file_path, mime_type, file_size, visibility, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [realisationId, documentType, path.basename(req.file.originalname).slice(0,255), path.basename(req.file.filename), req.file.path, req.file.mimetype, req.file.size, visibility, req.user.id]);
      await audit(req, 'upload', 'document', result.insertId, { realisationId, documentType, visibility });
      res.status(201).json({ id: result.insertId, realisation_id: realisationId, document_type: documentType, visibility });
    } catch (err) {
      try { fs.unlinkSync(req.file.path); } catch {}
      next(err);
    }
  });
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID tidak valid.' });
    const [rows] = await pool.execute('SELECT d.*, r.status AS realisation_status FROM realisation_documents d JOIN realisations r ON r.id=d.realisation_id WHERE d.id=? LIMIT 1', [id]);
    const doc = rows[0];
    if (!doc || !canReadVisibility(req.user, doc.visibility) || (req.user.role === 'public' && doc.realisation_status !== 'published')) {
      return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
    }
    if (!fs.existsSync(doc.file_path)) return res.status(404).json({ error: 'File tidak tersedia di server.' });
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(doc.original_name))}`);
    res.sendFile(path.resolve(doc.file_path));
  } catch (err) { next(err); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.execute('SELECT id, file_path FROM realisation_documents WHERE id=? LIMIT 1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
    await pool.execute('DELETE FROM realisation_documents WHERE id=?', [id]);
    try { if (fs.existsSync(rows[0].file_path)) fs.unlinkSync(rows[0].file_path); } catch (e) { console.error('File cleanup failed:', e.message); }
    await audit(req, 'delete', 'document', id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});
export default router;
