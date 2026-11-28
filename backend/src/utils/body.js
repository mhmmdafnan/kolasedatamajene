import { badRequest } from './httpError.js';

/**
 * Field berbentuk array/objek bisa dikirim sebagai JSON biasa
 * atau sebagai string JSON di form multipart (saat ikut upload file).
 */
export function jsonField(value, label) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    throw badRequest(`${label} harus berupa JSON yang valid.`);
  }
}
