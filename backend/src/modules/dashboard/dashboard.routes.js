import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { integer } from '../../utils/validate.js';
import { getSummary } from './dashboard.service.js';

const router = Router();

// GET /api/dashboard?year=2026  (publik melihat angka dari data publik saja)
router.get('/', asyncHandler(async (req, res) => {
  const year = integer(req.query.year, 'Tahun', { min: 2000, max: 2200 }) ?? new Date().getFullYear();
  res.json({ data: await getSummary(req.user, year) });
}));

export default router;
