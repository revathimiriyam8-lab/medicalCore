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
