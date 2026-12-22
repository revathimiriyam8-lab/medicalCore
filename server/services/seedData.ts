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
