import { badRequest } from './httpError.js';

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

export function text(value, label, { required = false, max = 255 } = {}) {
  if (isEmpty(value)) {
    if (required) throw badRequest(`${label} wajib diisi.`);
    return null;
  }
  const s = String(value).trim();
  if (s.length > max) throw badRequest(`${label} maksimal ${max} karakter.`);
  return s;
}

export function integer(value, label, { required = false, min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (isEmpty(value)) {
    if (required) throw badRequest(`${label} wajib diisi.`);
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw badRequest(`${label} tidak valid.`);
  return n;
}

export const id = (value, label = 'ID') => integer(value, label, { required: true, min: 1 });
export const optionalId = (value, label) => integer(value, label, { min: 1 });

export function date(value, label, { required = false } = {}) {
  if (isEmpty(value)) {
    if (required) throw badRequest(`${label} wajib diisi.`);
    return null;
  }
  const s = String(value).trim();
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) {
    throw badRequest(`${label} harus berformat YYYY-MM-DD.`);
  }
  return s;
}

export function oneOf(value, label, options, { fallback } = {}) {
  if (isEmpty(value)) {
    if (fallback !== undefined) return fallback;
    throw badRequest(`${label} wajib diisi.`);
  }
  if (!options.includes(value)) throw badRequest(`${label} harus salah satu dari: ${options.join(', ')}.`);
  return value;
}

export function bool(value, fallback = false) {
  if (isEmpty(value)) return fallback;
  return value === true || value === 1 || value === '1' || value === 'true';
}

export function email(value, { required = true } = {}) {
  const s = text(value, 'Email', { required, max: 190 });
  if (s === null) return null;
  const lower = s.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lower)) throw badRequest('Format email tidak valid.');
  return lower;
}

export function url(value, label) {
  const s = text(value, label, { max: 1000 });
  if (s === null) return null;
  let parsed;
  try { parsed = new URL(s); } catch { throw badRequest(`${label} bukan URL yang valid.`); }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw badRequest(`${label} harus diawali http:// atau https://.`);
  return s;
}

/** Membaca ?page=&limit= dari query string. */
export function pagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

export const pageMeta = ({ page, limit }, total) => ({ page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)) });
