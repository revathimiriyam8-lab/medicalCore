import crypto from 'crypto';
import type {
  DemoAccountHint,
  PublicUser,
  SessionRecord,
  StoredUser,
  UserRole,
} from '../../shared/types.ts';
import { DEMO_PASSWORD, SESSION_TTL_MS } from '../config.ts';
import { hashPasswordSync } from './seedData.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    departmentId: user.departmentId,
    status: user.status,
    createdAt: user.createdAt,
  };
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function getDemoAccountHints(): DemoAccountHint[] {
  return [
    {
      email: 'admin@medicore.sim',
      role: 'Administrator',
      name: 'David Morales',
      description: 'Full access across all 11 modules, users, and backups.',
    },
    {
      email: 'reception@medicore.sim',
      role: 'Receptionist',
      name: 'Maya Chen',
      description: 'Patients, appointment scheduling, and front-desk workflows.',
    },
    {
      email: 'doctor@medicore.sim',
      role: 'Doctor',
      name: 'Dr. Amara Okafor',
      description: 'Assigned schedule, patient profiles, admissions, and wards.',
    },
    {
      email: 'nurse@medicore.sim',
      role: 'Nurse',
      name: 'Elena Rostova',
      description: 'Beds, wards, admissions, discharge prep, and stock control.',
    },
    {
      email: 'billing@medicore.sim',
      role: 'Billing Staff',
      name: 'Nadia Haddad',
      description: 'Invoices, payment recording, printable statements, and reports.',
    },
  ];
}

export function getSimulatorDemoPassword(): string {
  return DEMO_PASSWORD;
}

export function listUsers(): PublicUser[] {
  const users = readJson<StoredUser[]>('users', []);
