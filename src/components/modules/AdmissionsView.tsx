import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  Admission,
  Bed,
  Department,
  Patient,
  StaffMember,
  UserRole,
  Ward,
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

interface EnrichedAdmission extends Admission {
  patientName: string;
  departmentName: string;
  wardName: string;
  bedLabel: string;
  doctorName: string | null;
}

interface WardWithBeds extends Ward {
  departmentName: string;
  beds: Array<Bed & { patientName: string | null }>;
}

export function AdmissionsView({ role }: { role: UserRole }) {
  const canAdmit = role === 'Administrator' || role === 'Receptionist' || role === 'Nurse' || role === 'Doctor';
  const canDischarge = role === 'Administrator' || role === 'Nurse' || role === 'Doctor';

  const [admissions, setAdmissions] = useState<EnrichedAdmission[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<StaffMember[]>([]);
  const [wards, setWards] = useState<WardWithBeds[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');

  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    patientId: '',
    departmentId: '',
    bedId: '',
    admittingDoctorId: '',
    admissionDate: new Date().toISOString().slice(0, 10),
    expectedDischargeDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    reason: 'Administrative Stay (Simulated)',
    notes: '',
  });

  const loadAll = useCallback(() => {
    const params = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
    Promise.all([
      apiRequest<{ admissions: EnrichedAdmission[] }>(`/api/admissions${params}`),
      apiRequest<{ patients: Patient[] }>('/api/patients'),
      apiRequest<{ departments: Department[] }>('/api/departments'),
      apiRequest<{ staff: StaffMember[] }>('/api/staff?role=Doctor'),
      apiRequest<{ wards: WardWithBeds[] }>('/api/beds'),
    ])
      .then(([a, p, d, s, b]) => {
        setAdmissions(a.admissions);
        setPatients(p.patients);
        setDepartments(d.departments);
        setDoctors(s.staff);
        setWards(b.wards);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const availableBeds = wards.flatMap((w) =>
    w.beds
      .filter((b) => b.status === 'Available')
      .map((b) => ({ ...b, wardName: w.name })),
  );

  function openAdmit() {
    setFormError('');
    setForm({
