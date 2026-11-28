import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, notFound } from '../../utils/httpError.js';
import { isSuperAdmin } from '../../utils/permissions.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import * as service from './institutions.service.js';

const TYPES = ['bps', 'opd', 'lainnya'];

function validate(body) {
  return {
    name: v.text(body?.name, 'Nama instansi', { required: true, max: 190 }),
    short_name: v.text(body?.short_name, 'Singkatan', { max: 50 }),
    type: v.oneOf(body?.type, 'Jenis instansi', TYPES, { fallback: 'opd' })
  };
}

export const list = asyncHandler(async (req, res) => {
  // Super admin bisa melihat instansi nonaktif dengan ?all=1
  const includeInactive = isSuperAdmin(req.user) && v.bool(req.query.all);
  res.json({ data: await service.list({ includeInactive }) });
});

export const create = asyncHandler(async (req, res) => {
  const institution = await service.create(validate(req.body));
  await audit(req, 'create', 'institution', institution.id, { name: institution.name });
  res.status(201).json({ data: institution });
});

export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const institution = await service.update(id, validate(req.body));
  if (!institution) throw notFound('Instansi tidak ditemukan.');
  await audit(req, 'update', 'institution', id, { name: institution.name });
  res.json({ data: institution });
});

export const setStatus = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  if (typeof req.body?.is_active !== 'boolean') throw badRequest('is_active harus bernilai true atau false.');
  if (!(await service.setActive(id, req.body.is_active))) throw notFound('Instansi tidak ditemukan.');
  await audit(req, 'update_status', 'institution', id, { is_active: req.body.is_active });
  res.json({ data: await service.findById(id) });
});
