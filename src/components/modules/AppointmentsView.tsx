import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, List, Plus } from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  Department,
  Patient,
  StaffMember,
  UserRole,
} from '../../../shared/types';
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

interface EnrichedAppointment extends Appointment {
  patientName: string;
  doctorName: string;
  departmentName: string;
}

export function AppointmentsView({ role }: { role: UserRole }) {
  const canSchedule = role === 'Administrator' || role === 'Receptionist' || role === 'Doctor';

  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    patientId: '',
    doctorId: '',
    departmentId: '',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    durationMinutes: 30,
    type: 'Consultation' as Appointment['type'],
    notes: '',
  });

  const loadAll = useCallback(() => {
    const params = new URLSearchParams();
    if (statusFilter !== 'All') params.set('status', statusFilter);
    Promise.all([
      apiRequest<{ appointments: EnrichedAppointment[] }>(`/api/appointments?${params.toString()}`),
      apiRequest<{ patients: Patient[] }>('/api/patients'),
      apiRequest<{ staff: StaffMember[] }>('/api/staff?role=Doctor'),
      apiRequest<{ departments: Department[] }>('/api/departments'),
    ])
      .then(([a, p, s, d]) => {
        setAppointments(a.appointments);
        setPatients(p.patients);
        setStaff(s.staff);
        setDepartments(d.departments);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openModal() {
    const firstDoctor = staff[0];
    setFormError('');
    setForm({
      patientId: patients[0]?.id || '',
      doctorId: firstDoctor?.id || '',
      departmentId: firstDoctor?.departmentId || departments[0]?.id || '',
      date: new Date().toISOString().slice(0, 10),
      time: '10:00',
      durationMinutes: 30,
      type: 'Consultation',
      notes: '',
    });
    setModalOpen(true);
  }

  async function handleSchedule(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      await apiRequest('/api/appointments', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      setNotice({ type: 'success', message: 'Appointment scheduled without conflicts.' });
      loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to schedule appointment.');
    }
  }

  async function updateStatus(id: string, status: AppointmentStatus) {
    setNotice(null);
    try {
      await apiRequest(`/api/appointments/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setNotice({ type: 'success', message: `Appointment updated to ${status}.` });
      loadAll();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Update failed.' });
    }
  }

  const calendarDays = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const startOffset = first.getDay();
    const cells: Array<{ date: string | null; day: number | null; items: EnrichedAppointment[] }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ date: null, day: null, items: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        date: dateStr,
        day: d,
        items: appointments.filter((a) => a.date === dateStr),
      });
    }
    return cells;
  }, [selectedMonth, appointments]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Appointment Management</h2>
          <p className="text-xs text-[#596363] mt-1">
            Calendar and list scheduling with automatic doctor time-slot conflict validation.
          </p>
        </div>
        {canSchedule && (
          <Button variant="primary" onClick={openModal}>
            <Plus className="w-4 h-4" />
            Schedule Appointment
          </Button>
        )}
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      <Card>
        <div className="p-4 border-b border-[#E5E3DC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'calendar' ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
              }`}
