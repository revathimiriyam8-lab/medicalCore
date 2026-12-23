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
      const res = await apiRequest<{ restoredKeys: string[] }>('/api/restore', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      setNotice({
        type: 'success',
        message: `Backup restored (${res.restoredKeys.join(', ')}).`,
      });
      loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Invalid backup file.',
      });
    } finally {
      e.target.value = '';
    }
  }

  if (!settings) {
    return <div className="p-10 text-center text-sm text-[#596363]">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#222A2A]">Settings & Administration</h2>
        <p className="text-xs text-[#596363] mt-1">
          Hospital profile, scheduling rules, billing defaults, user access, and JSON data backup.
        </p>
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      {/* Profile, Scheduling, and Billing Settings */}
      <form onSubmit={saveSettings}>
        <Card className="p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-[#222A2A]">Hospital Profile</h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Hospital Name">
                <Input
                  value={settings.hospitalName}
                  onChange={(e) => setSettings({ ...settings, hospitalName: e.target.value })}
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                />
              </Field>
              <Field label="Timezone">
                <Input
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address">
                  <Input
                    value={settings.address}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E5E3DC]">
            <h3 className="text-sm font-semibold text-[#222A2A]">Appointment Rules</h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Default Slot (minutes)">
                <Input
                  type="number"
                  min={15}
                  max={120}
                  value={settings.appointmentSlotMinutes}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      appointmentSlotMinutes: Number(e.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Workday Start">
                <Input
                  type="time"
                  value={settings.workdayStart}
                  onChange={(e) => setSettings({ ...settings, workdayStart: e.target.value })}
                />
              </Field>
              <Field label="Workday End">
                <Input
                  type="time"
                  value={settings.workdayEnd}
                  onChange={(e) => setSettings({ ...settings, workdayEnd: e.target.value })}
                />
              </Field>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E5E3DC]">
            <h3 className="text-sm font-semibold text-[#222A2A]">Billing Defaults</h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Field label="Currency Symbol">
                <Input
                  value={settings.currencySymbol}
                  maxLength={4}
                  onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                />
              </Field>
              <Field label="Tax Rate (%)">
                <Input
                  type="number"
                  min={0}
                  max={30}
                  step="0.5"
                  value={settings.taxRatePercent}
                  onChange={(e) =>
                    setSettings({ ...settings, taxRatePercent: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Invoice Prefix">
                <Input
                  value={settings.invoicePrefix}
                  onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                />
              </Field>
              <Field label="Payment Terms (days)">
                <Input
                  type="number"
                  min={0}
                  max={120}
                  value={settings.paymentTermsDays}
                  onChange={(e) =>
                    setSettings({ ...settings, paymentTermsDays: Number(e.target.value) })
                  }
                />
              </Field>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E5E3DC]">
            <Field label="Simulator Notice">
              <Textarea
                rows={2}
                value={settings.simulatorNotice}
                onChange={(e) => setSettings({ ...settings, simulatorNotice: e.target.value })}
              />
            </Field>
          </div>

          <div className="flex justify-end">
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </Card>
      </form>

      {/* User & Role Management */}
      <Card>
        <div className="px-6 py-4 border-b border-[#E5E3DC]">
          <h3 className="text-sm font-semibold text-[#222A2A]">User & Role Management</h3>
          <p className="text-xs text-[#596363] mt-0.5">
            Control simulator role assignments and active account status.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                <th className="px-6 py-3 font-medium">User</th>
                <th className="px-6 py-3 font-medium">Email</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E3DC]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#FAF9F6]">
                  <td className="px-6 py-3 font-medium text-[#222A2A]">{u.name}</td>
                  <td className="px-6 py-3 font-mono text-xs text-[#596363]">{u.email}</td>
                  <td className="px-6 py-3">
                    <Select
                      value={u.role}
                      disabled={u.id === currentUser.id}
                      onChange={(e) =>
                        updateUser(u.id, { role: e.target.value as UserRole })
                      }
                      className="w-40 py-1 px-2 text-xs"
                    >
                      <option value="Administrator">Administrator</option>
                      <option value="Receptionist">Receptionist</option>
                      <option value="Doctor">Doctor</option>
                      <option value="Nurse">Nurse</option>
                      <option value="Billing Staff">Billing Staff</option>
                    </Select>
                  </td>
                  <td className="px-6 py-3">
                    <StatusText
                      label={u.status}
                      tone={u.status === 'Active' ? 'teal' : 'neutral'}
                    />
                  </td>
                  <td className="px-6 py-3 text-right">
                    {u.id !== currentUser.id ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          updateUser(u.id, {
                            status: u.status === 'Active' ? 'Inactive' : 'Active',
                          })
                        }
                      >
                        {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </Button>
                    ) : (
                      <span className="text-xs text-[#596363]">Current user</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Data Backup & Restore */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#222A2A]">Data Backup & Restore</h3>
          <p className="text-xs text-[#596363] mt-1">
            Download a full JSON snapshot of simulation collections or restore from a saved backup.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={handleBackup}>
            <Download className="w-4 h-4" />
            Download Backup
          </Button>
          <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#0F766E] text-white hover:bg-[#115E59] cursor-pointer transition-colors whitespace-nowrap">
            <Upload className="w-4 h-4" />
            Restore JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFile}
              className="hidden"
            />
          </label>
        </div>
      </Card>
    </div>
  );
}
