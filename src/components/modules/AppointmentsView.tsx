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
            >
              <Calendar className="w-3.5 h-3.5" />
              Calendar View
            </button>
          </div>

          <div className="flex items-center gap-3">
            {viewMode === 'calendar' && (
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-auto py-1.5 text-xs"
              />
            )}
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-auto py-1.5 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </Select>
          </div>
        </div>

        {viewMode === 'list' ? (
          appointments.length === 0 ? (
            <EmptyState
              title="No appointments match this filter"
              description="Schedule a new slot or switch status filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                    <th className="px-4 py-3 font-medium">Date & Time</th>
                    <th className="px-4 py-3 font-medium">Patient</th>
                    <th className="px-4 py-3 font-medium">Doctor</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {canSchedule && <th className="px-4 py-3 font-medium text-right">Update</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DC]">
                  {appointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3">
                        <p className="font-mono tabular-nums text-xs font-medium text-[#222A2A]">
                          {apt.date} · {apt.time}
                        </p>
                        <p className="text-[11px] font-mono text-[#596363]">
                          {apt.id} · {apt.durationMinutes}m
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#222A2A]">{apt.patientName}</td>
                      <td className="px-4 py-3 text-xs text-[#596363]">{apt.doctorName}</td>
                      <td className="px-4 py-3 text-xs text-[#596363]">{apt.departmentName}</td>
                      <td className="px-4 py-3 text-xs text-[#596363]">{apt.type}</td>
                      <td className="px-4 py-3">
                        <StatusText
                          label={apt.status}
                          tone={
                            apt.status === 'Confirmed' || apt.status === 'Completed'
                              ? 'teal'
                              : apt.status === 'Cancelled'
                                ? 'red'
                                : 'orange'
                          }
                        />
                      </td>
                      {canSchedule && (
                        <td className="px-4 py-3 text-right">
                          <Select
                            aria-label={`Change status for ${apt.id}`}
                            value={apt.status}
                            onChange={(e) =>
                              updateStatus(apt.id, e.target.value as AppointmentStatus)
                            }
                            className="w-32 py-1 px-2 text-xs inline-block"
                          >
                            <option value="Scheduled">Scheduled</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </Select>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="p-4">
            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-[#596363] mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((cell, idx) => (
                <div
                  key={idx}
                  className={`min-h-[92px] rounded-lg border p-1.5 text-left ${
                    cell.date
                      ? 'bg-[#FAF9F6] border-[#E5E3DC]'
                      : 'bg-transparent border-transparent'
                  }`}
                >
                  {cell.day && (
                    <>
                      <p className="text-[11px] font-mono tabular-nums text-[#596363] mb-1">
                        {cell.day}
                      </p>
                      <div className="space-y-1">
                        {cell.items.slice(0, 3).map((apt) => (
                          <div
                            key={apt.id}
                            className={`text-[10px] leading-tight px-1.5 py-1 rounded border truncate ${
                              apt.status === 'Cancelled'
                                ? 'bg-[#FCF1F1] border-[#EBCACA] text-[#8F2A2A]'
                                : apt.status === 'Confirmed' || apt.status === 'Completed'
                                  ? 'bg-[#EEF6F5] border-[#C5E0DC] text-[#0F5D57]'
                                  : 'bg-[#FBF3EB] border-[#EDD8C2] text-[#8A4A18]'
                            }`}
                            title={`${apt.time} · ${apt.patientName} (${apt.doctorName})`}
                          >
                            <span className="font-mono">{apt.time}</span> {apt.patientName}
                          </div>
                        ))}
                        {cell.items.length > 3 && (
                          <p className="text-[10px] text-[#596363] px-1">
                            +{cell.items.length - 3} more
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        title="Schedule Appointment"
        subtitle="Conflicts with the selected doctor's existing non-cancelled slots are blocked."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          {formError && (
            <NoticeBanner type="error" message={formError} onDismiss={() => setFormError('')} />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Patient" required>
              <Select
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                required
              >
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Doctor" required>
              <Select
                value={form.doctorId}
                onChange={(e) => {
                  const doc = staff.find((s) => s.id === e.target.value);
                  setForm({
                    ...form,
                    doctorId: e.target.value,
                    departmentId: doc?.departmentId || form.departmentId,
                  });
                }}
                required
              >
                <option value="">Select doctor...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Department" required>
              <Select
                value={form.departmentId}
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
            <Field label="Appointment Type" required>
              <Select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as Appointment['type'] })
                }
              >
                <option value="Consultation">Consultation</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Screening Check">Screening Check</option>
                <option value="Administrative Review">Administrative Review</option>
              </Select>
            </Field>
            <Field label="Date" required>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Time" required>
                <Input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  required
                />
              </Field>
              <Field label="Duration (min)">
                <Select
                  value={form.durationMinutes}
                  onChange={(e) =>
                    setForm({ ...form, durationMinutes: Number(e.target.value) })
                  }
                >
                  <option value={15}>15</option>
                  <option value={30}>30</option>
                  <option value={45}>45</option>
                  <option value={60}>60</option>
                </Select>
              </Field>
            </div>
          </div>
          <Field label="Administrative Notes">
            <Textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Desk instructions or paperwork reminders (no diagnosis)."
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Confirm Slot
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
