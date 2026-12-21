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
    id: makeId('DEPT'),
    name: input.name.trim(),
    code,
    headStaffId: input.headStaffId || null,
    phone: (input.phone || '').trim(),
    email: (input.email || '').trim(),
    floor: (input.floor || 'Floor 1').trim(),
    description: (input.description || '').trim(),
    status: input.status === 'Inactive' ? 'Inactive' : 'Active',
    createdAt: new Date().toISOString().slice(0, 10),
  };

  return withStorageLock(() => {
    const list = readJson<Department[]>('departments', []);
    list.push(dept);
    writeJson('departments', list);
    logActivity(actor, 'Departments', 'Created department', `${dept.name} (${dept.code})`);
    return dept;
  });
}

export async function updateDepartment(
  id: string,
  input: Partial<Department>,
  actor: PublicUser,
): Promise<Department> {
  return withStorageLock(() => {
    const list = readJson<Department[]>('departments', []);
    const idx = list.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Department not found.');
    const existing = list[idx];
    const updated: Department = {
      ...existing,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      code:
        input.code !== undefined
          ? input.code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || existing.code
          : existing.code,
      headStaffId: input.headStaffId !== undefined ? input.headStaffId : existing.headStaffId,
      phone: input.phone !== undefined ? input.phone.trim() : existing.phone,
      email: input.email !== undefined ? input.email.trim() : existing.email,
      floor: input.floor !== undefined ? input.floor.trim() : existing.floor,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      status: input.status === 'Inactive' ? 'Inactive' : input.status === 'Active' ? 'Active' : existing.status,
    };
    list[idx] = updated;
    writeJson('departments', list);
    logActivity(actor, 'Departments', 'Updated department', `${updated.name}`);
    return updated;
  });
}
