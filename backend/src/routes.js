import { Router } from 'express';
import authRoutes from './modules/auth/auth.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import contentRoutes from './modules/content/content.routes.js';
import institutionRoutes from './modules/institutions/institutions.routes.js';
import userRoutes from './modules/users/users.routes.js';
import teamSkRoutes from './modules/team-sk/teamSk.routes.js';
import legalBasisRoutes from './modules/legal-bases/legalBases.routes.js';
import planRoutes from './modules/plans/plans.routes.js';
import realisationRoutes from './modules/realisations/realisations.routes.js';
import documentRoutes from './modules/documents/documents.routes.js';
import statsRoutes from './modules/stats/stats.routes.js';
import activityLogRoutes from './modules/activity-logs/activityLogs.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/content', contentRoutes);
router.use('/institutions', institutionRoutes);
router.use('/users', userRoutes);
router.use('/team-sk', teamSkRoutes);
router.use('/legal-bases', legalBasisRoutes);
router.use('/plans', planRoutes);
router.use('/realisations', realisationRoutes);
router.use('/documents', documentRoutes);
router.use('/activity-logs', activityLogRoutes);
router.use('/stats', statsRoutes);

export default router;
