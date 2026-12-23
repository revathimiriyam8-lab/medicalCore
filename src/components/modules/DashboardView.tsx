import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppModule, DashboardSummary, HospitalSettings } from '../../../shared/types';
import { apiRequest } from '../../lib/api';
import { Button, Card, NoticeBanner, StatusText } from '../ui/Primitives';

export function DashboardView({
  allowedModules,
  onNavigate,
}: {
  allowedModules: AppModule[];
  onNavigate: (mod: AppModule) => void;
}) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [settings, setSettings] = useState<HospitalSettings | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ summary: DashboardSummary; settings: HospitalSettings }>('/api/dashboard')
      .then((res) => {
        setSummary(res.summary);
        setSettings(res.settings);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-[#F3F1EC] animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-[#F3F1EC] animate-pulse" />
      </div>
    );
  }

  if (error || !summary) {
    return <NoticeBanner type="error" message={error || 'Dashboard data unavailable.'} />;
  }

  const currency = settings?.currencySymbol || '$';
  const kpis = [
    { label: 'Total Patients', value: summary.totalPatients, sub: `${summary.activePatients} active`, target: 'patients' as AppModule },
    { label: "Today's Appointments", value: summary.todayAppointments, sub: 'Non-cancelled', target: 'appointments' as AppModule },
    { label: 'Available Beds', value: summary.availableBeds, sub: `of ${summary.totalBeds} total`, target: 'beds' as AppModule },
    { label: 'Current Admissions', value: summary.currentAdmissions, sub: 'Inpatient sim', target: 'admissions' as AppModule },
    { label: 'Staff Count', value: summary.staffCount, sub: 'Active roster', target: 'staff' as AppModule },
    { label: 'Pending Bills', value: `${currency}${summary.pendingBillsAmount.toFixed(0)}`, sub: `${summary.pendingBillsCount} open invoices`, target: 'billing' as AppModule },
  ];

  const occupancyPct = summary.totalBeds > 0
    ? Math.round((summary.occupiedBeds / summary.totalBeds) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#222A2A] tracking-tight">
            {settings?.hospitalName || 'Hospital Overview'}
          </h2>
          <p className="text-sm text-[#596363] mt-1">
            Live administrative snapshot across fictional campus operations.
          </p>
        </div>
        {(summary.lowStockCount > 0 || summary.expiringSoonCount > 0) &&
          allowedModules.includes('inventory') && (
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-[#A6581D] bg-[#FBF3EB] border border-[#EDD8C2] rounded-lg px-3.5 py-2 hover:bg-[#F5E6D6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Inventory alerts: {summary.lowStockCount} low stock · {summary.expiringSoonCount} expiry review
            </button>
          )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const canNav = allowedModules.includes(kpi.target);
          return (
            <button
              key={kpi.label}
              type="button"
              disabled={!canNav}
              onClick={() => canNav && onNavigate(kpi.target)}
              className="bg-white border border-[#E5E3DC] rounded-xl p-4 text-left hover:border-[#0F766E]/45 transition-colors disabled:cursor-default cursor-pointer"
            >
              <p className="text-xs text-[#596363] font-medium">{kpi.label}</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#222A2A] mt-2">
                {kpi.value}
              </p>
              <p className="text-[11px] text-[#596363] mt-1">{kpi.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Bed Occupancy + Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E3DC] flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#222A2A]">Today's Appointments</h3>
              <p className="text-xs text-[#596363] mt-0.5">
                {summary.todaySchedule.length} scheduled slots for today
              </p>
            </div>
            {allowedModules.includes('appointments') && (
              <Button variant="ghost" size="sm" onClick={() => onNavigate('appointments')}>
                View Schedule
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
          {summary.todaySchedule.length === 0 ? (
            <p className="px-5 py-10 text-sm text-[#596363] text-center">
              No appointments scheduled for today.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                    <th className="px-5 py-2.5 font-medium">Time</th>
                    <th className="px-5 py-2.5 font-medium">Patient</th>
                    <th className="px-5 py-2.5 font-medium">Doctor</th>
                    <th className="px-5 py-2.5 font-medium">Department</th>
                    <th className="px-5 py-2.5 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DC]">
                  {summary.todaySchedule.map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-5 py-3 font-mono tabular-nums text-xs text-[#222A2A]">
                        {apt.time}
                      </td>
                      <td className="px-5 py-3 font-medium text-[#222A2A]">{apt.patientName}</td>
                      <td className="px-5 py-3 text-[#596363]">{apt.doctorName}</td>
                      <td className="px-5 py-3 text-[#596363]">{apt.departmentName}</td>
                      <td className="px-5 py-3 text-right">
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-5 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#222A2A]">Bed Availability Summary</h3>
              <span className="font-mono tabular-nums text-xs font-semibold text-[#0F766E]">
                {occupancyPct}% Occupied
              </span>
            </div>
            <p className="text-xs text-[#596363] mt-1">
              Visual breakdown across all wards ({summary.totalBeds} configured beds).
            </p>

            {/* Stacked progress bar */}
            <div className="mt-5 h-3 w-full rounded-full bg-[#F3F1EC] overflow-hidden flex">
              <div
                style={{ width: `${summary.totalBeds ? (summary.occupiedBeds / summary.totalBeds) * 100 : 0}%` }}
                className="bg-[#0F766E] h-full"
              />
              <div
                style={{ width: `${summary.totalBeds ? (summary.maintenanceBeds / summary.totalBeds) * 100 : 0}%` }}
                className="bg-[#C26B27] h-full"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E5E3DC]">
                <p className="text-[#596363]">Available</p>
                <p className="text-lg font-bold font-mono tabular-nums text-[#222A2A] mt-0.5">
                  {summary.availableBeds}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#EEF6F5] border border-[#CFE2DF]">
                <p className="text-[#0F5D57]">Occupied</p>
                <p className="text-lg font-bold font-mono tabular-nums text-[#0F5D57] mt-0.5">
                  {summary.occupiedBeds}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#FBF3EB] border border-[#EDD8C2]">
                <p className="text-[#8A4A18]">Maintenance</p>
                <p className="text-lg font-bold font-mono tabular-nums text-[#8A4A18] mt-0.5">
                  {summary.maintenanceBeds}
                </p>
              </div>
            </div>
          </div>

          {allowedModules.includes('beds') && (
            <Button variant="secondary" size="sm" onClick={() => onNavigate('beds')}>
              Open Ward & Bed Board
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </Card>
      </div>

      {/* Department Statistics + Recent Administrative Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#222A2A]">Department Statistics</h3>
            {allowedModules.includes('departments') && (
              <Button variant="ghost" size="sm" onClick={() => onNavigate('departments')}>
                Manage
              </Button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                  <th className="px-5 py-2.5 font-medium">Department</th>
                  <th className="px-5 py-2.5 font-medium">Code</th>
                  <th className="px-5 py-2.5 font-medium text-right">Staff</th>
                  <th className="px-5 py-2.5 font-medium text-right">Today Appts</th>
                  <th className="px-5 py-2.5 font-medium text-right">Active Adm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {summary.departmentStats.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-5 py-3 font-medium text-[#222A2A]">{d.name}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[#596363]">{d.code}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#222A2A]">
                      {d.staffCount}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#0F766E]">
                      {d.todayAppointments}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#C26B27]">
                      {d.activeAdmissions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <div className="px-5 py-4 border-b border-[#E5E3DC]">
            <h3 className="text-sm font-semibold text-[#222A2A]">
              Recent Administrative Activity
            </h3>
          </div>
          <div className="divide-y divide-[#E5E3DC]">
            {summary.recentActivities.map((act) => (
              <div key={act.id} className="px-5 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#222A2A]">
                    {act.action}
                    <span className="font-normal text-[#596363]"> · {act.module}</span>
                  </p>
                  <span className="text-[11px] font-mono text-[#596363] shrink-0">
                    {new Date(act.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-xs text-[#596363] mt-0.5">{act.detail}</p>
                <p className="text-[11px] text-[#7A8484] mt-0.5">
                  {act.userName} ({act.userRole})
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
