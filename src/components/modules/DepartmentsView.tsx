import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import type { Department, StaffMember, UserRole } from '../../../shared/types';
import { apiRequest } from '../../lib/api';
import {
  Button,
  Card,
  Field,
  Input,
  Modal,
  NoticeBanner,
  Select,
  StatusText,
  Textarea,
} from '../ui/Primitives';

interface EnrichedDept extends Department {
  headName: string | null;
  staffCount: number;
  appointmentCount: number;
  activeAdmissionCount: number;
}

const emptyDept: Partial<Department> = {
  name: '',
  code: '',
  headStaffId: '',
  phone: '',
  email: '',
  floor: 'Floor 1',
  description: '',
  status: 'Active',
};

export function DepartmentsView({ role }: { role: UserRole }) {
  const isAdmin = role === 'Administrator';
  const [departments, setDepartments] = useState<EnrichedDept[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Department>>(emptyDept);

  const loadData = useCallback(() => {
    Promise.all([
      apiRequest<{ departments: EnrichedDept[] }>('/api/departments'),
      apiRequest<{ staff: StaffMember[] }>('/api/staff'),
    ])
      .then(([d, s]) => {
        setDepartments(d.departments);
        setStaff(s.staff);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyDept);
    setModalOpen(true);
  }

  function openEdit(d: EnrichedDept) {
    setEditingId(d.id);
    setForm({ ...d });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload = { ...form, headStaffId: form.headStaffId || null };
      if (editingId) {
        await apiRequest(`/api/departments/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice({ type: 'success', message: 'Department updated.' });
      } else {
        await apiRequest('/api/departments', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice({ type: 'success', message: 'Department created.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Department Management</h2>
          <p className="text-xs text-[#596363] mt-1">
            Operational overview, department leads, contact lines, and assigned staff counts.
          </p>
        </div>
        {isAdmin && (
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            New Department
          </Button>
        )}
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {departments.map((d) => (
          <Card key={d.id} className="p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[#C26B27] font-medium">
                    {d.code} · {d.floor}
                  </p>
                  <h3 className="text-base font-semibold text-[#222A2A] mt-0.5">{d.name}</h3>
                </div>
                <StatusText label={d.status} tone={d.status === 'Active' ? 'teal' : 'neutral'} />
              </div>
              <p className="text-xs text-[#596363] mt-2 leading-relaxed">
                {d.description || 'No description provided.'}
              </p>

              <div className="mt-4 pt-3 border-t border-[#E5E3DC] space-y-1 text-xs">
                <p className="text-[#596363]">
                  Lead:{' '}
                  <span className="font-medium text-[#222A2A]">
                    {d.headName || 'Unassigned'}
                  </span>
                </p>
                <p className="text-[#596363] font-mono">
                  {d.phone || '—'} · {d.email || '—'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-[#596363]">
                <span>
                  <strong className="font-mono tabular-nums text-[#222A2A]">{d.staffCount}</strong>{' '}
                  staff
                </span>
                <span>
                  <strong className="font-mono tabular-nums text-[#0F766E]">
                    {d.appointmentCount}
                  </strong>{' '}
                  appts
                </span>
                <span>
                  <strong className="font-mono tabular-nums text-[#C26B27]">
                    {d.activeAdmissionCount}
                  </strong>{' '}
                  adm
                </span>
              </div>
              {isAdmin && (
                <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Department' : 'Create Department'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Department Name" required>
              <Input
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Code" required hint="2–4 letters/digits">
              <Input
                value={form.code || ''}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="GM"
                maxLength={4}
                required
              />
            </Field>
            <Field label="Department Head">
              <Select
                value={form.headStaffId || ''}
                onChange={(e) => setForm({ ...form, headStaffId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Floor">
              <Input
                value={form.floor || ''}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Status">
            <Select
              value={form.status || 'Active'}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as Department['status'] })
              }
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </Field>
          <Field label="Operational Description">
            <Textarea
              rows={2}
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Department
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
