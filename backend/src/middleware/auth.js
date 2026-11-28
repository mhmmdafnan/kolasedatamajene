import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { HttpError, forbidden, unauthorized } from '../utils/httpError.js';
import { isLoggedIn, isSuperAdmin, ROLES } from '../utils/permissions.js';

const COOKIE_NAME = 'ps_session';
const ISSUER = 'pembinaan-statistik';
const MAX_AGE_MS = 8 * 60 * 60 * 1000;

const baseCookie = () => ({ httpOnly: true, secure: env.cookieSecure, sameSite: 'lax', path: '/' });

export const SESSION_USER_SELECT = `SELECT u.id, u.name, u.email, u.role, u.institution_id, i.name AS institution_name,
  u.is_active, u.must_change_password, UNIX_TIMESTAMP(u.password_changed_at) AS pwd_ts
  FROM users u LEFT JOIN institutions i ON i.id = u.institution_id`;

/**
 * Token menyimpan ID user dan "versi password" (waktu terakhir password diganti).
 * Kalau password diganti/di-reset, semua sesi lama otomatis tidak berlaku.
 */
export function setAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: String(user.id), pv: Number(user.pwd_ts || 0) },
    env.jwtSecret,
    { expiresIn: '8h', issuer: ISSUER }
  );
  res.cookie(COOKIE_NAME, token, { ...baseCookie(), maxAge: MAX_AGE_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, baseCookie());
}

/** Mengisi req.user. Tanpa cookie valid -> role 'public'. */
export async function optionalAuth(req, _res, next) {
  req.user = { id: null, role: ROLES.PUBLIC };
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next();

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { issuer: ISSUER });
  } catch {
    return next();
  }

  try {
    // Role, instansi, dan status aktif selalu dibaca ulang dari database,
    // supaya perubahan role/penonaktifan akun langsung berlaku.
    const [rows] = await pool.query(`${SESSION_USER_SELECT} WHERE u.id = ? LIMIT 1`, [Number(payload.sub)]);
    const u = rows[0];
    if (u && u.is_active && Number(u.pwd_ts || 0) === Number(payload.pv || 0)) {
      req.user = {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        institution_id: u.institution_id,
        institution_name: u.institution_name,
        must_change_password: Boolean(u.must_change_password)
      };
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

/** Wajib login, tapi tetap boleh walau belum ganti password (untuk /me, ganti password, logout). */
export function requireLoginAllowPending(req, _res, next) {
  if (!isLoggedIn(req.user)) return next(unauthorized());
  return next();
}

/** Wajib login dan sudah mengganti password sementara. */
export function requireLogin(req, res, next) {
  requireLoginAllowPending(req, res, (err) => {
    if (err) return next(err);
    if (req.user.must_change_password) {
      return next(new HttpError(403, 'Anda wajib mengganti password terlebih dahulu.', 'PASSWORD_CHANGE_REQUIRED'));
    }
    return next();
  });
}

export function requireSuperAdmin(req, res, next) {
  requireLogin(req, res, (err) => {
    if (err) return next(err);
    if (!isSuperAdmin(req.user)) return next(forbidden('Akses hanya untuk super admin.'));
    return next();
  });
}
