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
