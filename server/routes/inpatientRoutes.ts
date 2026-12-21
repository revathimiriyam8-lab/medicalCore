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

