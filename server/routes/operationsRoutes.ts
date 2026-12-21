import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth.ts';
import {
  createAppointment,
  listAppointments,
  updateAppointment,
} from '../services/appointmentService.ts';
import {
  createDepartment,
  listDepartmentsWithOverview,
  updateDepartment,
} from '../services/departmentService.ts';
import {
  createPatient,
  getPatientDetail,
  listPatients,
  updatePatient,
} from '../services/patientService.ts';
import { createStaff, listStaff, updateStaff } from '../services/staffService.ts';

const router = Router();
router.use(requireAuth);

// --- PATIENTS ---
router.get('/patients', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const archived = req.query.archived === 'true';
  res.json({ patients: listPatients(q, archived) });
});

router.get('/patients/:id', (req, res) => {
  const detail = getPatientDetail(req.params.id);
  if (!detail) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }
  res.json(detail);
});

router.post(
  '/patients',
  requireRole(['Administrator', 'Receptionist']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const patient = await createPatient(req.body || {}, req.user!);
      res.status(201).json({ patient });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid patient data.' });
    }
  },
);

router.put(
  '/patients/:id',
  requireRole(['Administrator', 'Receptionist', 'Doctor', 'Nurse']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const patient = await updatePatient(req.params.id, req.body || {}, req.user!);
      res.json({ patient });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  },
);

// --- STAFF ---
router.get('/staff', (req, res) => {
  res.json({
    staff: listStaff({
      query: typeof req.query.q === 'string' ? req.query.q : undefined,
      role: typeof req.query.role === 'string' ? req.query.role : undefined,
      departmentId:
        typeof req.query.departmentId === 'string' ? req.query.departmentId : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    }),
  });
});

router.post(
  '/staff',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const member = await createStaff(req.body || {}, req.user!);
      res.status(201).json({ staff: member });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid staff data.' });
    }
  },
);

router.put(
  '/staff/:id',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const member = await updateStaff(req.params.id, req.body || {}, req.user!);
      res.json({ staff: member });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  },
);

// --- DEPARTMENTS ---
router.get('/departments', (_req, res) => {
  res.json({ departments: listDepartmentsWithOverview() });
});

router.post(
  '/departments',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const department = await createDepartment(req.body || {}, req.user!);
      res.status(201).json({ department });
    } catch (err) {
      res
        .status(400)
        .json({ error: err instanceof Error ? err.message : 'Invalid department data.' });
    }
  },
);

router.put(
  '/departments/:id',
  requireRole(['Administrator']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const department = await updateDepartment(req.params.id, req.body || {}, req.user!);
      res.json({ department });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  },
);

// --- APPOINTMENTS ---
router.get('/appointments', (req, res) => {
  res.json({
    appointments: listAppointments({
      date: typeof req.query.date === 'string' ? req.query.date : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      departmentId:
        typeof req.query.departmentId === 'string' ? req.query.departmentId : undefined,
      doctorId: typeof req.query.doctorId === 'string' ? req.query.doctorId : undefined,
    }),
  });
});

router.post(
  '/appointments',
  requireRole(['Administrator', 'Receptionist', 'Doctor']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const appointment = await createAppointment(req.body || {}, req.user!);
      res.status(201).json({ appointment });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scheduling failed.';
      const status = msg.toLowerCase().includes('conflict') ? 409 : 400;
      res.status(status).json({ error: msg });
    }
  },
);

router.put(
  '/appointments/:id',
  requireRole(['Administrator', 'Receptionist', 'Doctor']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const appointment = await updateAppointment(req.params.id, req.body || {}, req.user!);
      res.json({ appointment });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Update failed.';
      const status = msg.toLowerCase().includes('conflict') ? 409 : 400;
      res.status(status).json({ error: msg });
    }
  },
);

export default router;
