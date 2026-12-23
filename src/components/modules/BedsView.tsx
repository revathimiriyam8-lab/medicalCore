import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Wrench } from 'lucide-react';
import type { Bed, Department, UserRole, Ward } from '../../../shared/types';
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
} from '../ui/Primitives';

interface WardWithBeds extends Ward {
  departmentName: string;
  beds: Array<Bed & { patientName: string | null }>;
}

export function BedsView({ role }: { role: UserRole }) {
  const canManage = role === 'Administrator' || role === 'Nurse';

  const [wards, setWards] = useState<WardWithBeds[]>([]);
  const [summary, setSummary] = useState({ total: 0, available: 0, occupied: 0, maintenance: 0 });
  const [departments, setDepartments] = useState<Department[]>([]);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const [wardModal, setWardModal] = useState(false);
  const [wardForm, setWardForm] = useState({
    name: '',
    departmentId: '',
    floor: 'Floor 2',
    capacity: 4,
    description: '',
  });

  const [bedModal, setBedModal] = useState(false);
  const [bedForm, setBedForm] = useState({
    wardId: '',
    label: '',
    bedType: 'General' as Bed['bedType'],
    notes: '',
  });

  const loadData = useCallback(() => {
    Promise.all([
      apiRequest<{
        wards: WardWithBeds[];
        summary: { total: number; available: number; occupied: number; maintenance: number };
      }>('/api/beds'),
      apiRequest<{ departments: Department[] }>('/api/departments'),
    ])
      .then(([b, d]) => {
        setWards(b.wards);
        setSummary(b.summary);
        setDepartments(d.departments);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateWard(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/wards', { method: 'POST', body: JSON.stringify(wardForm) });
      setWardModal(false);
      setNotice({ type: 'success', message: 'New ward created.' });
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  async function handleCreateBed(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/beds', { method: 'POST', body: JSON.stringify(bedForm) });
      setBedModal(false);
      setNotice({ type: 'success', message: 'New bed added to ward.' });
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  async function toggleMaintenance(bed: Bed) {
    const nextStatus = bed.status === 'Maintenance' ? 'Available' : 'Maintenance';
