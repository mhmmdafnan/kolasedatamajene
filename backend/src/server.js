import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { pool } from './db.js';
import { optionalAuth } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import planRoutes from './routes/plans.js';
import realisationRoutes from './routes/realisations.js';
import contentRoutes from './routes/content.js';
import documentRoutes from './routes/documents.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET wajib diisi dengan secret acak minimal 32 karakter pada file .env');
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(optionalAuth);

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true, service: 'pembinaan-statistik-api' }); }
  catch { res.status(503).json({ ok: false, error: 'Database tidak tersedia.' }); }
});

app.get('/api/dashboard', async (req, res, next) => {
  try {
    const isPublic = req.user.role === 'public';
    const allowedVisibilities = req.user.role === 'admin' ? "('public','internal','admin')" : "('public','internal')";
    const planSql = isPublic
      ? "SELECT COUNT(*) AS total FROM plans WHERE visibility='public' AND status <> 'draft'"
      : `SELECT COUNT(*) AS total FROM plans WHERE visibility IN ${allowedVisibilities}`;
    const realisationSql = isPublic
      ? "SELECT COUNT(*) AS total FROM realisations WHERE visibility='public' AND status='published'"
      : `SELECT COUNT(*) AS total FROM realisations WHERE visibility IN ${allowedVisibilities}`;
    const pendingSql = isPublic
      ? "SELECT COUNT(*) AS total FROM plans WHERE visibility='public' AND status IN ('planned','draft')"
      : `SELECT COUNT(*) AS total FROM plans WHERE visibility IN ${allowedVisibilities} AND status IN ('planned','draft')`;
    const [[plans]] = await pool.query(planSql);
    const [[realisations]] = await pool.query(realisationSql);
    const [[pending]] = await pool.query(pendingSql);
    const [[general]] = await pool.query('SELECT title, body FROM general_content WHERE id=1');
    res.json({ metrics: { plans: Number(plans.total), realisations: Number(realisations.total), pending: Number(pending.total) }, general: general || null, user: req.user.role === 'public' ? { role: 'public' } : { id: req.user.id, role: req.user.role, email: req.user.email } });
  } catch (err) { next(err); }
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/realisations', realisationRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/documents', documentRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
app.use((err, _req, res, _next) => {
  console.error(err?.stack || err);
  if (err?.code === 'ER_NO_SUCH_TABLE' || err?.code === 'ECONNREFUSED') return res.status(503).json({ error: 'Database belum siap atau tidak dapat dihubungi.' });
  res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

const port = Number(process.env.PORT || 4000);
const server = app.listen(port, () => console.log(`Pembinaan Statistik API berjalan di http://localhost:${port}`));
process.on('SIGINT', async () => { server.close(); await pool.end(); process.exit(0); });
process.on('SIGTERM', async () => { server.close(); await pool.end(); process.exit(0); });
