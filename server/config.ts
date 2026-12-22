import crypto from 'crypto';
import path from 'path';
import type { AppModule, UserRole } from '../shared/types.ts';

export const PORT = Number(process.env.PORT) || 3000;
export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const SESSION_COOKIE_NAME = 'medicore_sid';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// In-memory secret fallback if env var is absent (never stored in files)
export const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export const DEMO_PASSWORD =
  process.env.MEDICORE_DEMO_PASSWORD || 'MediCoreSim!2026';

export const ALL_ROLES: UserRole[] = [
  'Administrator',
  'Receptionist',
  'Doctor',
  'Nurse',
  'Billing Staff',
];

// Which modules each role may view inside the simulator
export const ROLE_MODULE_ACCESS: Record<UserRole, AppModule[]> = {
  Administrator: [
    'dashboard',
    'patients',
    'staff',
    'departments',
    'appointments',
    'admissions',
    'beds',
    'inventory',
    'billing',
    'reports',
    'settings',
  ],
  Receptionist: [
    'dashboard',
    'patients',
    'staff',
    'departments',
    'appointments',
    'admissions',
    'beds',
    'billing',
