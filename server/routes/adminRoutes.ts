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
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(content);
      return;
    }

    const report = buildAnalyticsReport();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="medicore-report.json"');
    res.send(JSON.stringify(report, null, 2));
  },
);

// --- SETTINGS ---
router.get('/settings', (_req, res) => {
  res.json({ settings: getSettings() });
});

router.put(
  '/settings',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const settings = await updateSettings(req.body || {}, req.user!);
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  },
);

// --- USER & ROLE MANAGEMENT ---
router.get('/users', requireRole(['Administrator']), (_req, res) => {
  res.json({ users: listUsers() });
});

router.put(
  '/users/:id',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = await updateUserRoleOrStatus(
        req.params.id,
        req.body || {},
        req.user!.id,
      );
      logActivity(
        req.user!,
        'Settings',
        'Updated user access',
        `${user.email} · ${user.role} (${user.status})`,
      );
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'User update failed.' });
    }
  },
);

// --- BACKUP & RESTORE ---
router.get('/backup', requireRole(['Administrator']), (_req, res) => {
  const snapshot = exportAllDataSnapshot();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="medicore-backup.json"');
  res.send(JSON.stringify(snapshot, null, 2));
});

router.post(
  '/restore',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const result = await withStorageLock(() => restoreDataSnapshot(req.body));
      logActivity(
        req.user!,
        'Settings',
        'Restored data backup',
        `Restored collections: ${result.restoredKeys.join(', ')}`,
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Restore failed.' });
    }
  },
);

export default router;
