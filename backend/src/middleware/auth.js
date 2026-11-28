import jwt from 'jsonwebtoken';
import { pool } from '../db.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'lax',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000
});

export function setAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: String(user.id), role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '8h', issuer: 'pembinaan-statistik' }
  );
  res.cookie('ps_session', token, cookieOptions());
}

export function clearAuthCookie(res) {
  res.clearCookie('ps_session', { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'lax', path: '/' });
}

export async function optionalAuth(req, _res, next) {
  req.user = { id: null, role: 'public' };
  const token = req.cookies?.ps_session;
  if (!token) return next();
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'pembinaan-statistik' });
  } catch {
    // An expired/invalid cookie is treated as anonymous for public routes.
    return next();
  }
  try {
    // Read role and active status from the database on every request so role changes
    // and account deactivation take effect immediately, not after token expiry.
    const [rows] = await pool.execute('SELECT id, email, role, is_active FROM users WHERE id = ? LIMIT 1', [Number(payload.sub)]);
    const user = rows[0];
    if (user && user.is_active) req.user = { id: user.id, role: user.role, email: user.email };
    return next();
  } catch (err) { return next(err); }
}

export function requireAuth(req, res, next) {
  if (!req.user || !['internal', 'admin'].includes(req.user.role)) {
    return res.status(401).json({ error: 'Silakan login untuk mengakses fitur ini.' });
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Akses hanya untuk admin.' });
  next();
}

export function canReadVisibility(user, visibility) {
  if (visibility === 'public') return true;
  if (visibility === 'internal') return ['internal', 'admin'].includes(user?.role);
  if (visibility === 'admin') return user?.role === 'admin';
  return false;
}

export { cookieOptions };
