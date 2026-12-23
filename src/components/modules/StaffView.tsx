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
