import type {
  Appointment,
  AppointmentStatus,
  Department,
  HospitalSettings,
  Patient,
  PublicUser,
  StaffMember,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

const VALID_STATUSES: AppointmentStatus[] = [
  'Scheduled',
  'Confirmed',
  'Completed',
  'Cancelled',
];
const VALID_TYPES: Appointment['type'][] = [
  'Consultation',
  'Follow-up',
  'Screening Check',
  'Administrative Review',
];

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function listAppointments(filters?: {
  date?: string;
  status?: string;
  departmentId?: string;
  doctorId?: string;
}): Array<
  Appointment & {
    patientName: string;
    doctorName: string;
    departmentName: string;
  }
> {
  const patients = readJson<Patient[]>('patients', []);
  const staff = readJson<StaffMember[]>('staff', []);
  const departments = readJson<Department[]>('departments', []);
  let list = readJson<Appointment[]>('appointments', []);

  if (filters?.date) list = list.filter((a) => a.date === filters.date);
  if (filters?.status && filters.status !== 'All') {
    list = list.filter((a) => a.status === filters.status);
  }
  if (filters?.departmentId && filters.departmentId !== 'All') {
    list = list.filter((a) => a.departmentId === filters.departmentId);
  }
  if (filters?.doctorId && filters.doctorId !== 'All') {
    list = list.filter((a) => a.doctorId === filters.doctorId);
  }

  return list
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .map((a) => ({
      ...a,
      patientName: patients.find((p) => p.id === a.patientId)?.name || 'Unknown Patient',
      doctorName: staff.find((s) => s.id === a.doctorId)?.name || 'Unknown Doctor',
      departmentName:
        departments.find((d) => d.id === a.departmentId)?.name || 'Unknown Department',
    }));
}

function checkAppointmentConflict(
  existingList: Appointment[],
  candidate: {
    doctorId: string;
    date: string;
    time: string;
    durationMinutes: number;
    excludeId?: string;
  },
): Appointment | null {
  const startA = timeToMinutes(candidate.time);
  const endA = startA + candidate.durationMinutes;

  for (const apt of existingList) {
    if (apt.id === candidate.excludeId) continue;
    if (apt.status === 'Cancelled') continue;
    if (apt.doctorId !== candidate.doctorId) continue;
    if (apt.date !== candidate.date) continue;

    const startB = timeToMinutes(apt.time);
    const endB = startB + (apt.durationMinutes || 30);
    // Overlap check
    if (startA < endB && startB < endA) {
      return apt;
    }
  }
  return null;
}

export async function createAppointment(
  input: Partial<Appointment>,
  actor: PublicUser,
): Promise<Appointment> {
  if (!input.patientId || !input.doctorId || !input.departmentId) {
    throw new Error('Patient, doctor, and department are required.');
  }
  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    throw new Error('Valid appointment date (YYYY-MM-DD) is required.');
  }
  if (!input.time || !/^\d{2}:\d{2}$/.test(input.time)) {
    throw new Error('Valid appointment time (HH:MM) is required.');
  }

  return withStorageLock(() => {
    const patients = readJson<Patient[]>('patients', []);
    const staff = readJson<StaffMember[]>('staff', []);
    const settings = readJson<HospitalSettings>('settings', {
      hospitalName: 'MediCore',
      address: '',
      phone: '',
      email: '',
      timezone: 'UTC',
      appointmentSlotMinutes: 30,
      workdayStart: '08:00',
      workdayEnd: '18:00',
