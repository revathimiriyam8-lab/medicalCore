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
