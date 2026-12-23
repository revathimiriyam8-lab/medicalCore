import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import type { Department, StaffMember, UserRole } from '../../../shared/types';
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
} from '../ui/Primitives';

const emptyStaff: Partial<StaffMember> = {
  name: '',
  role: 'Doctor',
  departmentId: '',
  qualifications: '',
  specialization: '',
  phone: '',
  email: '',
  schedule: 'Mon–Fri · 09:00–17:00',
  employmentStatus: 'Active',
};

export function StaffView({ role }: { role: UserRole }) {
  const isAdmin = role === 'Administrator';
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<StaffMember>>(emptyStaff);

  const loadData = useCallback(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (roleFilter !== 'All') params.set('role', roleFilter);
    if (deptFilter !== 'All') params.set('departmentId', deptFilter);
    Promise.all([
      apiRequest<{ staff: StaffMember[] }>(`/api/staff?${params.toString()}`),
      apiRequest<{ departments: Department[] }>('/api/departments'),
    ])
      .then(([s, d]) => {
        setStaff(s.staff);
        setDepartments(d.departments);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, [query, roleFilter, deptFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 150);
    return () => clearTimeout(t);
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyStaff, departmentId: departments[0]?.id || '' });
    setModalOpen(true);
  }

  function openEdit(m: StaffMember) {
    setEditingId(m.id);
    setForm({ ...m });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await apiRequest(`/api/staff/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setNotice({ type: 'success', message: 'Staff profile updated.' });
      } else {
        await apiRequest('/api/staff', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setNotice({ type: 'success', message: 'Staff member added.' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    }
  }

  const deptName = (id: string) =>
    departments.find((d) => d.id === id)?.name || id;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Doctors & Staff Directory</h2>
          <p className="text-xs text-[#596363] mt-1">
            Qualifications, department assignments, schedules, and employment status.
          </p>
        </div>
        {isAdmin && (
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Staff Member
          </Button>
        )}
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      <Card>
        <div className="p-4 border-b border-[#E5E3DC] grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-6">
            <Search className="w-4 h-4 text-[#7E8787] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, specialization, or qualifications..."
              className="pl-9"
            />
          </div>
          <div className="md:col-span-3">
            <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="All">All Roles</option>
              <option value="Doctor">Doctor</option>
              <option value="Nurse">Nurse</option>
              <option value="Receptionist">Receptionist</option>
              <option value="Billing Staff">Billing Staff</option>
              <option value="Administrator">Administrator</option>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {staff.length === 0 ? (
          <EmptyState
            title="No staff profiles found"
            description="Try adjusting your search or role filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                  <th className="px-4 py-3 font-medium">Staff Member</th>
                  <th className="px-4 py-3 font-medium">Role & Dept</th>
                  <th className="px-4 py-3 font-medium">Qualifications</th>
                  <th className="px-4 py-3 font-medium">Schedule</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {isAdmin && <th className="px-4 py-3 font-medium text-right">Edit</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {staff.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#222A2A]">{m.name}</p>
                      <p className="text-xs font-mono text-[#596363]">{m.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-[#222A2A]">{m.role}</p>
                      <p className="text-xs text-[#596363]">{deptName(m.departmentId)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-[#222A2A]">{m.specialization || '—'}</p>
                      <p className="text-xs text-[#596363]">{m.qualifications || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#596363] whitespace-nowrap">
                      {m.schedule}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-mono text-[#222A2A]">{m.phone}</p>
                      <p className="text-xs text-[#596363]">{m.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={m.employmentStatus}
                        tone={
                          m.employmentStatus === 'Active'
                            ? 'teal'
                            : m.employmentStatus === 'On Leave'
                              ? 'orange'
                              : 'neutral'
                        }
                      />
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(m)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Staff Member' : 'Add Staff Member'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <Input
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Role" required>
              <Select
                value={form.role || 'Doctor'}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as StaffMember['role'] })
                }
              >
                <option value="Doctor">Doctor</option>
                <option value="Nurse">Nurse</option>
                <option value="Receptionist">Receptionist</option>
                <option value="Billing Staff">Billing Staff</option>
                <option value="Administrator">Administrator</option>
              </Select>
            </Field>
            <Field label="Department" required>
              <Select
                value={form.departmentId || ''}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                required
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Employment Status">
              <Select
                value={form.employmentStatus || 'Active'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    employmentStatus: e.target.value as StaffMember['employmentStatus'],
                  })
                }
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </Field>
            <Field label="Qualifications">
              <Input
                value={form.qualifications || ''}
                onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
              />
            </Field>
            <Field label="Specialization">
              <Input
                value={form.specialization || ''}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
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
          <Field label="Schedule">
            <Input
              value={form.schedule || ''}
              onChange={(e) => setForm({ ...form, schedule: e.target.value })}
              placeholder="Mon–Fri · 08:30–16:30"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
