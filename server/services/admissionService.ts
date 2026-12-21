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

