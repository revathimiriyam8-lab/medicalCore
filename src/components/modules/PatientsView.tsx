import React, { useCallback, useEffect, useState } from 'react';
import { Archive, ArchiveRestore, Eye, Pencil, Plus, Search } from 'lucide-react';
import type { Admission, Appointment, Invoice, Patient, UserRole } from '../../../shared/types';
import { apiRequest } from '../../lib/api';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  NoticeBanner,
  Select,
  StatusText,
  Textarea,
} from '../ui/Primitives';

interface PatientDetailPayload {
  patient: Patient;
  appointments: Appointment[];
  admissions: Admission[];
  invoices: Invoice[];
}

const emptyForm: Partial<Patient> = {
  name: '',
  dateOfBirth: '',
  gender: 'Female',
  phone: '',
  email: '',
  address: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  notes: '',
};

export function PatientsView({ role }: { role: UserRole }) {
  const canCreate = role === 'Administrator' || role === 'Receptionist';
  const canEdit = role !== 'Billing Staff';

  const [patients, setPatients] = useState<Patient[]>([]);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Patient>>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState<PatientDetailPayload | null>(null);

  const loadPatients = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (showArchived) params.set('archived', 'true');
    apiRequest<{ patients: Patient[] }>(`/api/patients?${params.toString()}`)
      .then((res) => setPatients(res.patients))
      .catch((err) => setNotice({ type: 'error', message: err.message }))
      .finally(() => setLoading(false));
  }, [query, showArchived]);

  useEffect(() => {
    const t = setTimeout(loadPatients, 160);
    return () => clearTimeout(t);
  }, [loadPatients]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(p: Patient) {
    setEditingId(p.id);
    setForm({ ...p });
    setModalOpen(true);
  }

  async function openDetail(id: string) {
    try {
      const data = await apiRequest<PatientDetailPayload>(`/api/patients/${id}`);
      setDetail(data);
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Load failed.' });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      if (editingId) {
        await apiRequest(`/api/patients/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setNotice({ type: 'success', message: 'Patient record updated.' });
      } else {
        await apiRequest('/api/patients', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setNotice({ type: 'success', message: 'New fictional patient registered.' });
      }
      setModalOpen(false);
      loadPatients();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleArchive(p: Patient) {
    try {
      await apiRequest(`/api/patients/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ archived: !p.archived }),
      });
      setNotice({
        type: 'success',
        message: p.archived ? `${p.name} restored.` : `${p.name} archived.`,
      });
      loadPatients();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Action failed.' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Patient Management</h2>
          <p className="text-xs text-[#596363] mt-1">
            Simulator registry — enter fictional demonstration data only.
          </p>
        </div>
        {canCreate && (
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Register Patient
          </Button>
        )}
      </div>

      {notice && (
        <NoticeBanner
          type={notice.type}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      )}

      <Card>
        <div className="p-4 border-b border-[#E5E3DC] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#7E8787] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ID, name, phone, or email..."
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                !showArchived ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
              }`}
            >
              Active Only
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                showArchived ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
              }`}
            >
              Include Archived
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[#596363] text-center">Loading patient records...</div>
        ) : patients.length === 0 ? (
          <EmptyState
            title="No matching patient records"
            description="Adjust your search filter or register a new fictional patient profile."
            action={
              canCreate ? (
                <Button variant="primary" size="sm" onClick={openCreate}>
                  Register First Patient
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                  <th className="px-4 py-3 font-medium">Patient ID</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">DOB</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-mono text-xs text-[#596363]">{p.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#222A2A]">{p.name}</p>
                      <p className="text-xs text-[#596363]">{p.gender}</p>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-[#596363]">
                      {p.dateOfBirth}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-[#222A2A] font-mono tabular-nums">{p.phone}</p>
                      <p className="text-xs text-[#596363]">{p.email || '—'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-[#596363]">
                      {p.registrationDate}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={p.archived ? 'Archived' : 'Active'}
                        tone={p.archived ? 'neutral' : 'teal'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDetail(p.id)}
                          aria-label={`View ${p.name}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          History
                        </Button>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(p)}
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {canCreate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleArchive(p)}
                            aria-label={p.archived ? 'Restore patient' : 'Archive patient'}
                          >
                            {p.archived ? (
                              <ArchiveRestore className="w-3.5 h-3.5 text-[#0F766E]" />
                            ) : (
                              <Archive className="w-3.5 h-3.5 text-[#A6581D]" />
                            )}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Register / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Patient Record' : 'Register Fictional Patient'}
        subtitle="Use synthetic training data only — never real patient details."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <Input
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Date of Birth" required>
              <Input
                type="date"
                value={form.dateOfBirth || ''}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                required
              />
            </Field>
            <Field label="Gender">
              <Select
                value={form.gender || 'Female'}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as Patient['gender'] })
                }
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </Select>
            </Field>
            <Field label="Phone Number" required>
              <Input
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="555-0199"
                required
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="patient@example.sim"
              />
            </Field>
            <Field label="Emergency Contact Name">
              <Input
                value={form.emergencyContactName || ''}
                onChange={(e) =>
                  setForm({ ...form, emergencyContactName: e.target.value })
                }
              />
            </Field>
            <Field label="Emergency Contact Phone">
              <Input
                value={form.emergencyContactPhone || ''}
                onChange={(e) =>
                  setForm({ ...form, emergencyContactPhone: e.target.value })
                }
              />
            </Field>
            <Field label="Address">
              <Input
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Administrative Notes">
            <Textarea
              rows={2}
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Communication preferences or intake notes (no clinical info)."
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Register Patient'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Patient Profile & Administrative History Modal */}
      <Modal
        open={Boolean(detail)}
        title={detail ? `${detail.patient.name} (${detail.patient.id})` : ''}
        subtitle="Fictional patient profile and administrative history"
        onClose={() => setDetail(null)}
        maxWidth="max-w-2xl"
      >
        {detail && (
          <div className="space-y-6 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-5 border-b border-[#E5E3DC]">
              <div>
                <p className="text-xs text-[#596363]">Date of Birth</p>
                <p className="font-mono text-xs mt-0.5">{detail.patient.dateOfBirth}</p>
              </div>
              <div>
                <p className="text-xs text-[#596363]">Phone</p>
                <p className="font-mono text-xs mt-0.5">{detail.patient.phone}</p>
              </div>
              <div>
                <p className="text-xs text-[#596363]">Email</p>
                <p className="text-xs mt-0.5">{detail.patient.email || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-[#596363]">Address</p>
                <p className="text-xs mt-0.5">{detail.patient.address || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#596363]">Emergency Contact</p>
                <p className="text-xs mt-0.5">
                  {detail.patient.emergencyContactName || '—'}
                  {detail.patient.emergencyContactPhone
                    ? ` · ${detail.patient.emergencyContactPhone}`
                    : ''}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#222A2A] mb-2">
                Appointments ({detail.appointments.length})
              </h4>
              {detail.appointments.length === 0 ? (
                <p className="text-xs text-[#596363]">No appointments recorded.</p>
              ) : (
                <div className="divide-y divide-[#E5E3DC] border border-[#E5E3DC] rounded-lg">
                  {detail.appointments.map((a) => (
                    <div key={a.id} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums">
                        {a.date} {a.time} · {a.type}
                      </span>
                      <StatusText label={a.status} tone={a.status === 'Cancelled' ? 'red' : 'teal'} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#222A2A] mb-2">
                Admissions ({detail.admissions.length})
              </h4>
              {detail.admissions.length === 0 ? (
                <p className="text-xs text-[#596363]">No admission records.</p>
              ) : (
                <div className="divide-y divide-[#E5E3DC] border border-[#E5E3DC] rounded-lg">
                  {detail.admissions.map((adm) => (
                    <div key={adm.id} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span>
                        <span className="font-mono">{adm.id}</span> · {adm.admissionDate} →{' '}
                        {adm.dischargeDate || adm.expectedDischargeDate}
                      </span>
                      <StatusText
                        label={adm.status}
                        tone={adm.status === 'Discharged' ? 'neutral' : 'orange'}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#222A2A] mb-2">
                Billing Statements ({detail.invoices.length})
              </h4>
              {detail.invoices.length === 0 ? (
                <p className="text-xs text-[#596363]">No invoices recorded.</p>
              ) : (
                <div className="divide-y divide-[#E5E3DC] border border-[#E5E3DC] rounded-lg">
                  {detail.invoices.map((inv) => (
                    <div key={inv.id} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span>
                        <span className="font-mono">{inv.id}</span> · {inv.serviceRef}
                      </span>
                      <span className="font-mono tabular-nums">
                        ${inv.totalAmount.toFixed(2)} ({inv.status})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
