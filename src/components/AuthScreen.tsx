import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AppModule, DemoAccountHint, PublicUser, UserRole } from '../../shared/types';
import { apiRequest, setSessionToken } from '../lib/api';
import { Button, Field, Input, NoticeBanner, SafeImage, Select } from './ui/Primitives';

interface AuthSuccess {
  user: PublicUser;
  token: string;
  allowedModules: AppModule[];
}

export function AuthScreen({
  initialMode = 'login',
  onBack,
  onAuthenticated,
}: {
  initialMode?: 'login' | 'register';
  onBack: () => void;
  onAuthenticated: (payload: AuthSuccess) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Receptionist');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountHint[]>([]);
  const [demoPassword, setDemoPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    apiRequest<{ accounts: DemoAccountHint[]; simulatorPassword: string }>(
      '/api/auth/demo-accounts',
    )
      .then((data) => {
        setDemoAccounts(data.accounts);
        setDemoPassword(data.simulatorPassword);
      })
      .catch(() => {
        // Optional hint list
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login' ? { email, password } : { name, email, password, role };
      const res = await apiRequest<AuthSuccess>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setSessionToken(res.token);
      onAuthenticated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(acc: DemoAccountHint) {
    setMode('login');
    setEmail(acc.email);
    setPassword(demoPassword);
    setError('');
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] grid grid-cols-1 lg:grid-cols-12">
      {/* Left panel: visual & simulator context */}
      <aside className="hidden lg:flex lg:col-span-5 relative bg-[#182020] text-[#FAF9F6] flex-col justify-between p-10 overflow-hidden">
        <SafeImage
          src="/src/assets/images/module_ward_interior_1797833913072.jpg"
          alt="Serene hospital interior"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
          fallbackTitle=""
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#182020] via-[#182020]/70 to-[#182020]/50" />

        <div className="relative z-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs text-[#D5DDDD] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to overview
          </button>
          <p
            className="mt-8 text-2xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            MediCore
          </p>
          <p className="text-sm text-[#CFD8D8] mt-2 leading-relaxed max-w-sm">
            Hospital Administration Simulator for classroom and operational walkthroughs.
          </p>
        </div>

        <div className="relative z-10 space-y-2 border-t border-white/15 pt-6">
          <p className="text-xs font-semibold text-[#E8A36D]">Fictional Environment Only</p>
          <p className="text-xs text-[#CFD8D8] leading-relaxed">
            All patient records, invoices, staff rosters, and stock batches are synthetic. Passwords
            are hashed with salted scrypt and stored locally in JSON files.
          </p>
        </div>
      </aside>

      {/* Right panel: form + demo selector */}
      <main className="lg:col-span-7 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="max-w-lg w-full mx-auto">
          <div className="lg:hidden mb-6">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs text-[#596363] hover:text-[#222A2A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to MediCore
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg w-fit mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#222A2A] shadow-xs'
                  : 'text-[#596363] hover:text-[#222A2A]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#222A2A] shadow-xs'
                  : 'text-[#596363] hover:text-[#222A2A]'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="text-2xl font-bold text-[#222A2A]">
            {mode === 'login' ? 'Sign in to MediCore' : 'Register a simulator account'}
          </h1>
          <p className="text-sm text-[#596363] mt-1">
            {mode === 'login'
              ? 'Use a registered account or choose one of the five fictional demonstration roles below.'
              : 'New accounts can choose any operational role. Administrator privileges are managed by existing admins.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <NoticeBanner type="error" message={error} onDismiss={() => setError('')} />}

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Full Name" required>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Ellis"
                    required
                  />
                </Field>
                <Field label="Role" required>
                  <Select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  >
                    <option value="Receptionist">Receptionist</option>
                    <option value="Doctor">Doctor</option>
                    <option value="Nurse">Nurse</option>
                    <option value="Billing Staff">Billing Staff</option>
                  </Select>
                </Field>
              </div>
            )}

            <Field label="Email Address" required>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@medicore.sim"
                autoComplete="email"
                required
              />
            </Field>

            <Field
              label="Password"
              required
              hint={mode === 'register' ? 'Minimum 8 characters.' : undefined}
            >
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
            </Field>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </Button>
          </form>

          {demoAccounts.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#E5E3DC]">
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <h2 className="text-xs font-semibold text-[#222A2A]">
                  Fictional Demonstration Accounts
                </h2>
                <span className="text-[11px] font-mono text-[#596363]">
                  Select to autofill credentials
                </span>
              </div>
              <div className="divide-y divide-[#E5E3DC] border border-[#E5E3DC] rounded-xl bg-white overflow-hidden">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemoAccount(acc)}
                    className="w-full px-4 py-2.5 text-left flex items-center justify-between gap-4 hover:bg-[#F3F1EC] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#222A2A]">
                        {acc.role}
                        <span className="font-normal text-[#596363] ml-2">· {acc.name}</span>
                      </p>
                      <p className="text-[11px] font-mono text-[#596363] truncate">{acc.email}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0F766E] whitespace-nowrap shrink-0">
                      Fill
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
