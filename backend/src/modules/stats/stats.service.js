// Statistik penggunaan. Yang disimpan hanya ANGKA REKAP per hari:
// tidak ada IP, nama, atau identitas pengunjung di tabel statistik.
import { pool } from '../../config/db.js';

const num = (v) => Number(v || 0);
const COMPLETE_TYPES = ['invitation', 'material', 'documentation', 'minutes', 'report'];

/** Halaman yang boleh dicatat (sama dengan id menu di frontend). */
export const TRACKED_PAGES = [
  'dashboard', 'general', 'plans', 'realisations', 'legal-bases',
  'team', 'stats', 'users', 'institutions', 'activity-logs'
];

export const PAGE_LABELS = {
  dashboard: 'Dashboard',
  general: 'Penjelasan Umum',
  plans: 'Rencana Sosialisasi',
  realisations: 'Realisasi Sosialisasi',
  'legal-bases': 'Dasar Hukum',
  team: 'Informasi Tim & SK',
  stats: 'Statistik Penggunaan',
  users: 'Pengguna',
  institutions: 'Instansi',
  'activity-logs': 'Log Aktivitas'
};

export const DOC_TYPE_LABELS = {
  invitation: 'Undangan', material: 'Materi', documentation: 'Dokumentasi',
  minutes: 'Notula', report: 'Laporan', other: 'Lainnya'
};

// ---------------------------------------------------------------------------
// Pencatatan
// ---------------------------------------------------------------------------
export async function recordVisit(page, newVisitor) {
  const visitors = newVisitor ? 1 : 0;
  await pool.query(
    `INSERT INTO stat_page_views (view_date, page, views, visitors) VALUES (CURDATE(), ?, 1, ?)
     ON DUPLICATE KEY UPDATE views = views + 1, visitors = visitors + ?`,
    [page, visitors, visitors]
  );
}

/** Dipanggil saat file dibuka/diunduh. Gagal mencatat tidak boleh menggagalkan unduhan. */
export function recordDownload(entityType, entityId) {
  pool.query(
    `INSERT INTO stat_downloads (download_date, entity_type, entity_id, downloads) VALUES (CURDATE(), ?, ?, 1)
     ON DUPLICATE KEY UPDATE downloads = downloads + 1`,
    [entityType, entityId]
  ).catch((err) => console.error('Gagal mencatat statistik unduhan:', err.message));
}

// ---------------------------------------------------------------------------
// Publik: angka ringkas untuk dashboard depan
// ---------------------------------------------------------------------------
export async function getPublicSummary() {
  const [[all]] = await pool.query('SELECT SUM(views) AS views, MIN(view_date) AS since FROM stat_page_views');
  const [[month]] = await pool.query(
    `SELECT SUM(views) AS views, SUM(visitors) AS visitors FROM stat_page_views
     WHERE view_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`
  );
  const [[dl]] = await pool.query('SELECT SUM(downloads) AS downloads FROM stat_downloads');
  return {
    total_views: num(all.views),
    tracking_since: all.since || null,
    month_views: num(month.views),
    month_visitors: num(month.visitors),
    total_downloads: num(dl.downloads)
  };
}

// ---------------------------------------------------------------------------
// Per instansi (dipakai halaman internal & tabel super admin)
// ---------------------------------------------------------------------------
const completenessSql = `
  SELECT t.owner_institution_id AS iid, COUNT(*) AS total, SUM(t.types >= ${COMPLETE_TYPES.length}) AS complete, SUM(t.docs) AS docs
  FROM (
    SELECT r.id, r.owner_institution_id,
      COUNT(DISTINCT CASE WHEN d.document_type IN (${COMPLETE_TYPES.map(() => '?').join(',')}) THEN d.document_type END) AS types,
      COUNT(d.id) AS docs
    FROM realisations r LEFT JOIN realisation_documents d ON d.realisation_id = r.id
    WHERE r.status = 'published' AND YEAR(r.actual_date) = ? __FILTER__
    GROUP BY r.id, r.owner_institution_id
  ) t GROUP BY t.owner_institution_id`;

async function institutionRows(year, institutionId = null) {
  const filter = institutionId ? 'AND r.owner_institution_id = ?' : '';
  const extra = institutionId ? [institutionId] : [];
  const by = (col) => (institutionId ? `AND ${col} = ?` : '');

  const [institutions] = await pool.query(
    `SELECT id, name, short_name, type FROM institutions WHERE ${institutionId ? 'id = ?' : 'is_active = TRUE'} ORDER BY type = 'bps' DESC, name`,
    extra
  );
  const [plans] = await pool.query(
    `SELECT owner_institution_id AS iid, COUNT(*) AS total, SUM(status = 'completed') AS completed, SUM(status = 'planned') AS planned
     FROM plans WHERE year = ? ${by('owner_institution_id')} GROUP BY owner_institution_id`,
    [year, ...extra]
  );
  const [complete] = await pool.query(completenessSql.replace('__FILTER__', filter), [...COMPLETE_TYPES, year, ...extra]);
  const [targeted] = await pool.query(
    `SELECT target_institution_id AS iid, COUNT(*) AS total FROM realisations
     WHERE status = 'published' AND YEAR(actual_date) = ? ${by('target_institution_id')} GROUP BY target_institution_id`,
    [year, ...extra]
  );
  const [users] = await pool.query(
    `SELECT u.institution_id AS iid, COUNT(*) AS total,
       SUM(EXISTS (SELECT 1 FROM activity_logs l WHERE l.user_id = u.id AND l.action = 'login' AND YEAR(l.created_at) = ?)) AS logged_in
     FROM users u WHERE u.is_active = TRUE AND u.role = 'internal' ${by('u.institution_id')} GROUP BY u.institution_id`,
    [year, ...extra]
  );
  const [downloads] = await pool.query(
    `SELECT r.owner_institution_id AS iid, SUM(sd.downloads) AS total
     FROM stat_downloads sd
     JOIN realisation_documents d ON sd.entity_type = 'document' AND d.id = sd.entity_id
     JOIN realisations r ON r.id = d.realisation_id
     WHERE YEAR(sd.download_date) = ? ${by('r.owner_institution_id')} GROUP BY r.owner_institution_id`,
    [year, ...extra]
  );

  const index = (rows) => Object.fromEntries(rows.map((r) => [r.iid, r]));
  const P = index(plans); const C = index(complete); const T = index(targeted); const U = index(users); const D = index(downloads);

  return institutions.map((i) => {
    const c = C[i.id] || {};
    const realisations = num(c.total);
    return {
      id: i.id,
      name: i.name,
      short_name: i.short_name,
      type: i.type,
      plans: num(P[i.id]?.total),
      plans_completed: num(P[i.id]?.completed),
      plans_planned: num(P[i.id]?.planned),
      realisations,
      documents: num(c.docs),
      complete_realisations: num(c.complete),
      completeness_pct: realisations ? Math.round((num(c.complete) / realisations) * 100) : null,
      targeted_realisations: num(T[i.id]?.total),
      active_users: num(U[i.id]?.total),
      users_logged_in: num(U[i.id]?.logged_in),
      document_downloads: num(D[i.id]?.total)
    };
  });
}

export async function getInstitutionStats(year, institutionId) {
  const [row] = await institutionRows(year, institutionId);
  if (!row) return null;
  const [monthly] = await pool.query(
    `SELECT MONTH(actual_date) AS m, COUNT(*) AS total FROM realisations
     WHERE status = 'published' AND YEAR(actual_date) = ? AND owner_institution_id = ? GROUP BY m`,
    [year, institutionId]
  );
  const [incomplete] = await pool.query(
    `SELECT r.id, r.title, r.actual_date,
       COUNT(DISTINCT CASE WHEN d.document_type IN (${COMPLETE_TYPES.map(() => '?').join(',')}) THEN d.document_type END) AS types,
       GROUP_CONCAT(DISTINCT d.document_type) AS have
     FROM realisations r LEFT JOIN realisation_documents d ON d.realisation_id = r.id
     WHERE r.status = 'published' AND YEAR(r.actual_date) = ? AND r.owner_institution_id = ?
     GROUP BY r.id, r.title, r.actual_date
     HAVING types < ?
     ORDER BY r.actual_date DESC LIMIT 20`,
    [...COMPLETE_TYPES, year, institutionId, COMPLETE_TYPES.length]
  );
  return {
    year,
    institution: row,
    realisations_per_month: fillMonths(monthly, 'total'),
    incomplete_realisations: incomplete.map((r) => {
      const have = new Set(String(r.have || '').split(',').filter(Boolean));
      return {
        id: r.id,
        title: r.title,
        actual_date: r.actual_date,
        missing: COMPLETE_TYPES.filter((t) => !have.has(t)).map((t) => DOC_TYPE_LABELS[t])
      };
    })
  };
}

// ---------------------------------------------------------------------------
// Super admin: gambaran lengkap
// ---------------------------------------------------------------------------
function fillMonths(rows, ...fields) {
  const months = Array.from({ length: 12 }, (_, i) => Object.fromEntries([['month', i + 1], ...fields.map((f) => [f, 0])]));
  for (const r of rows) {
    if (!months[r.m - 1]) continue;
    for (const f of fields) months[r.m - 1][f] = num(r[f]);
  }
  return months;
}

export async function getOverview(year) {
  const [visits] = await pool.query(
    `SELECT MONTH(view_date) AS m, SUM(views) AS views, SUM(visitors) AS visitors
     FROM stat_page_views WHERE YEAR(view_date) = ? GROUP BY m`,
    [year]
  );
  const [downloads] = await pool.query(
    'SELECT MONTH(download_date) AS m, SUM(downloads) AS downloads FROM stat_downloads WHERE YEAR(download_date) = ? GROUP BY m',
    [year]
  );
  const [logins] = await pool.query(
    "SELECT MONTH(created_at) AS m, COUNT(*) AS logins FROM activity_logs WHERE action = 'login' AND YEAR(created_at) = ? GROUP BY m",
    [year]
  );
  const [inputs] = await pool.query(
    `SELECT m, SUM(realisations) AS realisations, SUM(documents) AS documents FROM (
       SELECT MONTH(created_at) AS m, COUNT(*) AS realisations, 0 AS documents FROM realisations WHERE YEAR(created_at) = ? GROUP BY m
       UNION ALL
       SELECT MONTH(created_at) AS m, 0, COUNT(*) FROM realisation_documents WHERE YEAR(created_at) = ? GROUP BY m
     ) t GROUP BY m`,
    [year, year]
  );

  const monthly = fillMonths([], 'views', 'visitors', 'downloads', 'logins', 'realisations', 'documents');
  const merge = (rows, ...fields) => rows.forEach((r) => {
    if (monthly[r.m - 1]) fields.forEach((f) => { monthly[r.m - 1][f] = num(r[f]); });
  });
  merge(visits, 'views', 'visitors');
  merge(downloads, 'downloads');
  merge(logins, 'logins');
  merge(inputs, 'realisations', 'documents');

  const [pages] = await pool.query(
    'SELECT page, SUM(views) AS views FROM stat_page_views WHERE YEAR(view_date) = ? GROUP BY page ORDER BY views DESC',
    [year]
  );
  const [topDocs] = await pool.query(
    `SELECT sd.entity_type, sd.entity_id, SUM(sd.downloads) AS downloads,
       d.original_name, d.document_type, r.title AS realisation_title, lb.title AS legal_basis_title, sk.title AS team_sk_title
     FROM stat_downloads sd
     LEFT JOIN realisation_documents d ON sd.entity_type = 'document' AND d.id = sd.entity_id
     LEFT JOIN realisations r ON r.id = d.realisation_id
     LEFT JOIN legal_bases lb ON sd.entity_type = 'legal_basis' AND lb.id = sd.entity_id
     LEFT JOIN team_sk sk ON sd.entity_type = 'team_sk' AND sk.id = sd.entity_id
     WHERE YEAR(sd.download_date) = ?
     GROUP BY sd.entity_type, sd.entity_id, d.original_name, d.document_type, r.title, lb.title, sk.title
     ORDER BY downloads DESC LIMIT 10`,
    [year]
  );
  const [[since]] = await pool.query('SELECT MIN(view_date) AS since FROM stat_page_views');
  const [yearRows] = await pool.query(
    `SELECT DISTINCT y FROM (
       SELECT YEAR(view_date) AS y FROM stat_page_views
       UNION SELECT YEAR(created_at) FROM activity_logs
       UNION SELECT YEAR(actual_date) FROM realisations WHERE actual_date IS NOT NULL
     ) t WHERE y IS NOT NULL ORDER BY y DESC`
  );

  const institutions = await institutionRows(year);
  const sum = (f) => monthly.reduce((a, m) => a + m[f], 0);
  const withRealisations = institutions.filter((i) => i.realisations > 0);

  return {
    year,
    available_years: yearRows.map((r) => Number(r.y)),
    tracking_since: since.since || null,
    totals: {
      views: sum('views'),
      visitors: sum('visitors'),
      downloads: sum('downloads'),
      logins: sum('logins'),
      realisations_input: sum('realisations'),
      documents_input: sum('documents'),
      institutions_active: institutions.filter((i) => i.users_logged_in > 0 || i.realisations > 0 || i.plans > 0).length,
      institutions_total: institutions.length,
      completeness_pct: withRealisations.length
        ? Math.round((withRealisations.reduce((a, i) => a + i.complete_realisations, 0)
          / withRealisations.reduce((a, i) => a + i.realisations, 0)) * 100)
        : null
    },
    monthly,
    top_pages: pages.map((p) => ({ page: p.page, label: PAGE_LABELS[p.page] || p.page, views: num(p.views) })),
    top_documents: topDocs.map((d) => ({
      entity_type: d.entity_type,
      entity_id: d.entity_id,
      downloads: num(d.downloads),
      name: d.original_name || d.legal_basis_title || d.team_sk_title || '(dokumen sudah dihapus)',
      category: d.entity_type === 'document'
        ? `${DOC_TYPE_LABELS[d.document_type] || 'Dokumen'}${d.realisation_title ? ` · ${d.realisation_title}` : ''}`
        : d.entity_type === 'legal_basis' ? 'Dasar hukum' : 'SK tim'
    })),
    institutions
  };
}
