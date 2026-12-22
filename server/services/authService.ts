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
  return users.map(toPublicUser);
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<{ user: PublicUser; token: string; expiresAt: string } | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const users = readJson<StoredUser[]>('users', []);
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || user.status !== 'Active') {
    return null;
  }
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    return null;
  }

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  await withStorageLock(() => {
    const sessions = readJson<SessionRecord[]>('sessions', []);
    const active = sessions.filter((s) => new Date(s.expiresAt).getTime() > now.getTime());
    active.push({
      tokenHash,
      userId: user.id,
      createdAt: now.toISOString(),
      expiresAt,
    });
    writeJson('sessions', active);
  });

  return { user: toPublicUser(user), token, expiresAt };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  departmentId?: string | null;
}): Promise<{ user: PublicUser; token: string; expiresAt: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 100) {
    throw new Error('Full name must be between 2 and 100 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please provide a valid email address.');
  }
  if (input.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  // Self-registration cannot grant Administrator privileges unless no users exist
  const allowedSelfRoles: UserRole[] = ['Receptionist', 'Doctor', 'Nurse', 'Billing Staff'];
  const users = readJson<StoredUser[]>('users', []);
  if (users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error('An account with that email already exists.');
  }
  const role: UserRole =
    users.length === 0
      ? 'Administrator'
      : allowedSelfRoles.includes(input.role)
        ? input.role
        : 'Receptionist';

  const { passwordHash, passwordSalt } = hashPasswordSync(input.password);
  const newUser: StoredUser = {
    id: makeId('USR'),
    name,
    email,
    role,
    departmentId: input.departmentId || null,
    status: 'Active',
