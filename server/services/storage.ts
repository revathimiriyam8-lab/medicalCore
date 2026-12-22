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
