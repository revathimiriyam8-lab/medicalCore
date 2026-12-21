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
    userName: actor.name,
    userRole: actor.role,
    module,
    action,
    detail,
  });
  writeJson('activities', logs.slice(0, 120));
}

export function listRecentActivities(limit = 12): ActivityLog[] {
  const logs = readJson<ActivityLog[]>('activities', []);
  return logs.slice(0, limit);
}
