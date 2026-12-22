import type { NextFunction, Request, Response } from 'express';
import type { PublicUser, UserRole } from '../../shared/types.ts';
import { SESSION_COOKIE_NAME } from '../config.ts';
import { getUserBySessionToken } from '../services/authService.ts';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
  sessionToken?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    result[key] = decodeURIComponent(value);
  }
  return result;
}

export function extractSessionToken(req: Request): { token: string | null; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function isSafeOriginOrHeader(req: Request): boolean {
  // Custom header check mitigates cross-site form/script requests
  if (req.headers['x-requested-with'] === 'MediCore') return true;
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === String(host).split(',')[0].trim();
    } catch {
      return false;
    }
  }
