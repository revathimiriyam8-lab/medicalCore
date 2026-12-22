import fs from 'fs';
import path from 'path';
import { DATA_DIR, DATA_FILES, type DataFileKey } from '../config.ts';

// Strictly confine every JSON file operation inside DATA_DIR
function resolveSafeDataPath(filename: string): string {
  const safeName = path.basename(filename);
  const resolved = path.resolve(DATA_DIR, safeName);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path.');
  }
  return resolved;
}

export function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function dataFileExists(key: DataFileKey): boolean {
  ensureDataDir();
  return fs.existsSync(resolveSafeDataPath(DATA_FILES[key]));
}

export function readJson<T>(key: DataFileKey, fallback: T): T {
  ensureDataDir();
  const filePath = resolveSafeDataPath(DATA_FILES[key]);
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  if (!raw.trim()) {
    return fallback;
  }
  return JSON.parse(raw) as T;
}

export function writeJson<T>(key: DataFileKey, data: T): void {
  ensureDataDir();
  const filePath = resolveSafeDataPath(DATA_FILES[key]);
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  const content = JSON.stringify(data, null, 2);
  fs.writeFileSync(tempPath, content, 'utf-8');
  fs.renameSync(tempPath, filePath);
}

// Simple per-process async write serialization to prevent concurrent corruption
let writeChain: Promise<void> = Promise.resolve();

export async function withStorageLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const run = writeChain.then(() => fn());
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function exportAllDataSnapshot(): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    application: 'MediCore Hospital Administration Simulator',
    version: '1.0',
    collections: {} as Record<string, unknown>,
  };
  const collections = snapshot.collections as Record<string, unknown>;
  const keysToExport: DataFileKey[] = [
    'patients',
    'departments',
    'staff',
    'appointments',
    'wards',
    'beds',
    'admissions',
    'inventory',
    'stockTransactions',
    'invoices',
    'activities',
    'settings',
  ];
  for (const key of keysToExport) {
    collections[key] = readJson(key, []);
  }
  return snapshot;
}

export function restoreDataSnapshot(payload: unknown): { restoredKeys: string[] } {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid backup payload.');
  }
  const record = payload as { collections?: Record<string, unknown> };
  const collections = record.collections;
  if (!collections || typeof collections !== 'object') {
    throw new Error('Backup file is missing a collections object.');
  }

  const allowedArrayKeys: DataFileKey[] = [
    'patients',
    'departments',
    'staff',
    'appointments',
    'wards',
    'beds',
    'admissions',
    'inventory',
    'stockTransactions',
    'invoices',
    'activities',
  ];

  const restoredKeys: string[] = [];
  for (const key of allowedArrayKeys) {
    if (key in collections) {
      const value = collections[key];
      if (!Array.isArray(value)) {
        throw new Error(`Backup collection "${key}" must be an array.`);
      }
      writeJson(key, value);
      restoredKeys.push(key);
    }
  }

  if ('settings' in collections) {
    const value = collections.settings;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Backup collection "settings" must be an object.');
    }
    writeJson('settings', value);
    restoredKeys.push('settings');
  }

  if (restoredKeys.length === 0) {
    throw new Error('No recognized MediCore collections found in backup.');
  }

  return { restoredKeys };
}

export function makeId(prefix: string): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

// Neutralize CSV formula injection so exported spreadsheets stay safe
export function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (/[",]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
