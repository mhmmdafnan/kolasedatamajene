// Mengisi database dengan DATA DUMMY untuk uji coba: npm run seed:dummy
// JANGAN dijalankan di server produksi.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { hashPassword } from '../utils/password.js';
import { STORAGE_DIR } from '../services/storage.js';

export const DUMMY_PASSWORD = 'UjiCoba#2026!';
const MARKER_EMAIL = 'bps.uji@contoh.test';

// ---------------------------------------------------------------------------
// Pembuat file contoh (PDF & PNG yang valid, supaya bisa dibuka/diunduh)
// ---------------------------------------------------------------------------
export function makePdf(title, lines = []) {
  const esc = (s) => String(s).replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, '?');
  const textOps = [`BT /F1 16 Tf 56 780 Td (${esc(title)}) Tj ET`];
  lines.forEach((line, i) => textOps.push(`BT /F1 11 Tf 56 ${748 - i * 18} Td (${esc(line)}) Tj ET`));
  const stream = textOps.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  let out = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Gambar PNG polos berwarna dengan garis-garis, sebagai "foto dokumentasi" dummy. */
export function makePng(width, height, [r, g, b]) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 3 + 1);
    raw[row] = 0;
    const shade = Math.floor(y / 20) % 2 ? 0.85 : 1;
    for (let x = 0; x < width; x += 1) {
      raw[row + 1 + x * 3] = r * shade; raw[row + 2 + x * 3] = g * shade; raw[row + 3 + x * 3] = b * shade;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ]);
}

async function storeFile(buffer, ext, originalName) {
  const storedName = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(STORAGE_DIR, storedName), buffer, { flag: 'wx' });
  return {
    originalName,
    storedName,
    mime: ext === 'pdf' ? 'application/pdf' : 'image/png',
    size: buffer.length,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex')
  };
}

// ---------------------------------------------------------------------------
// Data dummy
// ---------------------------------------------------------------------------
const INSTITUTIONS = [
  ['Dinas Komunikasi, Informatika, Statistik dan Persandian Kab. Majene', 'Diskominfo', 'opd'],
  ['Badan Perencanaan Pembangunan Daerah Kab. Majene', 'Bappeda', 'opd'],
  ['Dinas Kesehatan Kab. Majene', 'Dinkes', 'opd'],
  ['Dinas Pendidikan dan Kebudayaan Kab. Majene', 'Disdikbud', 'opd'],
  ['Dinas Pertanian Kab. Majene', 'Distan', 'opd'],
  ['Dinas Kependudukan dan Pencatatan Sipil Kab. Majene', 'Disdukcapil', 'opd'],
  ['Dinas Sosial Kab. Majene', 'Dinsos', 'opd']
];

// [nama, email, role, singkatan instansi, aktif, wajib ganti password]
const USERS = [
  ['Andi Pratama (BPS)', MARKER_EMAIL, 'internal', 'BPS Majene', true, false],
  ['Sitti Rahmawati (Kominfo)', 'kominfo.uji@contoh.test', 'internal', 'Diskominfo', true, false],
  ['Muh. Ilham (Dinkes)', 'dinkes.uji@contoh.test', 'internal', 'Dinkes', true, false],
  ['Nurul Hidayah (Bappeda)', 'bappeda.uji@contoh.test', 'internal', 'Bappeda', true, true],
  ['Akun Nonaktif (Distan)', 'nonaktif.uji@contoh.test', 'internal', 'Distan', false, false],
  ['Admin Cadangan', 'superadmin.uji@contoh.test', 'super_admin', 'BPS Majene', true, false]
];

const LEGAL_BASES = [
  ['Undang-Undang tentang Statistik', 'UU Nomor 16', 1997, 'Landasan utama penyelenggaraan statistik di Indonesia, termasuk statistik sektoral oleh instansi pemerintah.', 'public', true],
  ['Peraturan Pemerintah tentang Penyelenggaraan Statistik', 'PP Nomor 51', 1999, 'Aturan pelaksana UU Statistik, termasuk peran BPS dalam sosialisasi statistik sektoral.', 'public', true],
  ['Peraturan Presiden tentang Satu Data Indonesia', 'Perpres Nomor 39', 2019, 'Tata kelola data pemerintah: standar data, metadata, interoperabilitas, dan kode referensi.', 'public', true],
  ['Peraturan Presiden tentang Sistem Pemerintahan Berbasis Elektronik', 'Perpres Nomor 95', 2018, 'Contoh data dummy: dasar hukum terkait yang ditandai internal.', 'internal', true],
  ['Contoh peraturan yang sudah tidak berlaku', 'DUMMY Nomor 1', 2010, 'Data dummy untuk menguji status nonaktif.', 'public', false]
];

const GENERAL_BODY = `Sosialisasi statistik sektoral adalah upaya BPS bersama perangkat daerah untuk meningkatkan kualitas data yang dihasilkan instansi pemerintah.

Portal ini memuat:
- Rencana sosialisasi setiap tahun beserta instansi sasarannya.
- Realisasi kegiatan sosialisasi, lengkap dengan undangan, materi, dokumentasi, notula, dan laporan.
- Informasi tim sosialisasi dan dasar hukum yang berlaku.

(Teks ini adalah data dummy untuk uji coba. Super admin dapat mengubahnya lewat menu Penjelasan Umum.)`;

async function main() {
  if (env.nodeEnv === 'production') throw new Error('Seed dummy tidak boleh dijalankan saat NODE_ENV=production.');

  const [[exists]] = await pool.query('SELECT COUNT(*) AS n FROM users WHERE email = ?', [MARKER_EMAIL]);
  if (Number(exists.n) > 0) {
    throw new Error('Data dummy sudah pernah dimasukkan. Untuk mengulang, jalankan reset-dev.sql lalu schema.sql, buat super admin lagi, baru seed ulang.');
  }

  const [[admin]] = await pool.query("SELECT id FROM users WHERE role = 'super_admin' ORDER BY id LIMIT 1");
  const adminId = admin?.id ?? null;

  // 1. Instansi
  await pool.query('INSERT IGNORE INTO institutions (name, short_name, type) VALUES ?', [INSTITUTIONS]);
  await pool.query("UPDATE institutions SET short_name = 'BPS Majene' WHERE type = 'bps' AND short_name IS NULL");
  const [instRows] = await pool.query('SELECT id, short_name FROM institutions');
  const inst = Object.fromEntries(instRows.map((r) => [r.short_name, r.id]));
  console.log(`✓ ${INSTITUTIONS.length} instansi OPD`);

  // 2. Pengguna
  const hash = await hashPassword(DUMMY_PASSWORD);
  const userIds = {};
  for (const [name, email, role, instShort, active, mustChange] of USERS) {
    const [res] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, institution_id, is_active, must_change_password, password_changed_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, hash, role, inst[instShort], active, mustChange, mustChange ? null : new Date(), adminId]
    );
    userIds[instShort] ??= res.insertId;
  }
  console.log(`✓ ${USERS.length} pengguna (password semua: ${DUMMY_PASSWORD})`);

  const owner = (short) => [inst[short], userIds[short] ?? adminId];

  // 3. Penjelasan umum
  await pool.query('UPDATE general_content SET title = ?, body = ?, updated_by = ? WHERE id = 1', ['Sosialisasi Statistik Sektoral Kabupaten Majene', GENERAL_BODY, adminId]);

  // 4. Dasar hukum
  for (const [title, number, year, desc, visibility, active] of LEGAL_BASES) {
    const file = await storeFile(makePdf(title, [`${number} Tahun ${year}`, 'DOKUMEN DUMMY UNTUK UJI COBA']), 'pdf', `${number.replace(/\s+/g, '_')}_${year}.pdf`);
    await pool.query(
      `INSERT INTO legal_bases (title, regulation_number, regulation_year, description, visibility, is_active,
         file_original_name, file_stored_name, file_mime, file_size, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, number, year, desc, visibility, active, file.originalName, file.storedName, file.mime, file.size, adminId, adminId]
    );
  }
  console.log(`✓ ${LEGAL_BASES.length} dasar hukum (dengan file PDF)`);

  // 5. SK Tim + anggota
  const skList = [
    ['B-001/76050/KP.300/2025', 'Tim Sosialisasi Statistik Sektoral Kabupaten Majene Tahun 2025', '2025-01-06', '2025-01-01', '2025-12-31'],
    ['B-012/76050/KP.300/2026', 'Tim Sosialisasi Statistik Sektoral Kabupaten Majene Tahun 2026', '2026-01-05', '2026-01-01', '2026-12-31']
  ];
  const members = [
    ['Dr. Ahmad Yani, S.ST., M.Si.', '197501011999031001', 'Pengarah', 'BPS Majene'],
    ['Hasanuddin, S.Si.', '198203152005021002', 'Ketua', 'BPS Majene'],
    ['Rina Kartika, S.Tr.Stat.', '199305122016022001', 'Sekretaris', 'BPS Majene'],
    ['Sitti Rahmawati, S.Kom.', '198811202011012003', 'Anggota', 'Diskominfo'],
    ['Muh. Ilham, S.KM.', '199002142014031004', 'Anggota', 'Dinkes'],
    ['Nurul Hidayah, S.E.', '198707082010012005', 'Anggota', 'Bappeda']
  ];
  for (const [num, title, skDate, from, until] of skList) {
    const file = await storeFile(makePdf(`SK ${num}`, [title, 'DOKUMEN DUMMY UNTUK UJI COBA']), 'pdf', `SK_${num.replace(/\W+/g, '_')}.pdf`);
    const [res] = await pool.query(
      `INSERT INTO team_sk (document_number, title, sk_date, valid_from, valid_until, file_original_name, file_stored_name, file_mime, file_size, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [num, title, skDate, from, until, file.originalName, file.storedName, file.mime, file.size, adminId, adminId]
    );
    await pool.query(
      'INSERT INTO team_members (team_sk_id, name, nip, position, institution_id, sequence_no) VALUES ?',
      [members.map(([n, nip, pos, short], i) => [res.insertId, n, nip, pos, inst[short], i + 1])]
    );
  }
  console.log(`✓ ${skList.length} SK tim dengan ${members.length} anggota`);

  // 6. Rencana
  // [tahun, judul, sasaran, tanggal, status, visibilitas, pemilik]
  const plans = [
    [2025, 'Sosialisasi metadata statistik sektoral', 'Diskominfo', '2025-03-12', 'completed', 'public', 'BPS Majene'],
    [2025, 'Pendampingan rekomendasi kegiatan statistik', 'Dinkes', '2025-05-20', 'completed', 'public', 'BPS Majene'],
    [2025, 'Evaluasi penyelenggaraan statistik sektoral (EPSS)', 'Bappeda', '2025-09-08', 'completed', 'public', 'BPS Majene'],
    [2025, 'Pelatihan pengolahan data pendidikan', 'Disdikbud', '2025-10-15', 'cancelled', 'public', 'BPS Majene'],
    [2026, 'Sosialisasi Satu Data Indonesia tingkat kabupaten', 'Diskominfo', '2026-02-10', 'completed', 'public', 'Diskominfo'],
    [2026, 'Sosialisasi standar data kesehatan', 'Dinkes', '2026-03-18', 'completed', 'public', 'Dinkes'],
    [2026, 'Sosialisasi penyusunan daftar data prioritas', 'Bappeda', '2026-05-06', 'completed', 'public', 'BPS Majene'],
    [2026, 'Bimtek metadata kegiatan statistik pertanian', 'Distan', '2026-07-22', 'completed', 'public', 'BPS Majene'],
    [2026, 'Pendampingan data kependudukan untuk perencanaan', 'Disdukcapil', '2026-09-15', 'planned', 'public', 'BPS Majene'],
    [2026, 'Sosialisasi statistik sektoral bidang sosial', 'Dinsos', '2026-12-08', 'planned', 'public', 'BPS Majene'],
    [2026, 'Rapat koordinasi internal forum satu data', 'Diskominfo', '2026-12-17', 'planned', 'internal', 'Diskominfo'],
    [2027, 'Rancangan awal sosialisasi tahun 2027', 'Bappeda', null, 'draft', 'public', 'BPS Majene']
  ];
  const planIds = [];
  for (const [year, title, target, date, status, visibility, ownerShort] of plans) {
    const [ownerInst, createdBy] = owner(ownerShort);
    const [res] = await pool.query(
      `INSERT INTO plans (year, title, target_institution_id, objective, topic, planned_date, responsible_person, status, visibility, owner_institution_id, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [year, title, inst[target], `Meningkatkan kualitas data ${target} sesuai prinsip Satu Data Indonesia.`,
        'Standar data, metadata, kode referensi, dan interoperabilitas.', date, 'Hasanuddin, S.Si.', status, visibility, ownerInst, createdBy, createdBy]
    );
    planIds.push(res.insertId);
  }
  console.log(`✓ ${plans.length} rencana (2025–2027, berbagai status)`);

  // 7. Realisasi + dokumen
  // [index rencana | null, judul, sasaran, tanggal, lokasi, status, visibilitas, pemilik]
  const realisations = [
    [0, 'Sosialisasi metadata statistik sektoral Diskominfo', 'Diskominfo', '2025-03-12', 'Aula Diskominfo Majene', 'published', 'public', 'BPS Majene'],
    [1, 'Pendampingan rekomendasi statistik Dinkes', 'Dinkes', '2025-05-21', 'Ruang rapat Dinkes', 'published', 'public', 'BPS Majene'],
    [2, 'EPSS Bappeda Kabupaten Majene', 'Bappeda', '2025-09-09', 'Kantor Bappeda', 'published', 'public', 'BPS Majene'],
    [4, 'Sosialisasi Satu Data Indonesia', 'Diskominfo', '2026-02-10', 'Ruang Pola Kantor Bupati', 'published', 'public', 'Diskominfo'],
    [5, 'Sosialisasi standar data kesehatan', 'Dinkes', '2026-03-19', 'Aula Dinkes', 'published', 'public', 'Dinkes'],
    [6, 'Penyusunan daftar data prioritas 2026', 'Bappeda', '2026-05-07', 'Kantor BPS Majene', 'published', 'public', 'BPS Majene'],
    [7, 'Bimtek metadata statistik pertanian', 'Distan', '2026-07-23', 'Balai Penyuluhan Pertanian', 'published', 'internal', 'BPS Majene'],
    [null, 'Konsultasi data stunting (insidental)', 'Dinkes', '2026-08-14', 'Kantor BPS Majene', 'published', 'public', 'BPS Majene'],
    [null, 'Kunjungan koordinasi data pendidikan (insidental)', 'Disdikbud', '2026-10-02', 'Kantor Disdikbud', 'published', 'public', 'BPS Majene'],
    [null, 'Draf laporan sosialisasi November', 'Dinsos', '2026-11-20', 'Kantor Dinsos', 'draft', 'public', 'BPS Majene']
  ];
  const docTypes = [
    ['invitation', 'Undangan', 'public'],
    ['material', 'Materi', 'public'],
    ['documentation', 'Dokumentasi', 'public'],
    ['minutes', 'Notula', 'public'],
    ['report', 'Laporan', 'internal']
  ];
  const colors = [[40, 120, 181], [22, 131, 107], [18, 56, 90], [201, 138, 36]];
  let docCount = 0;
  for (const [idx, [planIdx, title, target, date, location, status, visibility, ownerShort]] of realisations.entries()) {
    const [ownerInst, createdBy] = owner(ownerShort);
    const [res] = await pool.query(
      `INSERT INTO realisations (plan_id, title, target_institution_id, actual_date, location, description, results, is_incidental, status, visibility, owner_institution_id, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [planIdx === null ? null : planIds[planIdx], title, inst[target], date, location,
        `Kegiatan dihadiri perwakilan ${target} dan tim sosialisasi BPS Kabupaten Majene.\nPembahasan meliputi standar data dan metadata.`,
        'Disepakati tindak lanjut pengisian metadata dan jadwal pendampingan berikutnya.',
        planIdx === null, status, visibility, ownerInst, createdBy, createdBy]
    );
    const realisationId = res.insertId;
    // Realisasi terakhir (draf) sengaja tanpa dokumen.
    const types = status === 'draft' ? [] : docTypes.slice(0, 3 + (idx % 3));
    for (const [type, label, docVisibility] of types) {
      const isPhoto = type === 'documentation';
      const file = isPhoto
        ? await storeFile(makePng(480, 320, colors[idx % colors.length]), 'png', `Foto_${label}_${date}.png`)
        : await storeFile(makePdf(`${label}: ${title}`, [`Tanggal: ${date}`, `Lokasi: ${location}`, 'DOKUMEN DUMMY UNTUK UJI COBA']), 'pdf', `${label}_${date}.pdf`);
      await pool.query(
        `INSERT INTO realisation_documents (realisation_id, document_type, original_name, stored_name, mime_type, file_size, sha256, visibility, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [realisationId, type, file.originalName, file.storedName, file.mime, file.size, file.sha256, docVisibility, createdBy]
      );
      docCount += 1;
    }
  }
  console.log(`✓ ${realisations.length} realisasi dengan ${docCount} dokumen`);

  console.log(`\nSelesai. Akun uji coba (password: ${DUMMY_PASSWORD}):`);
  for (const [name, email, role, , active, mustChange] of USERS) {
    console.log(`  - ${email.padEnd(28)} ${role.padEnd(12)} ${name}${active ? '' : ' [NONAKTIF]'}${mustChange ? ' [wajib ganti password]' : ''}`);
  }
}

main()
  .catch((err) => {
    console.error(`\nGagal mengisi data dummy: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
