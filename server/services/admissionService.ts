import type {
  Admission,
  Bed,
  Department,
  Patient,
  PublicUser,
  StaffMember,
  Ward,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

export function listAdmissions(statusFilter?: string): Array<
  Admission & {
    patientName: string;
    departmentName: string;
    wardName: string;
    bedLabel: string;
    doctorName: string | null;
  }
> {
  const patients = readJson<Patient[]>('patients', []);
  const departments = readJson<Department[]>('departments', []);
  const wards = readJson<Ward[]>('wards', []);
  const beds = readJson<Bed[]>('beds', []);
  const staff = readJson<StaffMember[]>('staff', []);
  let admissions = readJson<Admission[]>('admissions', []);

  if (statusFilter && statusFilter !== 'All') {
    admissions = admissions.filter((a) => a.status === statusFilter);
  }

  return admissions
    .sort((a, b) => b.admissionDate.localeCompare(a.admissionDate))
    .map((adm) => ({
      ...adm,
      patientName: patients.find((p) => p.id === adm.patientId)?.name || 'Unknown Patient',
      departmentName:
        departments.find((d) => d.id === adm.departmentId)?.name || 'Unknown',
      wardName: wards.find((w) => w.id === adm.wardId)?.name || 'Unknown',
      bedLabel: beds.find((b) => b.id === adm.bedId)?.label || adm.bedId,
      doctorName: adm.admittingDoctorId
        ? staff.find((s) => s.id === adm.admittingDoctorId)?.name || null
        : null,
    }));
}

export async function createAdmission(
  input: {
    patientId: string;
    departmentId: string;
    bedId: string;
    admittingDoctorId?: string | null;
    admissionDate?: string;
    expectedDischargeDate: string;
    reason?: string;
    notes?: string;
  },
  actor: PublicUser,
): Promise<Admission> {
  if (!input.patientId || !input.departmentId || !input.bedId) {
    throw new Error('Patient, department, and available bed are required.');
  }
  const today = new Date().toISOString().slice(0, 10);
  const admissionDate =
    input.admissionDate && /^\d{4}-\d{2}-\d{2}$/.test(input.admissionDate)
      ? input.admissionDate
      : today;

  if (!input.expectedDischargeDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.expectedDischargeDate)) {
    throw new Error('Valid expected discharge date (YYYY-MM-DD) is required.');
  }
  if (input.expectedDischargeDate < admissionDate) {
    throw new Error('Expected discharge date cannot precede admission date.');
  }

  return withStorageLock(() => {
    const patients = readJson<Patient[]>('patients', []);
    const patient = patients.find((p) => p.id === input.patientId && !p.archived);
    if (!patient) throw new Error('Active patient record not found.');

    const admissions = readJson<Admission[]>('admissions', []);
    const alreadyAdmitted = admissions.find(
      (a) => a.patientId === input.patientId && a.status !== 'Discharged',
    );
    if (alreadyAdmitted) {
      throw new Error(
        `${patient.name} already has an active admission (${alreadyAdmitted.id}). Discharge first.`,
      );
    }

    const beds = readJson<Bed[]>('beds', []);
    const bedIdx = beds.findIndex((b) => b.id === input.bedId);
    if (bedIdx === -1) throw new Error('Selected bed was not found.');
    const bed = beds[bedIdx];

    if (bed.status !== 'Available' || bed.currentAdmissionId) {
      throw new Error(
        `Bed ${bed.label} cannot be assigned because it is currently ${bed.status}.`,
      );
    }

    const admission: Admission = {
      id: makeId('ADM'),
      patientId: input.patientId,
      departmentId: input.departmentId,
      wardId: bed.wardId,
      bedId: bed.id,
      admittingDoctorId: input.admittingDoctorId || null,
      admissionDate,
      expectedDischargeDate: input.expectedDischargeDate,
      dischargeDate: null,
      status: 'Admitted',
      reason: (input.reason || 'Administrative Stay (Simulated)').trim(),
      notes: (input.notes || '').trim(),
      createdAt: today,
      updatedAt: today,
    };

    // Atomically mark bed occupied and record admission
    bed.status = 'Occupied';
    bed.currentAdmissionId = admission.id;
    bed.notes = `Assigned to ${patient.id}`;
    beds[bedIdx] = bed;

    admissions.unshift(admission);
    writeJson('beds', beds);
    writeJson('admissions', admissions);

    logActivity(
      actor,
      'Admissions',
      'Admitted patient',
      `${admission.id} · ${patient.name} assigned to bed ${bed.label}`,
    );
    return admission;
  });
}
