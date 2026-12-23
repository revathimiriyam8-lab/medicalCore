import React, { useCallback, useEffect, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import type { HospitalSettings, PublicUser, UserRole } from '../../../shared/types';
import { apiRequest, downloadAuthenticatedFile } from '../../lib/api';
import {
  Button,
  Card,
  Field,
  Input,
  NoticeBanner,
  Select,
  StatusText,
  Textarea,
} from '../ui/Primitives';

export function SettingsView({ currentUser }: { currentUser: PublicUser }) {
  const [settings, setSettings] = useState<HospitalSettings | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(() => {
    Promise.all([
      apiRequest<{ settings: HospitalSettings }>('/api/settings'),
      apiRequest<{ users: PublicUser[] }>('/api/users'),
    ])
      .then(([s, u]) => {
        setSettings(s.settings);
        setUsers(u.users);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiRequest<{ settings: HospitalSettings }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setSettings(res.settings);
      setNotice({ type: 'success', message: 'Hospital settings saved.' });
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(
    id: string,
    updates: { role?: UserRole; status?: 'Active' | 'Inactive' },
  ) {
    setNotice(null);
    try {
      await apiRequest(`/api/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      setNotice({ type: 'success', message: 'User access updated.' });
      loadAll();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Update failed.' });
    }
  }

  async function handleBackup() {
    try {
      await downloadAuthenticatedFile('/api/backup', 'medicore-backup.json');
      setNotice({ type: 'success', message: 'JSON data backup downloaded.' });
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Backup failed.' });
    }
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
