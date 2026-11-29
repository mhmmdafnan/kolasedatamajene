import { asyncHandler } from '../../utils/asyncHandler.js';
import { recordDownload } from '../stats/stats.service.js';
import { notFound } from '../../utils/httpError.js';
import { VISIBILITIES } from '../../utils/permissions.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import { removeStored, saveUpload, sendStoredFile } from '../../services/storage.js';
import * as service from './legalBases.service.js';

function validate(body) {
  return {
    title: v.text(body?.title, 'Judul', { required: true, max: 255 }),
    regulation_number: v.text(body?.regulation_number, 'Nomor peraturan', { max: 150 }),
    regulation_year: v.integer(body?.regulation_year, 'Tahun peraturan', { min: 1900, max: 2200 }),
    description: v.text(body?.description, 'Keterangan', { max: 5000 }),
    external_url: v.url(body?.external_url, 'Tautan'),
    visibility: v.oneOf(body?.visibility, 'Visibilitas', VISIBILITIES, { fallback: 'internal' }),
    is_active: v.bool(body?.is_active, true)
  };
}

const toLegal = ({ file_stored_name: _hidden, ...lb }) => ({ ...lb, is_active: Boolean(lb.is_active), has_file: Boolean(lb.file_original_name) });

async function getOr404(user, id) {
  const lb = await service.findVisible(user, id);
  if (!lb) throw notFound('Dasar hukum tidak ditemukan.');
  return lb;
}

export const list = asyncHandler(async (req, res) => {
  const rows = await service.list(req.user, {
    q: v.text(req.query.q, 'Pencarian', { max: 100 }),
    year: v.integer(req.query.year, 'Tahun', { min: 1900, max: 2200 })
  });
  res.json({ data: rows.map(toLegal) });
});

export const detail = asyncHandler(async (req, res) => {
  res.json({ data: toLegal(await getOr404(req.user, v.id(req.params.id))) });
});

export const create = asyncHandler(async (req, res) => {
  const data = validate(req.body);
  const file = await saveUpload(req.file, { required: false });
  let id;
  try {
    id = await service.create(data, file, req.user.id);
  } catch (err) {
    await removeStored(file?.storedName);
    throw err;
  }
  await audit(req, 'create', 'legal_basis', id, { title: data.title });
  res.status(201).json({ data: toLegal(await service.findVisible(req.user, id)) });
});

export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const old = await getOr404(req.user, id);
  const data = validate(req.body);
  const newFile = await saveUpload(req.file, { required: false });
  const fileChange = newFile || (v.bool(req.body?.remove_file) ? null : undefined);
  try {
    await service.update(id, data, fileChange, req.user.id);
  } catch (err) {
    await removeStored(newFile?.storedName);
    throw err;
  }
  if (fileChange !== undefined) await removeStored(old.file_stored_name);
  await audit(req, 'update', 'legal_basis', id, { title: data.title });
  res.json({ data: toLegal(await service.findVisible(req.user, id)) });
});

export const remove = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const lb = await getOr404(req.user, id);
  await service.remove(id);
  await removeStored(lb.file_stored_name);
  await audit(req, 'delete', 'legal_basis', id, { title: lb.title });
  res.json({ data: { ok: true } });
});

export const downloadFile = asyncHandler(async (req, res) => {
  const lb = await getOr404(req.user, v.id(req.params.id));
  if (!lb.file_stored_name) throw notFound('Dasar hukum ini belum memiliki file.');
  recordDownload('legal_basis', lb.id);
  sendStoredFile(res, { storedName: lb.file_stored_name, originalName: lb.file_original_name, mime: lb.file_mime }, { inline: v.bool(req.query.inline) });
});
