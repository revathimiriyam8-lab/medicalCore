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
      patientId: patients[0]?.id || '',
      departmentId: departments[0]?.id || '',
      bedId: availableBeds[0]?.id || '',
      admittingDoctorId: doctors[0]?.id || '',
      admissionDate: new Date().toISOString().slice(0, 10),
      expectedDischargeDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      reason: 'Administrative Stay (Simulated)',
      notes: '',
    });
    setModalOpen(true);
  }

  async function handleAdmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      await apiRequest('/api/admissions', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      setNotice({ type: 'success', message: 'Patient admitted and bed assigned.' });
      loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to admit patient.');
    }
  }

  async function handleStatusChange(adm: EnrichedAdmission, nextStatus: Admission['status']) {
    setNotice(null);
    try {
      await apiRequest(`/api/admissions/${adm.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice({
        type: 'success',
        message:
          nextStatus === 'Discharged'
            ? `${adm.patientName} discharged and bed ${adm.bedLabel} released.`
            : `${adm.id} updated to ${nextStatus}.`,
      });
      loadAll();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Update failed.' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Admission & Discharge</h2>
          <p className="text-xs text-[#596363] mt-1">
            Administrative stay tracking linked atomically to bed availability ({availableBeds.length} beds open).
          </p>
        </div>
        {canAdmit && (
          <Button variant="primary" onClick={openAdmit}>
            <Plus className="w-4 h-4" />
            Admit Patient
          </Button>
        )}
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      <Card>
        <div className="p-4 border-b border-[#E5E3DC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            {['All', 'Admitted', 'Pending Discharge', 'Discharged'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  statusFilter === s ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {admissions.length === 0 ? (
          <EmptyState
            title="No admission records found"
            description="Create a simulated admission to assign a patient to an available bed."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
