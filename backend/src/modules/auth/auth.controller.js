import { asyncHandler } from '../../utils/asyncHandler.js';
import { HttpError, badRequest } from '../../utils/httpError.js';
import { hashPassword, validateNewPassword, verifyPassword } from '../../utils/password.js';
import { clearAuthCookie, setAuthCookie } from '../../middleware/auth.js';
import { audit } from '../../services/audit.js';
import * as service from './auth.service.js';

export const toSessionUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  institution_id: u.institution_id,
  institution_name: u.institution_name || null,
  must_change_password: Boolean(u.must_change_password)
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password || email.length > 190) throw badRequest('Email dan password wajib diisi.');

  const user = await service.findUserForLogin(email);
  const passwordOk = await verifyPassword(password, user?.password_hash);
  if (!user || !passwordOk || !user.is_active) {
    throw new HttpError(401, 'Email atau password tidak sesuai.', 'INVALID_CREDENTIALS');
  }

  setAuthCookie(res, user);
  await service.touchLastLogin(user.id);
  await audit(req, 'login', 'user', user.id, null, { userId: user.id });
  res.json({ data: toSessionUser(user) });
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ data: { ok: true } });
};

export const me = asyncHandler(async (req, res) => {
  const user = await service.findSessionUser(req.user.id);
  res.json({ data: toSessionUser(user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const current = String(req.body?.current_password || '');
  const next = String(req.body?.new_password || '');

  const hash = await service.getPasswordHash(req.user.id);
  if (!(await verifyPassword(current, hash))) throw badRequest('Password saat ini salah.', 'WRONG_PASSWORD');
  validateNewPassword(next, { current, email: req.user.email });

  await service.updateOwnPassword(req.user.id, await hashPassword(next));
  const fresh = await service.findSessionUser(req.user.id);
  // Versi password berubah -> sesi lain otomatis keluar, sesi ini diperbarui.
  setAuthCookie(res, fresh);
  await audit(req, 'change_password', 'user', req.user.id);
  res.json({ data: toSessionUser(fresh) });
});
