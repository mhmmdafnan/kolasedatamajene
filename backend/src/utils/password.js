import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { badRequest } from './httpError.js';

const COST = 12;
// Hash palsu dipakai saat email tidak ditemukan, supaya waktu respons login
// sama dan orang luar tidak bisa menebak email mana yang terdaftar.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-untuk-penyamaan-waktu', COST);

export const hashPassword = (plain) => bcrypt.hash(plain, COST);

export async function verifyPassword(plain, hash) {
  const ok = await bcrypt.compare(String(plain || ''), hash || DUMMY_HASH);
  return Boolean(hash) && ok;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
/** Password sementara 14 karakter tanpa huruf yang mirip (0/O, 1/l/I). */
export function generateTempPassword(length = 14) {
  let out = '';
  for (let i = 0; i < length; i += 1) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

export function validateNewPassword(password, { current, email } = {}) {
  const pw = String(password || '');
  if (pw.length < 12) throw badRequest('Password baru minimal 12 karakter.', 'WEAK_PASSWORD');
  // bcrypt hanya memakai 72 byte pertama.
  if (Buffer.byteLength(pw, 'utf8') > 72) throw badRequest('Password baru terlalu panjang (maksimal 72 karakter).', 'WEAK_PASSWORD');
  if (current && pw === current) throw badRequest('Password baru harus berbeda dari password lama.', 'WEAK_PASSWORD');
  if (email && pw.toLowerCase().includes(String(email).split('@')[0].toLowerCase())) {
    throw badRequest('Password tidak boleh mengandung nama email Anda.', 'WEAK_PASSWORD');
  }
  return pw;
}
