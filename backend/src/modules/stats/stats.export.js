// Menyusun isi file Excel laporan statistik penggunaan (super admin).
import { buildXlsx } from '../../utils/xlsx.js';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const pct = (v) => (v === null || v === undefined ? '-' : `${v}%`);

export function buildStatsWorkbook(o) {
  const t = o.totals;
  const ringkasan = [
    { bold: true, cells: [`Statistik Penggunaan Kolase Data Majene — Tahun ${o.year}`] },
    [`Dibuat: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Makassar' })} WITA`],
    o.tracking_since ? [`Data kunjungan tercatat sejak ${o.tracking_since}`] : ['Data kunjungan belum tercatat'],
    [],
    { bold: true, cells: ['Indikator', 'Nilai'] },
    ['Kunjungan halaman', t.views],
    ['Pengunjung (perkiraan, per hari)', t.visitors],
    ['Dokumen dibuka/diunduh', t.downloads],
    ['Login pengguna internal', t.logins],
    ['Realisasi diinput', t.realisations_input],
    ['Dokumen diunggah', t.documents_input],
    ['Instansi aktif', `${t.institutions_active} dari ${t.institutions_total}`],
    ['Kelengkapan dokumen realisasi', pct(t.completeness_pct)],
    [],
    ['Catatan: tidak ada alamat IP atau identitas pengunjung yang disimpan. Kelengkapan = realisasi terpublikasi yang memiliki undangan, materi, dokumentasi, notula, dan laporan.']
  ];

  const bulanan = [
    { bold: true, cells: ['Bulan', 'Kunjungan', 'Pengunjung', 'Dokumen dibuka/diunduh', 'Login', 'Realisasi diinput', 'Dokumen diunggah'] },
    ...o.monthly.map((m) => [MONTHS[m.month - 1], m.views, m.visitors, m.downloads, m.logins, m.realisations, m.documents]),
    { bold: true, cells: ['Total', t.views, t.visitors, t.downloads, t.logins, t.realisations_input, t.documents_input] }
  ];

  const instansi = [
    { bold: true, cells: ['Instansi', 'Rencana', 'Rencana selesai', 'Realisasi', 'Dokumen', 'Realisasi lengkap', 'Kelengkapan', 'Jadi sasaran', 'Akun aktif', 'Akun pernah login', 'Dokumen diakses'] },
    ...o.institutions.map((i) => [i.name, i.plans, i.plans_completed, i.realisations, i.documents, i.complete_realisations, pct(i.completeness_pct), i.targeted_realisations, i.active_users, i.users_logged_in, i.document_downloads])
  ];

  const halaman = [
    { bold: true, cells: ['Halaman', 'Kunjungan'] },
    ...o.top_pages.map((p) => [p.label, p.views])
  ];

  const dokumen = [
    { bold: true, cells: ['Dokumen', 'Kategori', 'Dibuka/diunduh'] },
    ...o.top_documents.map((d) => [d.name, d.category, d.downloads])
  ];

  return buildXlsx([
    { name: 'Ringkasan', rows: ringkasan },
    { name: 'Per bulan', rows: bulanan },
    { name: 'Per instansi', rows: instansi },
    { name: 'Halaman terpopuler', rows: halaman },
    { name: 'Dokumen terpopuler', rows: dokumen }
  ]);
}
