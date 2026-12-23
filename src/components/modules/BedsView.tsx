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
    try {
      await apiRequest(`/api/beds/${bed.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice({ type: 'success', message: `Bed ${bed.label} marked ${nextStatus}.` });
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Ward & Bed Management</h2>
          <p className="text-xs text-[#596363] mt-1">
            Visual availability board. Occupied beds cannot be reassigned until discharged.
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setWardForm({
                  name: '',
                  departmentId: departments[0]?.id || '',
                  floor: 'Floor 2',
                  capacity: 4,
                  description: '',
                });
                setWardModal(true);
              }}
            >
              <Plus className="w-4 h-4" />
              New Ward
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setBedForm({
                  wardId: wards[0]?.id || '',
                  label: '',
                  bedType: 'General',
                  notes: '',
                });
                setBedModal(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Add Bed
            </Button>
          </div>
        )}
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      {/* Visual Availability Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Total Beds</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#222A2A] mt-1">
            {summary.total}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Available</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#222A2A] mt-1">
            {summary.available}
          </p>
        </Card>
        <Card className="p-4 bg-[#EEF6F5] border-[#CFE2DF]">
          <p className="text-xs text-[#0F5D57]">Occupied</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F5D57] mt-1">
            {summary.occupied}
          </p>
        </Card>
        <Card className="p-4 bg-[#FBF3EB] border-[#EDD8C2]">
          <p className="text-xs text-[#8A4A18]">Maintenance</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#8A4A18] mt-1">
            {summary.maintenance}
          </p>
        </Card>
      </div>

      {/* Ward Grids */}
      <div className="space-y-5">
        {wards.map((w) => (
          <Card key={w.id} className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#E5E3DC]">
              <div>
                <h3 className="text-base font-semibold text-[#222A2A]">{w.name}</h3>
                <p className="text-xs text-[#596363] mt-0.5">
                  {w.departmentName} · {w.floor} · Configured capacity {w.capacity}
                </p>
              </div>
              <span className="text-xs font-mono text-[#596363]">
                {w.beds.filter((b) => b.status === 'Available').length} of {w.beds.length} available
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {w.beds.map((bed) => {
                const surface =
                  bed.status === 'Occupied'
                    ? 'bg-[#EEF6F5] border-[#C5E0DC]'
                    : bed.status === 'Maintenance'
                      ? 'bg-[#FBF3EB] border-[#EDD8C2]'
                      : 'bg-[#FAF9F6] border-[#E5E3DC]';
                return (
                  <div
                    key={bed.id}
                    className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${surface}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-[#222A2A]">
                          {bed.label}
                        </span>
                        <StatusText
                          label={bed.status}
                          tone={
                            bed.status === 'Occupied'
                              ? 'teal'
                              : bed.status === 'Maintenance'
                                ? 'orange'
                                : 'charcoal'
                          }
                        />
                      </div>
                      <p className="text-xs text-[#596363] mt-1">{bed.bedType}</p>
                      <p className="text-xs text-[#222A2A] mt-2 font-medium truncate">
                        {bed.patientName ? bed.patientName : bed.notes || 'Ready for assignment'}
                      </p>
                    </div>

                    {canManage && bed.status !== 'Occupied' && (
                      <button
                        type="button"
                        onClick={() => toggleMaintenance(bed)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#596363] hover:text-[#222A2A] pt-2 border-t border-black/8 cursor-pointer"
                      >
                        <Wrench className="w-3 h-3" />
                        {bed.status === 'Maintenance'
                          ? 'Return to Available'
                          : 'Mark Maintenance'}
                      </button>
                    )}
                    {bed.status === 'Occupied' && (
                      <p className="text-[11px] font-mono text-[#0F5D57] pt-2 border-t border-[#C5E0DC]">
                        {bed.currentAdmissionId}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>

      <Modal open={wardModal} title="Create Ward" onClose={() => setWardModal(false)}>
        <form onSubmit={handleCreateWard} className="space-y-4">
          <Field label="Ward Name" required>
            <Input
              value={wardForm.name}
              onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
              placeholder="e.g. West Annex Observation"
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Department" required>
              <Select
                value={wardForm.departmentId}
                onChange={(e) => setWardForm({ ...wardForm, departmentId: e.target.value })}
                required
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Floor">
              <Input
                value={wardForm.floor}
                onChange={(e) => setWardForm({ ...wardForm, floor: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Target Capacity">
            <Input
              type="number"
              min={1}
              max={60}
              value={wardForm.capacity}
              onChange={(e) => setWardForm({ ...wardForm, capacity: Number(e.target.value) })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setWardModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Ward
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={bedModal} title="Add Bed to Ward" onClose={() => setBedModal(false)}>
        <form onSubmit={handleCreateBed} className="space-y-4">
          <Field label="Ward" required>
            <Select
              value={bedForm.wardId}
              onChange={(e) => setBedForm({ ...bedForm, wardId: e.target.value })}
              required
            >
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Bed Label" required>
              <Input
                value={bedForm.label}
                onChange={(e) => setBedForm({ ...bedForm, label: e.target.value })}
                placeholder="A-107"
                required
              />
            </Field>
            <Field label="Bed Type">
              <Select
                value={bedForm.bedType}
                onChange={(e) =>
                  setBedForm({ ...bedForm, bedType: e.target.value as Bed['bedType'] })
                }
              >
                <option value="General">General</option>
                <option value="Semi-Private">Semi-Private</option>
                <option value="Private">Private</option>
                <option value="Observation">Observation</option>
              </Select>
            </Field>
          </div>
          <Field label="Notes">
            <Input
              value={bedForm.notes}
              onChange={(e) => setBedForm({ ...bedForm, notes: e.target.value })}
              placeholder="Optional room notes"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setBedModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Add Bed
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
