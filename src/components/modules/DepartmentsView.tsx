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
