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
      allowWeekendAppointments: false,
      currencySymbol: '$',
      taxRatePercent: 5,
      invoicePrefix: 'INV-2026',
      paymentTermsDays: 30,
      simulatorNotice: '',
    });

    const patient = patients.find((p) => p.id === input.patientId && !p.archived);
    if (!patient) throw new Error('Selected active patient was not found.');

    const doctor = staff.find((s) => s.id === input.doctorId && s.role === 'Doctor');
    if (!doctor) throw new Error('Selected doctor was not found.');

    const durationMinutes =
      Number(input.durationMinutes) >= 15 && Number(input.durationMinutes) <= 120
        ? Number(input.durationMinutes)
        : settings.appointmentSlotMinutes || 30;

    // Validate working hours
    const reqMin = timeToMinutes(input.time!);
    const startMin = timeToMinutes(settings.workdayStart || '08:00');
    const endMin = timeToMinutes(settings.workdayEnd || '18:00');
    if (reqMin < startMin || reqMin + durationMinutes > endMin) {
      throw new Error(
        `Appointment must fall within operating hours (${settings.workdayStart}–${settings.workdayEnd}).`,
      );
    }

    const appointments = readJson<Appointment[]>('appointments', []);
    const conflict = checkAppointmentConflict(appointments, {
      doctorId: input.doctorId!,
      date: input.date!,
      time: input.time!,
      durationMinutes,
    });
    if (conflict) {
      throw new Error(
        `Time slot conflict: ${doctor.name} already has appointment ${conflict.id} at ${conflict.time} on ${conflict.date}.`,
      );
    }

    const now = new Date().toISOString().slice(0, 10);
    const created: Appointment = {
      id: makeId('APT'),
      patientId: input.patientId!,
      doctorId: input.doctorId!,
      departmentId: input.departmentId!,
      date: input.date!,
      time: input.time!,
      durationMinutes,
      type: input.type && VALID_TYPES.includes(input.type) ? input.type : 'Consultation',
      status: 'Scheduled',
      notes: (input.notes || '').trim(),
      createdAt: now,
      updatedAt: now,
    };
    appointments.push(created);
    writeJson('appointments', appointments);
    logActivity(
      actor,
      'Appointments',
      'Scheduled appointment',
      `${created.id} · ${patient.name} with ${doctor.name} on ${created.date} ${created.time}`,
    );
    return created;
  });
}

export async function updateAppointment(
  id: string,
  input: Partial<Appointment>,
  actor: PublicUser,
): Promise<Appointment> {
  return withStorageLock(() => {
    const appointments = readJson<Appointment[]>('appointments', []);
    const idx = appointments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Appointment not found.');
    const existing = appointments[idx];

    const nextDate = input.date ?? existing.date;
    const nextTime = input.time ?? existing.time;
    const nextDoctor = input.doctorId ?? existing.doctorId;
    const nextDuration = Number(input.durationMinutes) || existing.durationMinutes || 30;
    const nextStatus =
      input.status && VALID_STATUSES.includes(input.status) ? input.status : existing.status;

    if (nextStatus !== 'Cancelled') {
      const conflict = checkAppointmentConflict(appointments, {
        doctorId: nextDoctor,
        date: nextDate,
        time: nextTime,
        durationMinutes: nextDuration,
        excludeId: existing.id,
      });
      if (conflict) {
        throw new Error(
          `Time slot conflict with existing appointment ${conflict.id} at ${conflict.time} on ${conflict.date}.`,
        );
      }
    }

    const updated: Appointment = {
      ...existing,
      doctorId: nextDoctor,
      departmentId: input.departmentId ?? existing.departmentId,
      date: nextDate,
      time: nextTime,
      durationMinutes: nextDuration,
      type: input.type && VALID_TYPES.includes(input.type) ? input.type : existing.type,
      status: nextStatus,
      notes: input.notes !== undefined ? input.notes.trim() : existing.notes,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    appointments[idx] = updated;
    writeJson('appointments', appointments);
    logActivity(
      actor,
      'Appointments',
      `Marked ${updated.status}`,
      `${updated.id} on ${updated.date} ${updated.time}`,
    );
    return updated;
  });
}
