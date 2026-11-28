import { asyncHandler } from '../../utils/asyncHandler.js';
import { conflict, forbidden, notFound } from '../../utils/httpError.js';
import { canModifyOwned, VISIBILITIES } from '../../utils/permissions.js';
import { resolveOwner } from '../../utils/ownership.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import * as service from './plans.service.js';

export const PLAN_STATUSES = ['draft', 'planned', 'completed', 'cancelled'];

function validate(body) {
  return {
    year: v.integer(body?.year, 'Tahun', { required: true, min: 2000, max: 2200 }),
    title: v.text(body?.title, 'Nama kegiatan', { required: true, max: 255 }),
    target_institution_id: v.optionalId(body?.target_institution_id, 'Instansi sasaran'),
    objective: v.text(body?.objective, 'Tujuan', { max: 10000 }),
    topic: v.text(body?.topic, 'Topik', { max: 10000 }),
    planned_date: v.date(body?.planned_date, 'Tanggal rencana'),
    responsible_person: v.text(body?.responsible_person, 'Penanggung jawab', { max: 150 }),
    status: v.oneOf(body?.status, 'Status', PLAN_STATUSES, { fallback: 'draft' }),
    visibility: v.oneOf(body?.visibility, 'Visibilitas', VISIBILITIES, { fallback: 'public' })
  };
}

const withPermissions = (user, row) => ({ ...row, realisation_count: Number(row.realisation_count || 0), can_edit: canModifyOwned(user, row) });

async function getOr404(user, id) {
  const plan = await service.findVisible(user, id);
  if (!plan) throw notFound('Rencana tidak ditemukan.');
  return plan;
}

async function getEditableOr403(user, id) {
  const plan = await getOr404(user, id);
  if (!canModifyOwned(user, plan)) throw forbidden('Rencana ini milik instansi lain. Anda hanya bisa mengubah data instansi Anda.');
  return plan;
}

export const list = asyncHandler(async (req, res) => {
  const page = v.pagination(req.query);
  const { rows, total } = await service.list(req.user, {
    year: v.integer(req.query.year, 'Tahun', { min: 2000, max: 2200 }),
    status: req.query.status ? v.oneOf(req.query.status, 'Status', PLAN_STATUSES) : null,
    targetInstitutionId: v.optionalId(req.query.target_institution_id, 'Instansi sasaran'),
    q: v.text(req.query.q, 'Pencarian', { max: 100 }),
    mine: v.bool(req.query.mine),
    ...page
  });
  res.json({ data: rows.map((r) => withPermissions(req.user, r)), meta: v.pageMeta(page, total) });
});

export const detail = asyncHandler(async (req, res) => {
  const plan = await getOr404(req.user, v.id(req.params.id));
  res.json({ data: { ...withPermissions(req.user, plan), realisations: await service.listRealisations(req.user, plan.id) } });
});

export const create = asyncHandler(async (req, res) => {
  const data = validate(req.body);
  const id = await service.create(data, resolveOwner(req.user, req.body), req.user.id);
  await audit(req, 'create', 'plan', id, { title: data.title });
  res.status(201).json({ data: withPermissions(req.user, await service.findVisible(req.user, id)) });
});

export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  await getEditableOr403(req.user, id);
  const data = validate(req.body);
  await service.update(id, data, req.user.id, resolveOwner(req.user, req.body, { forUpdate: true }));
  await audit(req, 'update', 'plan', id, { title: data.title });
  res.json({ data: withPermissions(req.user, await service.findVisible(req.user, id)) });
});

export const remove = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const plan = await getEditableOr403(req.user, id);
  if (Number(plan.realisation_count) > 0) {
    throw conflict('Rencana ini sudah punya realisasi. Hapus atau lepaskan realisasinya terlebih dahulu.', 'HAS_REALISATIONS');
  }
  await service.remove(id);
  await audit(req, 'delete', 'plan', id, { title: plan.title });
  res.json({ data: { ok: true } });
});
