import type { PublicUser, StaffMember } from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

const VALID_ROLES: StaffMember['role'][] = [
  'Doctor',
  'Nurse',
  'Receptionist',
  'Billing Staff',
  'Administrator',
];
const VALID_STATUSES: StaffMember['employmentStatus'][] = [
  'Active',
  'On Leave',
  'Inactive',
];

export function listStaff(filters?: {
  query?: string;
  role?: string;
  departmentId?: string;
  status?: string;
}): StaffMember[] {
  let staff = readJson<StaffMember[]>('staff', []);
  if (filters?.role && filters.role !== 'All') {
    staff = staff.filter((s) => s.role === filters.role);
  }
  if (filters?.departmentId && filters.departmentId !== 'All') {
    staff = staff.filter((s) => s.departmentId === filters.departmentId);
  }
  if (filters?.status && filters.status !== 'All') {
    staff = staff.filter((s) => s.employmentStatus === filters.status);
  }
  if (filters?.query && filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    staff = staff.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.specialization.toLowerCase().includes(q) ||
        s.qualifications.toLowerCase().includes(q),
    );
  }
  return staff;
}

export async function createStaff(
  input: Partial<StaffMember>,
  actor: PublicUser,
): Promise<StaffMember> {
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('Staff name is required.');
  }
  if (!input.role || !VALID_ROLES.includes(input.role)) {
    throw new Error('Valid staff role is required.');
  }
  if (!input.departmentId) {
    throw new Error('Department assignment is required.');
  }
  const member: StaffMember = {
    id: makeId('STF'),
    name: input.name.trim(),
    role: input.role,
    departmentId: input.departmentId,
    qualifications: (input.qualifications || '').trim(),
    specialization: (input.specialization || '').trim(),
    phone: (input.phone || '').trim(),
    email: (input.email || '').trim(),
    schedule: (input.schedule || 'Mon–Fri · 09:00–17:00').trim(),
    employmentStatus:
      input.employmentStatus && VALID_STATUSES.includes(input.employmentStatus)
        ? input.employmentStatus
        : 'Active',
    joinedDate:
      input.joinedDate && /^\d{4}-\d{2}-\d{2}$/.test(input.joinedDate)
        ? input.joinedDate
        : new Date().toISOString().slice(0, 10),
  };

  return withStorageLock(() => {
    const list = readJson<StaffMember[]>('staff', []);
    list.push(member);
    writeJson('staff', list);
    logActivity(actor, 'Staff', 'Added staff member', `${member.id} · ${member.name} (${member.role})`);
    return member;
  });
}

export async function updateStaff(
  id: string,
  input: Partial<StaffMember>,
  actor: PublicUser,
): Promise<StaffMember> {
  return withStorageLock(() => {
    const list = readJson<StaffMember[]>('staff', []);
    const idx = list.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Staff member not found.');
    const existing = list[idx];
    const updated: StaffMember = {
      ...existing,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      role: input.role && VALID_ROLES.includes(input.role) ? input.role : existing.role,
      departmentId: input.departmentId ?? existing.departmentId,
      qualifications:
        input.qualifications !== undefined ? input.qualifications.trim() : existing.qualifications,
      specialization:
        input.specialization !== undefined ? input.specialization.trim() : existing.specialization,
      phone: input.phone !== undefined ? input.phone.trim() : existing.phone,
      email: input.email !== undefined ? input.email.trim() : existing.email,
      schedule: input.schedule !== undefined ? input.schedule.trim() : existing.schedule,
      employmentStatus:
        input.employmentStatus && VALID_STATUSES.includes(input.employmentStatus)
          ? input.employmentStatus
          : existing.employmentStatus,
    };
    list[idx] = updated;
    writeJson('staff', list);
    logActivity(actor, 'Staff', 'Updated staff profile', `${updated.id} · ${updated.name}`);
    return updated;
  });
}
