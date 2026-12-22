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
  } else {
    cookieAttrs.push('SameSite=Strict');
  }
  res.setHeader('Set-Cookie', cookieAttrs.join('; '));
}

router.get('/demo-accounts', (_req, res) => {
  res.json({
    accounts: getDemoAccountHints(),
    // Clearly labeled educational simulator credential for the 5 fictional roles
    simulatorPassword: getSimulatorDemoPassword(),
  });
});

router.get('/me', (req, res) => {
  const { token } = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }
  const user = getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired.' });
    return;
  }
  res.json({
    user,
    allowedModules: ROLE_MODULE_ACCESS[user.role],
  });
});

router.post('/login', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const result = await authenticateUser(email, password);
    if (!result) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    setSessionCookie(req, res, result.token);
    res.json({
      user: result.user,
      token: result.token,
      expiresAt: result.expiresAt,
      allowedModules: ROLE_MODULE_ACCESS[result.user.role],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to sign in.';
    res.status(500).json({ error: msg });
  }
});

router.post('/register', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name : '';
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = (typeof req.body?.role === 'string'
      ? req.body.role
      : 'Receptionist') as UserRole;
    const result = await registerUser({ name, email, password, role });
    setSessionCookie(req, res, result.token);
    res.status(201).json({
      user: result.user,
      token: result.token,
      expiresAt: result.expiresAt,
      allowedModules: ROLE_MODULE_ACCESS[result.user.role],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Registration failed.';
    res.status(400).json({ error: msg });
  }
});

router.post('/logout', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.sessionToken) {
    await revokeSessionToken(req.sessionToken);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

export default router;
