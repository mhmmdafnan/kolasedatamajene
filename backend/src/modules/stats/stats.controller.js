import { asyncHandler } from '../../utils/asyncHandler.js';
import * as v from '../../utils/validate.js';
import { forbidden, notFound } from '../../utils/httpError.js';
import { isSuperAdmin } from '../../utils/permissions.js';
import * as service from './stats.service.js';
import { buildStatsWorkbook } from './stats.export.js';

const BOT_UA = /bot|crawl|spider|slurp|curl|wget|python|httpclient|headless|lighthouse|monitor/i;
const yearOf = (q) => v.integer(q.year, 'Tahun', { min: 2000, max: 2200 }) ?? new Date().getFullYear();

// POST /api/stats/visit  { page, new_visitor }  (publik, tanpa data pribadi)
export const visit = asyncHandler(async (req, res) => {
  const page = String(req.body?.page || '');
  if (!service.TRACKED_PAGES.includes(page) || BOT_UA.test(req.get('user-agent') || '')) return res.status(204).end();
  await service.recordVisit(page, v.bool(req.body?.new_visitor));
  res.status(204).end();
});

// GET /api/stats/public
export const publicSummary = asyncHandler(async (_req, res) => {
  res.json({ data: await service.getPublicSummary() });
});

// GET /api/stats/institution?year=&institution_id=  (internal: instansinya sendiri)
export const institution = asyncHandler(async (req, res) => {
  const year = yearOf(req.query);
  let institutionId = req.user.institution_id;
  if (isSuperAdmin(req.user)) institutionId = v.optionalId(req.query.institution_id, 'Instansi') ?? institutionId;
  else if (req.query.institution_id && Number(req.query.institution_id) !== Number(institutionId)) {
    throw forbidden('Anda hanya dapat melihat statistik instansi sendiri.');
  }
  if (!institutionId) throw notFound('Akun ini tidak terhubung ke instansi.');
  const data = await service.getInstitutionStats(year, institutionId);
  if (!data) throw notFound('Instansi tidak ditemukan.');
  res.json({ data });
});

// GET /api/stats/overview?year=  (super admin)
export const overview = asyncHandler(async (req, res) => {
  res.json({ data: await service.getOverview(yearOf(req.query)) });
});

// GET /api/stats/export?year=  (super admin, file Excel)
export const exportXlsx = asyncHandler(async (req, res) => {
  const year = yearOf(req.query);
  const file = buildStatsWorkbook(await service.getOverview(year));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="statistik-penggunaan-${year}.xlsx"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(file);
});
