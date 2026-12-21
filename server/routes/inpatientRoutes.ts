import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth.ts';
import {
  createAdmission,
  listAdmissions,
  updateAdmission,
} from '../services/admissionService.ts';
import {
  createBed,
  createWard,
  listWardsAndBeds,
  updateBedStatus,
} from '../services/bedService.ts';
import {
  createInvoice,
  listInvoices,
  recordInvoicePayment,
  voidInvoice,
} from '../services/billingService.ts';
import {
  createInventoryItem,
  listInventory,
  recordStockMovement,
} from '../services/inventoryService.ts';

const router = Router();
router.use(requireAuth);

// --- ADMISSIONS ---
router.get('/admissions', (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  res.json({ admissions: listAdmissions(status) });
});

router.post(
  '/admissions',
  requireRole(['Administrator', 'Receptionist', 'Nurse', 'Doctor']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const admission = await createAdmission(req.body || {}, req.user!);
      res.status(201).json({ admission });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Admission failed.';
      const status = msg.toLowerCase().includes('cannot be assigned') ? 409 : 400;
      res.status(status).json({ error: msg });
    }
  },
);

router.put(
  '/admissions/:id',
  requireRole(['Administrator', 'Nurse', 'Doctor']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const admission = await updateAdmission(req.params.id, req.body || {}, req.user!);
      res.json({ admission });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  },
);

// --- WARDS & BEDS ---
router.get('/beds', (_req, res) => {
  res.json(listWardsAndBeds());
});

router.post(
  '/wards',
  requireRole(['Administrator', 'Nurse']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const ward = await createWard(req.body || {}, req.user!);
      res.status(201).json({ ward });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Ward creation failed.' });
    }
  },
);

router.post(
  '/beds',
  requireRole(['Administrator', 'Nurse']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const bed = await createBed(req.body || {}, req.user!);
      res.status(201).json({ bed });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Bed creation failed.' });
    }
  },
);

router.put(
  '/beds/:id',
  requireRole(['Administrator', 'Nurse']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const bed = await updateBedStatus(req.params.id, req.body || {}, req.user!);
      res.json({ bed });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Bed update failed.' });
    }
  },
);

// --- PHARMACY INVENTORY (STOCK-CONTROL SIMULATION ONLY) ---
router.get('/inventory', (_req, res) => {
  res.json(listInventory());
});

router.post(
  '/inventory',
  requireRole(['Administrator', 'Nurse']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const item = await createInventoryItem(req.body || {}, req.user!);
      res.status(201).json({ item });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Item creation failed.' });
    }
  },
);

router.post(
  '/inventory/:id/movement',
  requireRole(['Administrator', 'Nurse']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const item = await recordStockMovement(req.params.id, req.body || {}, req.user!);
      res.json({ item });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Stock movement failed.' });
    }
  },
);

// --- BILLING ---
router.get(
  '/invoices',
  requireRole(['Administrator', 'Billing Staff', 'Receptionist']),
  (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    res.json({ invoices: listInvoices(status) });
  },
);

router.post(
  '/invoices',
  requireRole(['Administrator', 'Billing Staff']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const invoice = await createInvoice(req.body || {}, req.user!);
      res.status(201).json({ invoice });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invoice creation failed.' });
    }
  },
);

router.post(
  '/invoices/:id/payments',
  requireRole(['Administrator', 'Billing Staff']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const invoice = await recordInvoicePayment(req.params.id, req.body || {}, req.user!);
      res.json({ invoice });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Payment failed.' });
    }
  },
);

router.post(
  '/invoices/:id/void',
  requireRole(['Administrator', 'Billing Staff']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const invoice = await voidInvoice(req.params.id, req.user!);
      res.json({ invoice });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Void failed.' });
    }
  },
);

export default router;
