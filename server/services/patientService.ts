import type {
  Admission,
  Appointment,
  Invoice,
  Patient,
  PublicUser,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

const VALID_GENDERS: Patient['gender'][] = [
  'Female',
  'Male',
  'Non-binary',
  'Prefer not to say',
];

export function listPatients(query?: string, includeArchived = false): Patient[] {
  let patients = readJson<Patient[]>('patients', []);
  if (!includeArchived) {
    patients = patients.filter((p) => !p.archived);
  }
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    patients = patients.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q),
    );
  }
  return patients.sort((a, b) => b.registrationDate.localeCompare(a.registrationDate));
}

export function getPatientDetail(patientId: string): {
  patient: Patient;
  appointments: Appointment[];
  admissions: Admission[];
  invoices: Invoice[];
} | null {
  const patients = readJson<Patient[]>('patients', []);
  const patient = patients.find((p) => p.id === patientId);
  if (!patient) return null;
  const appointments = readJson<Appointment[]>('appointments', []).filter(
    (a) => a.patientId === patientId,
  );
  const admissions = readJson<Admission[]>('admissions', []).filter(
    (a) => a.patientId === patientId,
  );
  const invoices = readJson<Invoice[]>('invoices', []).filter(
    (i) => i.patientId === patientId,
  );
  return { patient, appointments, admissions, invoices };
