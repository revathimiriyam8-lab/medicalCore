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
