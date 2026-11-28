import { pool } from '../../config/db.js';
import { visibilityWhere } from '../../utils/permissions.js';

const num = (v) => Number(v || 0);

export async function getSummary(user, year) {
  const pw = visibilityWhere(user, 'plans', 'p');
  const rw = visibilityWhere(user, 'realisations', 'r');
  const dw = visibilityWhere(user, 'documents', 'd', 'r');

  const [[plans]] = await pool.query(
    `SELECT COUNT(*) AS total,
       SUM(p.status = 'planned') AS planned,
       SUM(p.status = 'completed') AS completed,
       SUM(p.status = 'cancelled') AS cancelled
     FROM plans p WHERE p.year = ? AND ${pw}`,
    [year]
  );
  const [[realisations]] = await pool.query(
    `SELECT COUNT(*) AS total, SUM(r.is_incidental) AS incidental
     FROM realisations r WHERE YEAR(r.actual_date) = ? AND ${rw}`,
    [year]
  );
  const [[documents]] = await pool.query(
    `SELECT COUNT(*) AS total FROM realisation_documents d
     JOIN realisations r ON r.id = d.realisation_id
     WHERE YEAR(r.actual_date) = ? AND ${dw}`,
    [year]
  );
  const [monthlyRows] = await pool.query(
    `SELECT MONTH(r.actual_date) AS month, COUNT(*) AS total
     FROM realisations r WHERE YEAR(r.actual_date) = ? AND ${rw}
     GROUP BY MONTH(r.actual_date)`,
    [year]
  );
  const [byInstitution] = await pool.query(
    `SELECT i.id, i.name, COUNT(*) AS total
     FROM realisations r JOIN institutions i ON i.id = r.target_institution_id
     WHERE YEAR(r.actual_date) = ? AND ${rw}
     GROUP BY i.id, i.name ORDER BY total DESC LIMIT 10`,
    [year]
  );
  const [recent] = await pool.query(
    `SELECT r.id, r.title, r.actual_date, r.location, i.name AS target_institution_name
     FROM realisations r LEFT JOIN institutions i ON i.id = r.target_institution_id
     WHERE ${rw} ORDER BY r.actual_date IS NULL, r.actual_date DESC, r.id DESC LIMIT 5`
  );
  const [yearRows] = await pool.query(
    `SELECT DISTINCT y FROM (
       SELECT p.year AS y FROM plans p WHERE ${pw}
       UNION SELECT YEAR(r.actual_date) FROM realisations r WHERE r.actual_date IS NOT NULL AND ${rw}
     ) t ORDER BY y DESC`
  );

  const monthly = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, total: 0 }));
  for (const row of monthlyRows) monthly[row.month - 1].total = num(row.total);

  return {
    year,
    available_years: yearRows.map((r) => Number(r.y)),
    plans: { total: num(plans.total), planned: num(plans.planned), completed: num(plans.completed), cancelled: num(plans.cancelled) },
    realisations: { total: num(realisations.total), incidental: num(realisations.incidental) },
    documents: { total: num(documents.total) },
    realisations_per_month: monthly,
    top_institutions: byInstitution.map((r) => ({ id: r.id, name: r.name, total: num(r.total) })),
    recent_realisations: recent
  };
}
