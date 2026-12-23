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
