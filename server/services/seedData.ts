import crypto from 'crypto';
import type {
  ActivityLog,
  Admission,
  Appointment,
  Bed,
  Department,
  HospitalSettings,
  InventoryItem,
  Invoice,
  Patient,
  StaffMember,
  StockTransaction,
  StoredUser,
  Ward,
} from '../../shared/types.ts';
import { DEMO_PASSWORD } from '../config.ts';
import { dataFileExists, writeJson } from './storage.ts';

function dateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function hashPasswordSync(password: string, salt?: string): {
  passwordHash: string;
  passwordSalt: string;
} {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { passwordHash: derived, passwordSalt: actualSalt };
}

export function ensureSeedData(): void {
  const today = dateOffset(0);

  if (!dataFileExists('departments')) {
    const departments: Department[] = [
      {
        id: 'DEPT-GEN',
        name: 'General Medicine',
        code: 'GM',
        headStaffId: 'STF-1001',
        phone: '555-0101',
        email: 'general.med@medicore.sim',
        floor: 'Floor 2',
        description: 'Outpatient administrative intake, general checkups, and internal ward coordination.',
        status: 'Active',
        createdAt: dateOffset(-180),
      },
      {
        id: 'DEPT-CAR',
        name: 'Cardiology Admin',
        code: 'CR',
        headStaffId: 'STF-1002',
        phone: '555-0102',
        email: 'cardiology@medicore.sim',
        floor: 'Floor 3',
        description: 'Non-clinical scheduling and ward logistics for cardiac service simulation.',
        status: 'Active',
        createdAt: dateOffset(-180),
      },
      {
        id: 'DEPT-ORT',
        name: 'Orthopedics & Mobility',
        code: 'OR',
        headStaffId: 'STF-1003',
        phone: '555-0103',
        email: 'orthopedics@medicore.sim',
        floor: 'Floor 3',
        description: 'Mobility clinic scheduling, follow-up coordination, and post-stay administration.',
        status: 'Active',
        createdAt: dateOffset(-150),
      },
      {
        id: 'DEPT-PED',
        name: 'Family & Pediatrics',
        code: 'FP',
        headStaffId: 'STF-1004',
        phone: '555-0104',
        email: 'family@medicore.sim',
        floor: 'Floor 1',
        description: 'Family appointments, routine administrative registrations, and community desk.',
        status: 'Active',
        createdAt: dateOffset(-150),
      },
      {
        id: 'DEPT-ADM',
        name: 'Operations & Billing',
        code: 'OB',
        headStaffId: 'STF-1008',
        phone: '555-0105',
        email: 'ops@medicore.sim',
        floor: 'Floor 1',
        description: 'Central hospital administration, patient accounts, invoicing, and stock control.',
        status: 'Active',
        createdAt: dateOffset(-180),
      },
    ];
    writeJson('departments', departments);
  }

  if (!dataFileExists('staff')) {
    const staff: StaffMember[] = [
      {
        id: 'STF-1001',
        name: 'Dr. Amara Okafor',
        role: 'Doctor',
        departmentId: 'DEPT-GEN',
        qualifications: 'MD, MHA (Fictional)',
        specialization: 'Internal Medicine Operations',
        phone: '555-0201',
        email: 'a.okafor@medicore.sim',
        schedule: 'Mon–Fri · 08:30–16:30',
        employmentStatus: 'Active',
        joinedDate: '2022-03-14',
      },
      {
        id: 'STF-1002',
        name: 'Dr. Henrik Lindholm',
        role: 'Doctor',
        departmentId: 'DEPT-CAR',
        qualifications: 'MD, FACC (Fictional)',
        specialization: 'Cardiology Clinic Lead',
        phone: '555-0202',
        email: 'h.lindholm@medicore.sim',
        schedule: 'Mon–Thu · 09:00–17:00',
        employmentStatus: 'Active',
        joinedDate: '2021-09-01',
      },
      {
        id: 'STF-1003',
        name: 'Dr. Priya Nair',
        role: 'Doctor',
        departmentId: 'DEPT-ORT',
        qualifications: 'MBBS, MS Ortho (Fictional)',
        specialization: 'Orthopedic Scheduling',
        phone: '555-0203',
        email: 'p.nair@medicore.sim',
        schedule: 'Tue–Sat · 08:00–16:00',
        employmentStatus: 'Active',
        joinedDate: '2023-01-10',
      },
      {
        id: 'STF-1004',
        name: 'Dr. Mateo Alvarez',
        role: 'Doctor',
        departmentId: 'DEPT-PED',
        qualifications: 'MD, Pediatrics (Fictional)',
        specialization: 'Family Care Administration',
        phone: '555-0204',
        email: 'm.alvarez@medicore.sim',
        schedule: 'Mon–Fri · 09:00–17:00',
        employmentStatus: 'Active',
        joinedDate: '2022-07-18',
      },
      {
        id: 'STF-1005',
        name: 'Elena Rostova',
        role: 'Nurse',
        departmentId: 'DEPT-GEN',
        qualifications: 'BSN, RN (Fictional)',
        specialization: 'Inpatient Bed Coordinator',
        phone: '555-0205',
        email: 'e.rostova@medicore.sim',
        schedule: 'Shift A · 07:00–15:00',
        employmentStatus: 'Active',
        joinedDate: '2023-04-02',
      },
      {
        id: 'STF-1006',
        name: 'Samuel Boateng',
        role: 'Nurse',
        departmentId: 'DEPT-CAR',
        qualifications: 'RN, Ward Lead (Fictional)',
        specialization: 'Observation Ward Logistics',
        phone: '555-0206',
        email: 's.boateng@medicore.sim',
        schedule: 'Shift B · 15:00–23:00',
        employmentStatus: 'Active',
        joinedDate: '2022-11-20',
      },
      {
        id: 'STF-1007',
        name: 'Maya Chen',
        role: 'Receptionist',
        departmentId: 'DEPT-ADM',
        qualifications: 'BA Healthcare Admin (Fictional)',
        specialization: 'Front Desk & Scheduling',
        phone: '555-0207',
        email: 'm.chen@medicore.sim',
        schedule: 'Mon–Fri · 08:00–16:00',
        employmentStatus: 'Active',
        joinedDate: '2024-02-05',
      },
      {
        id: 'STF-1008',
        name: 'David Morales',
        role: 'Administrator',
        departmentId: 'DEPT-ADM',
        qualifications: 'MBA, Hospital Ops (Fictional)',
        specialization: 'Director of Simulation Ops',
        phone: '555-0208',
        email: 'd.morales@medicore.sim',
        schedule: 'Mon–Fri · 08:30–17:30',
        employmentStatus: 'Active',
        joinedDate: '2020-06-15',
      },
      {
        id: 'STF-1009',
        name: 'Nadia Haddad',
        role: 'Billing Staff',
