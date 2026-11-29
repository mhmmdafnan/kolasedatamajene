import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { badRequest, notFound } from '../utils/httpError.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const STORAGE_DIR = path.resolve(here, '../../storage/private');
fs.mkdirSync(STORAGE_DIR, { recursive: true });

const OOXML = {
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', marker: 'word/' },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', marker: 'ppt/' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', marker: 'xl/' }
};

export const ALLOWED_FORMATS_TEXT = 'PDF, JPG, PNG, WEBP, DOCX, PPTX, XLSX';

/**
 * Menentukan jenis file dari ISI file (magic bytes), bukan dari nama/MIME kiriman browser
 * yang bisa dipalsukan. Mengembalikan { ext, mime } atau null jika tidak diizinkan.
 */
export function detectFileType(buffer, originalName = '') {
  const b = buffer;
  if (!Buffer.isBuffer(b) || b.length < 4) return null;
  const ascii = (start, end) => b.subarray(start, end).toString('latin1');

  if (ascii(0, 5) === '%PDF-') return { ext: 'pdf', mime: 'application/pdf' };
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };

  // DOCX/PPTX/XLSX adalah file ZIP; dibedakan dari ekstensi + isi folder di dalam ZIP.
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) {
    const ext = path.extname(originalName).toLowerCase().slice(1);
    const office = OOXML[ext];
    if (office && b.includes(Buffer.from('[Content_Types].xml')) && b.includes(Buffer.from(office.marker))) {
      return { ext, mime: office.mime };
    }
  }
  return null;
}

// Ekstensi yang bisa dieksekusi/berisi skrip. Ditolak walau tersembunyi di tengah nama
// (contoh "laporan.php.pdf" atau "undangan.pdf.exe"), untuk mencegah salah eksekusi
// jika file suatu saat dipindah ke server/folder lain.
const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'msi', 'bat', 'cmd', 'com', 'scr', 'pif', 'cpl', 'dll', 'sys', 'lnk', 'hta', 'reg',
  'js', 'mjs', 'jse', 'vbs', 'vbe', 'wsf', 'wsh', 'ps1', 'psm1', 'sh', 'bash', 'py', 'pl', 'rb',
  'php', 'php3', 'php4', 'php5', 'phtml', 'phar', 'asp', 'aspx', 'jsp', 'cgi',
  'html', 'htm', 'xhtml', 'shtml', 'svg', 'xml', 'swf', 'jar', 'apk', 'app', 'iso', 'img',
  'docm', 'dotm', 'xlsm', 'xltm', 'xlam', 'pptm', 'potm', 'ppsm'
]);

/** Pola konten aktif. Aturan yang sama dipakai di frontend (utils/fileValidation.js). */
const ACTIVE_CONTENT = {
  // /JS hanya jika diikuti pemisah, supaya nama font seperti "/JSABCD+Arial" tidak ikut tertolak.
  pdf: /\/(?:JavaScript|JS(?=[\s(<[/])|Launch|EmbeddedFile|RichMedia|XFA)/,
  office: /vbaProject\.bin|vbaData\.xml|activeX|oleObject/,
  // Gambar "polyglot": gambar valid yang disisipi skrip/HTML.
  image: /<\?php|<script|<html|<iframe|<svg/i
};

export function checkFileName(name) {
  const raw = String(name || '');
  if (!raw.trim() || raw.length > 200) return 'Nama file tidak valid atau terlalu panjang (maksimal 200 karakter).';
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f<>:"/\\|?*]/.test(raw) || raw.startsWith('.')) return 'Nama file mengandung karakter yang tidak diizinkan.';
  const parts = raw.toLowerCase().split('.');
  if (parts.slice(1).some((p) => DANGEROUS_EXTENSIONS.has(p.trim()))) {
    return 'Nama file mengandung ekstensi berbahaya. File ditolak.';
  }
  return null;
}

/** Mengembalikan pesan error jika file berisi konten aktif, atau null jika aman. */
export function findActiveContent(buffer, type) {
  const text = buffer.toString('latin1');
  if (type.ext === 'pdf' && ACTIVE_CONTENT.pdf.test(text)) {
    return 'PDF berisi JavaScript, aksi otomatis, atau file tersisip sehingga ditolak. Simpan ulang sebagai PDF biasa lalu unggah lagi.';
  }
  if (OOXML[type.ext] && ACTIVE_CONTENT.office.test(text)) {
    return 'Dokumen Office berisi makro atau objek tersisip sehingga ditolak. Simpan ulang tanpa makro lalu unggah lagi.';
  }
  if (type.mime.startsWith('image/') && ACTIVE_CONTENT.image.test(text)) {
    return 'Gambar berisi kode tersembunyi sehingga ditolak.';
  }
  return null;
}

function cleanOriginalName(name) {
  // eslint-disable-next-line no-control-regex
  const base = path.basename(String(name || 'file')).replace(/[\u0000-\u001f\u007f"\\]/g, '_').trim();
  return (base || 'file').slice(0, 255);
}

/** Validasi dan simpan file hasil upload. Mengembalikan metadata untuk disimpan di database. */
export async function saveUpload(file, { required = true } = {}) {
  if (!file) {
    if (required) throw badRequest(`File wajib diunggah. Format yang diizinkan: ${ALLOWED_FORMATS_TEXT}.`, 'FILE_REQUIRED');
    return null;
  }
  if (!file.size) throw badRequest('File kosong (0 byte).', 'FILE_EMPTY');
  const nameError = checkFileName(file.originalname);
  if (nameError) throw badRequest(nameError, 'FILE_NAME');

  const type = detectFileType(file.buffer, file.originalname);
  if (!type) throw badRequest(`Format file tidak didukung. Gunakan ${ALLOWED_FORMATS_TEXT}.`, 'FILE_TYPE');

  const activeContent = findActiveContent(file.buffer, type);
  if (activeContent) throw badRequest(activeContent, 'FILE_ACTIVE_CONTENT');

  const storedName = `${crypto.randomUUID()}.${type.ext}`;
  await fs.promises.writeFile(path.join(STORAGE_DIR, storedName), file.buffer, { flag: 'wx' });
  return {
    originalName: cleanOriginalName(file.originalname),
    storedName,
    mime: type.mime,
    size: file.size,
    sha256: crypto.createHash('sha256').update(file.buffer).digest('hex')
  };
}

/** Path di disk selalu dibentuk dari folder storage + nama file, tidak pernah dari input pengguna. */
export function resolveStored(storedName) {
  return path.join(STORAGE_DIR, path.basename(String(storedName)));
}

export async function removeStored(storedName) {
  if (!storedName) return;
  try {
    await fs.promises.unlink(resolveStored(storedName));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Gagal menghapus file:', err.message);
  }
}

export async function removeManyStored(names) {
  await Promise.all((names || []).map(removeStored));
}

/**
 * Kirim file ke browser. ?inline=1 hanya untuk PDF dan gambar (untuk pratinjau),
 * selain itu selalu sebagai unduhan.
 */
export function sendStoredFile(res, { storedName, originalName, mime }, { inline = false } = {}) {
  const filePath = resolveStored(storedName);
  if (!fs.existsSync(filePath)) throw notFound('File tidak tersedia di server.');
  const canInline = inline && (mime === 'application/pdf' || mime.startsWith('image/'));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'private, no-store');
  // Jika file dibuka langsung di browser, jalankan dalam sandbox (tanpa skrip).
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; object-src 'self'");
  res.setHeader('Content-Disposition', `${canInline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(originalName)}`);
  res.sendFile(filePath);
}
