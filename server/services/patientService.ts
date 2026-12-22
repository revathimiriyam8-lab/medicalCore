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
}

function validatePatientInput(input: Partial<Patient>): void {
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('Patient name is required (at least 2 characters).');
  }
  if (!input.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth)) {
    throw new Error('Date of birth must be in YYYY-MM-DD format.');
  }
  if (!input.phone || input.phone.trim().length < 5) {
    throw new Error('Contact phone number is required.');
  }
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    throw new Error('Contact email format is invalid.');
  }
  if (input.gender && !VALID_GENDERS.includes(input.gender)) {
    throw new Error('Invalid gender selection.');
  }
}

export async function createPatient(
  input: Partial<Patient>,
  actor: PublicUser,
): Promise<Patient> {
  validatePatientInput(input);
  const today = new Date().toISOString().slice(0, 10);
  const patient: Patient = {
    id: makeId('PAT'),
    name: input.name!.trim(),
    dateOfBirth: input.dateOfBirth!,
    gender: input.gender && VALID_GENDERS.includes(input.gender) ? input.gender : 'Prefer not to say',
    phone: input.phone!.trim(),
    email: (input.email || '').trim(),
    address: (input.address || '').trim(),
    emergencyContactName: (input.emergencyContactName || '').trim(),
    emergencyContactPhone: (input.emergencyContactPhone || '').trim(),
    registrationDate:
      input.registrationDate && /^\d{4}-\d{2}-\d{2}$/.test(input.registrationDate)
        ? input.registrationDate
        : today,
    archived: false,
    notes: (input.notes || '').trim(),
    createdAt: today,
    updatedAt: today,
  };

  return withStorageLock(() => {
    const patients = readJson<Patient[]>('patients', []);
    patients.unshift(patient);
    writeJson('patients', patients);
    logActivity(actor, 'Patients', 'Registered patient', `${patient.id} · ${patient.name}`);
    return patient;
  });
}

export async function updatePatient(
  patientId: string,
  input: Partial<Patient>,
  actor: PublicUser,
): Promise<Patient> {
  return withStorageLock(() => {
    const patients = readJson<Patient[]>('patients', []);
    const idx = patients.findIndex((p) => p.id === patientId);
    if (idx === -1) {
      throw new Error('Patient record not found.');
    }
    const existing = patients[idx];
    const merged: Partial<Patient> = {
      ...existing,
      name: input.name !== undefined ? input.name : existing.name,
      dateOfBirth: input.dateOfBirth !== undefined ? input.dateOfBirth : existing.dateOfBirth,
      gender: input.gender !== undefined ? input.gender : existing.gender,
      phone: input.phone !== undefined ? input.phone : existing.phone,
      email: input.email !== undefined ? input.email : existing.email,
      address: input.address !== undefined ? input.address : existing.address,
      emergencyContactName:
        input.emergencyContactName !== undefined
          ? input.emergencyContactName
          : existing.emergencyContactName,
      emergencyContactPhone:
        input.emergencyContactPhone !== undefined
          ? input.emergencyContactPhone
          : existing.emergencyContactPhone,
      notes: input.notes !== undefined ? input.notes : existing.notes,
      archived: typeof input.archived === 'boolean' ? input.archived : existing.archived,
    };
    validatePatientInput(merged);

    const updated: Patient = {
      ...(merged as Patient),
      id: existing.id,
      registrationDate: existing.registrationDate,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    patients[idx] = updated;
    writeJson('patients', patients);
    logActivity(
      actor,
      'Patients',
      input.archived !== undefined && input.archived !== existing.archived
        ? input.archived
          ? 'Archived patient'
          : 'Restored patient'
        : 'Updated patient',
      `${updated.id} · ${updated.name}`,
    );
    return updated;
  });
}
