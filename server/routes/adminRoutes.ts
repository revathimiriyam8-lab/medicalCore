import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth.ts';
import { logActivity } from '../services/activityService.ts';
import { listUsers, updateUserRoleOrStatus } from '../services/authService.ts';
import {
  buildAnalyticsReport,
  buildDashboardSummary,
  buildReportCsv,
} from '../services/reportService.ts';
import { getSettings, updateSettings } from '../services/settingsService.ts';
import { exportAllDataSnapshot, restoreDataSnapshot, withStorageLock } from '../services/storage.ts';

const router = Router();
router.use(requireAuth);

// --- DASHBOARD ---
router.get('/dashboard', (_req, res) => {
  res.json({
    summary: buildDashboardSummary(),
    settings: getSettings(),
  });
});

// --- REPORTS & EXPORTS ---
router.get(
  '/reports',
  requireRole(['Administrator', 'Billing Staff']),
  (_req, res) => {
    res.json({ report: buildAnalyticsReport() });
  },
);

router.get(
  '/reports/export',
  requireRole(['Administrator', 'Billing Staff']),
  (req, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const dataset = typeof req.query.dataset === 'string' ? req.query.dataset : 'summary';

    if (format === 'csv') {
      const { filename, content } = buildReportCsv(dataset);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
