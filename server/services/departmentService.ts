import type {
  Admission,
  Appointment,
  Department,
  PublicUser,
  StaffMember,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

export function listDepartmentsWithOverview(): Array<
  Department & {
    headName: string | null;
    staffCount: number;
    appointmentCount: number;
    activeAdmissionCount: number;
  }
> {
  const departments = readJson<Department[]>('departments', []);
  const staff = readJson<StaffMember[]>('staff', []);
  const appointments = readJson<Appointment[]>('appointments', []);
  const admissions = readJson<Admission[]>('admissions', []);

  return departments.map((dept) => {
    const head = staff.find((s) => s.id === dept.headStaffId);
    return {
      ...dept,
      headName: head ? head.name : null,
      staffCount: staff.filter((s) => s.departmentId === dept.id).length,
      appointmentCount: appointments.filter(
        (a) => a.departmentId === dept.id && a.status !== 'Cancelled',
      ).length,
      activeAdmissionCount: admissions.filter(
        (a) => a.departmentId === dept.id && a.status !== 'Discharged',
      ).length,
    };
  });
}

export async function createDepartment(
  input: Partial<Department>,
  actor: PublicUser,
): Promise<Department> {
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('Department name is required.');
  }
  const code = (input.code || input.name.trim().slice(0, 2)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (!code) {
    throw new Error('Department code must contain letters or digits.');
  }
  const dept: Department = {
