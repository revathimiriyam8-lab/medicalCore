import type { ActivityLog, PublicUser } from '../../shared/types.ts';
import { makeId, readJson, writeJson } from './storage.ts';

export function logActivity(
  actor: PublicUser,
  module: string,
  action: string,
  detail: string,
): void {
  const logs = readJson<ActivityLog[]>('activities', []);
  logs.unshift({
    id: makeId('ACT'),
    timestamp: new Date().toISOString(),
