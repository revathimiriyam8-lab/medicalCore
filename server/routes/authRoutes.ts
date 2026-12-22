import { type Request, type Response, Router } from 'express';
import type { UserRole } from '../../shared/types.ts';
import {
  ROLE_MODULE_ACCESS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from '../config.ts';
import {
  type AuthenticatedRequest,
  extractSessionToken,
  requireAuth,
} from '../middleware/auth.ts';
import {
  authenticateUser,
  getDemoAccountHints,
  getSimulatorDemoPassword,
  getUserBySessionToken,
  registerUser,
  revokeSessionToken,
} from '../services/authService.ts';

const router = Router();

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieAttrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isSecure) {
    cookieAttrs.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    cookieAttrs.push('SameSite=Strict');
  }
  res.setHeader('Set-Cookie', cookieAttrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieAttrs = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isSecure) {
    cookieAttrs.push('SameSite=None', 'Secure', 'Partitioned');
