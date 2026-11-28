import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, notFound } from '../../utils/httpError.js';
import { generateTempPassword, hashPassword } from '../../utils/password.js';
import { ROLES, USER_ROLES } from '../../utils/permissions.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import * as service from './users.service.js';

const toUser = (u) => ({ ...u, is_active: Boolean(u.is_active), must_change_password: Boolean(u.must_change_password) });

async function validate(body) {
  const data = {
    name: v.text(body?.name, 'Nama', { required: true, max: 150 }),
    email: v.email(body?.email),
    role: v.oneOf(body?.role, 'Role', USER_ROLES, { fallback: ROLES.INTERNAL }),
    institution_id: v.optionalId(body?.institution_id, 'Instansi')
  };
  if (data.role === ROLES.INTERNAL && !data.institution_id) throw badRequest('Pengguna internal wajib memilih instansi.');
  if (data.institution_id && !(await service.institutionIsActive(data.institution_id))) {
    throw badRequest('Instansi tidak ditemukan atau sudah nonaktif.');
  }
  return data;
}

/** Cegah kondisi tidak ada super admin aktif sama sekali. */
async function ensureNotLastSuperAdmin(target) {
  if (target.role === ROLES.SUPER_ADMIN && target.is_active && (await service.countActiveSuperAdmins()) <= 1) {
    throw badRequest('Tidak bisa: ini satu-satunya super admin aktif.', 'LAST_SUPER_ADMIN');
  }
}

async function getOr404(id) {
  const user = await service.findById(id);
  if (!user) throw notFound('Pengguna tidak ditemukan.');
  return user;
}

export const list = asyncHandler(async (req, res) => {
  const page = v.pagination(req.query);
  const { rows, total } = await service.list({
    q: v.text(req.query.q, 'Pencarian', { max: 100 }),
    role: req.query.role ? v.oneOf(req.query.role, 'Role', USER_ROLES) : null,
    institutionId: v.optionalId(req.query.institution_id, 'Instansi'),
    active: req.query.active === undefined ? null : v.bool(req.query.active),
    ...page
  });
  res.json({ data: rows.map(toUser), meta: v.pageMeta(page, total) });
});

export const detail = asyncHandler(async (req, res) => {
  res.json({ data: toUser(await getOr404(v.id(req.params.id))) });
});

export const create = asyncHandler(async (req, res) => {
  const data = await validate(req.body);
  const tempPassword = generateTempPassword();
  const user = await service.create(data, await hashPassword(tempPassword), req.user.id);
  await audit(req, 'create', 'user', user.id, { email: user.email, role: user.role, institution_id: user.institution_id });
  // Password sementara hanya ditampilkan SEKALI di respons ini.
  res.status(201).json({ data: toUser(user), temporary_password: tempPassword });
});

export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const current = await getOr404(id);
  const data = await validate(req.body);
  if (current.role === ROLES.SUPER_ADMIN && data.role !== ROLES.SUPER_ADMIN) {
    if (id === req.user.id) throw badRequest('Anda tidak bisa menurunkan role akun sendiri.');
    await ensureNotLastSuperAdmin(current);
  }
  const user = await service.update(id, data);
  await audit(req, 'update', 'user', id, { email: user.email, role: user.role, institution_id: user.institution_id });
  res.json({ data: toUser(user) });
});

export const setStatus = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  if (typeof req.body?.is_active !== 'boolean') throw badRequest('is_active harus bernilai true atau false.');
  const target = await getOr404(id);
  if (!req.body.is_active) {
    if (id === req.user.id) throw badRequest('Anda tidak bisa menonaktifkan akun sendiri.');
    await ensureNotLastSuperAdmin(target);
  }
  await service.setActive(id, req.body.is_active);
  await audit(req, 'update_status', 'user', id, { is_active: req.body.is_active });
  res.json({ data: toUser(await service.findById(id)) });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const target = await getOr404(id);
  if (id === req.user.id) throw badRequest('Untuk akun sendiri, gunakan menu ganti password.');
  const tempPassword = generateTempPassword();
  await service.resetPassword(id, await hashPassword(tempPassword));
  await audit(req, 'reset_password', 'user', id, { email: target.email });
  res.json({ data: toUser(await service.findById(id)), temporary_password: tempPassword });
});
