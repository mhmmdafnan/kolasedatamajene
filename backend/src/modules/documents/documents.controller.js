import { asyncHandler } from '../../utils/asyncHandler.js';
import { forbidden, notFound } from '../../utils/httpError.js';
import { canModifyOwned, VISIBILITIES } from '../../utils/permissions.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import { removeStored, saveUpload, sendStoredFile } from '../../services/storage.js';
import { findVisible as findRealisation } from '../realisations/realisations.service.js';
import { recordDownload } from '../stats/stats.service.js';
import * as service from './documents.service.js';

const toDocument = (user, d) => {
  const { stored_name: _s, sha256: _h, file_path: _p, owner_institution_id: _o, ...rest } = d;
  return { ...rest, can_edit: canModifyOwned(user, d) };
};

async function getOr404(user, id) {
  const doc = await service.findVisible(user, id);
  // Dokumen yang tidak boleh diakses dibalas 404, supaya keberadaannya tidak bisa ditebak.
  if (!doc) throw notFound('Dokumen tidak ditemukan.');
  return doc;
}

export const list = asyncHandler(async (req, res) => {
  const page = v.pagination(req.query, { defaultLimit: 50 });
  const { rows, total } = await service.list(req.user, {
    realisationId: v.optionalId(req.query.realisation_id, 'Realisasi'),
    documentType: req.query.document_type ? v.oneOf(req.query.document_type, 'Jenis dokumen', service.DOCUMENT_TYPES) : null,
    ...page
  });
  res.json({ data: rows.map((d) => toDocument(req.user, d)), meta: v.pageMeta(page, total) });
});

export const upload = asyncHandler(async (req, res) => {
  const realisationId = v.id(req.body?.realisation_id, 'Realisasi');
  const documentType = v.oneOf(req.body?.document_type, 'Jenis dokumen', service.DOCUMENT_TYPES, { fallback: 'other' });
  const visibility = v.oneOf(req.body?.visibility, 'Visibilitas', VISIBILITIES, { fallback: 'internal' });

  const realisation = await findRealisation(req.user, realisationId);
  if (!realisation) throw notFound('Realisasi tidak ditemukan.');
  if (!canModifyOwned(req.user, realisation)) throw forbidden('Anda hanya bisa mengunggah dokumen ke realisasi milik instansi Anda.');

  const file = await saveUpload(req.file);
  let id;
  try {
    id = await service.create({ realisationId, documentType, visibility, file, userId: req.user.id });
  } catch (err) {
    await removeStored(file.storedName);
    throw err;
  }
  await audit(req, 'upload', 'document', id, { realisation_id: realisationId, document_type: documentType, visibility });
  res.status(201).json({ data: toDocument(req.user, await service.findRowById(id)) });
});

// Ubah jenis/visibilitas dokumen tanpa upload ulang.
export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const doc = await getOr404(req.user, id);
  if (!canModifyOwned(req.user, doc)) throw forbidden('Dokumen ini milik instansi lain.');
  const documentType = v.oneOf(req.body?.document_type, 'Jenis dokumen', service.DOCUMENT_TYPES, { fallback: doc.document_type });
  const visibility = v.oneOf(req.body?.visibility, 'Visibilitas', VISIBILITIES, { fallback: doc.visibility });
  await service.updateMeta(id, { documentType, visibility });
  await audit(req, 'update', 'document', id, { document_type: documentType, visibility });
  res.json({ data: toDocument(req.user, await service.findRowById(id)) });
});

export const download = asyncHandler(async (req, res) => {
  const doc = await getOr404(req.user, v.id(req.params.id));
  if (doc.visibility !== 'public') await audit(req, 'download', 'document', doc.id);
  recordDownload('document', doc.id);
  sendStoredFile(res, { storedName: doc.stored_name, originalName: doc.original_name, mime: doc.mime_type }, { inline: v.bool(req.query.inline) });
});

export const remove = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const doc = await getOr404(req.user, id);
  if (!canModifyOwned(req.user, doc)) throw forbidden('Dokumen ini milik instansi lain.');
  await service.remove(id);
  await removeStored(doc.stored_name);
  await audit(req, 'delete', 'document', id, { realisation_id: doc.realisation_id, original_name: doc.original_name });
  res.json({ data: { ok: true } });
});
