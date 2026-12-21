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
