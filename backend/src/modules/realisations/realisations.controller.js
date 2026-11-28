import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, forbidden, notFound } from '../../utils/httpError.js';
import { canModifyOwned, VISIBILITIES } from '../../utils/permissions.js';
import { resolveOwner } from '../../utils/ownership.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import { removeManyStored } from '../../services/storage.js';
import { listForRealisation } from '../documents/documents.service.js';
import * as service from './realisations.service.js';

export const REALISATION_STATUSES = ['draft', 'published'];

async function validate(body) {
  const data = {
    plan_id: v.optionalId(body?.plan_id, 'Rencana'),
    title: v.text(body?.title, 'Nama kegiatan', { required: true, max: 255 }),
    target_institution_id: v.optionalId(body?.target_institution_id, 'Instansi sasaran'),
    actual_date: v.date(body?.actual_date, 'Tanggal pelaksanaan'),
    location: v.text(body?.location, 'Lokasi', { max: 255 }),
    description: v.text(body?.description, 'Deskripsi', { max: 20000 }),
    results: v.text(body?.results, 'Hasil', { max: 20000 }),
    status: v.oneOf(body?.status, 'Status', REALISATION_STATUSES, { fallback: 'draft' }),
    visibility: v.oneOf(body?.visibility, 'Visibilitas', VISIBILITIES, { fallback: 'public' })
  };
  if (data.status === 'published' && !data.actual_date) throw badRequest('Tanggal pelaksanaan wajib diisi sebelum dipublikasikan.');

  // Tanpa rencana = kegiatan insidental.
  data.is_incidental = data.plan_id === null;
  if (data.plan_id) {
    const plan = await service.findPlanBasic(data.plan_id);
    if (!plan) throw badRequest('Rencana yang dipilih tidak ditemukan.');
    // Instansi sasaran mengikuti rencana jika tidak diisi.
    if (!data.target_institution_id) data.target_institution_id = plan.target_institution_id;
  }
  return data;
}

const withPermissions = (user, row) => ({ ...row, is_incidental: Boolean(row.is_incidental), can_edit: canModifyOwned(user, row) });

async function getOr404(user, id) {
  const row = await service.findVisible(user, id);
  if (!row) throw notFound('Realisasi tidak ditemukan.');
  return row;
}

async function getEditableOr403(user, id) {
  const row = await getOr404(user, id);
  if (!canModifyOwned(user, row)) throw forbidden('Realisasi ini milik instansi lain. Anda hanya bisa mengubah data instansi Anda.');
  return row;
}

export const list = asyncHandler(async (req, res) => {
  const page = v.pagination(req.query);
  const { rows, total } = await service.list(req.user, {
    year: v.integer(req.query.year, 'Tahun', { min: 2000, max: 2200 }),
    planId: v.optionalId(req.query.plan_id, 'Rencana'),
    targetInstitutionId: v.optionalId(req.query.target_institution_id, 'Instansi sasaran'),
    status: req.query.status ? v.oneOf(req.query.status, 'Status', REALISATION_STATUSES) : null,
    q: v.text(req.query.q, 'Pencarian', { max: 100 }),
    mine: v.bool(req.query.mine),
    ...page
  });
  res.json({ data: rows.map((r) => withPermissions(req.user, r)), meta: v.pageMeta(page, total) });
});

export const detail = asyncHandler(async (req, res) => {
  const row = await getOr404(req.user, v.id(req.params.id));
  const documents = (await listForRealisation(req.user, row.id))
    .map(({ owner_institution_id: _o, ...d }) => d);
  res.json({ data: { ...withPermissions(req.user, row), documents } });
});

export const create = asyncHandler(async (req, res) => {
  const data = await validate(req.body);
  const id = await service.create(data, resolveOwner(req.user, req.body), req.user.id);
  await audit(req, 'create', 'realisation', id, { title: data.title });
  res.status(201).json({ data: withPermissions(req.user, await service.findVisible(req.user, id)) });
});

export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  await getEditableOr403(req.user, id);
  const data = await validate(req.body);
  await service.update(id, data, req.user.id, resolveOwner(req.user, req.body, { forUpdate: true }));
  await audit(req, 'update', 'realisation', id, { title: data.title });
  res.json({ data: withPermissions(req.user, await service.findVisible(req.user, id)) });
});

export const remove = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const row = await getEditableOr403(req.user, id);
  const files = await service.listStoredFileNames(id);
  await service.remove(id);
  await removeManyStored(files);
  await audit(req, 'delete', 'realisation', id, { title: row.title, documents_deleted: files.length });
  res.json({ data: { ok: true } });
});
