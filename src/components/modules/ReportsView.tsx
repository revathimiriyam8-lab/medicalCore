import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, downloadAuthenticatedFile } from '../../lib/api';
import { Button, Card, NoticeBanner } from '../ui/Primitives';

interface AnalyticsReport {
  generatedAt: string;
  registrationTrends: Array<{ month: string; count: number }>;
  appointmentStats: Array<{ status: string; count: number }>;
  bedUtilization: {
    total: number;
    available: number;
    occupied: number;
    maintenance: number;
    occupancyRatePercent: number;
  };
  departmentActivity: Array<{
    department: string;
    code: string;
    appointments: number;
    admissions: number;
  }>;
  billingSummary: {
    totalInvoiced: number;
    totalCollected: number;
    totalOutstanding: number;
    invoiceCount: number;
    paidCount: number;
    partialCount: number;
    unpaidCount: number;
  };
  inventoryStatus: {
    skuCount: number;
    totalValue: number;
    lowStockCount: number;
    expiringSoonCount: number;
    expiredCount: number;
  };
}

export function ReportsView() {
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  useEffect(() => {
    apiRequest<{ report: AnalyticsReport }>('/api/reports')
      .then((res) => setReport(res.report))
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, []);

  async function handleExport(format: 'csv' | 'json', dataset = 'summary') {
    try {
      await downloadAuthenticatedFile(
        `/api/reports/export?format=${format}&dataset=${encodeURIComponent(dataset)}`,
        `medicore-${dataset}.${format}`,
      );
      setNotice({ type: 'success', message: `Exported ${dataset} report as ${format.toUpperCase()}.` });
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Export failed.' });
    }
  }

  if (!report) {
    return notice ? (
      <NoticeBanner type="error" message={notice.message} />
    ) : (
      <div className="p-10 text-center text-sm text-[#596363]">Loading operational analytics...</div>
    );
  }

  const maxReg = Math.max(1, ...report.registrationTrends.map((r) => r.count));
  const maxDept = Math.max(
    1,
    ...report.departmentActivity.map((d) => Math.max(d.appointments, d.admissions)),
  );
  const maxAppt = Math.max(1, ...report.appointmentStats.map((a) => a.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Reports & Analytics</h2>
          <p className="text-xs text-[#596363] mt-1">
            Aggregated simulation metrics with safe CSV and JSON exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv', 'patients')}>
            <Download className="w-3.5 h-3.5" />
            Patients CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv', 'appointments')}>
            <Download className="w-3.5 h-3.5" />
            Appointments CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv', 'billing')}>
            <Download className="w-3.5 h-3.5" />
            Billing CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv', 'inventory')}>
            <Download className="w-3.5 h-3.5" />
            Inventory CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => handleExport('json', 'summary')}>
            <Download className="w-3.5 h-3.5" />
            Full JSON
          </Button>
        </div>
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      {/* Top Financial & Bed Utilization Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Total Invoiced</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#222A2A] mt-1">
            ${report.billingSummary.totalInvoiced.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#596363] mt-1">
            {report.billingSummary.invoiceCount} valid invoices
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Total Collected</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">
            ${report.billingSummary.totalCollected.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#596363] mt-1">
            {report.billingSummary.paidCount} paid · {report.billingSummary.partialCount} partial
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Outstanding Balance</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#A6581D] mt-1">
            ${report.billingSummary.totalOutstanding.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#596363] mt-1">
            {report.billingSummary.unpaidCount} unpaid
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Bed Occupancy Rate</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#222A2A] mt-1">
            {report.bedUtilization.occupancyRatePercent}%
          </p>
          <p className="text-[11px] text-[#596363] mt-1">
            {report.bedUtilization.occupied}/{report.bedUtilization.total} occupied ·{' '}
            {report.bedUtilization.maintenance} maint.
          </p>
        </Card>
      </div>

      {/* Registration Trends + Appointment Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-[#222A2A]">Patient Registration Trends</h3>
          <p className="text-xs text-[#596363] mt-0.5">Monthly synthetic patient registrations</p>
          <div className="mt-6 h-48 flex items-end gap-4 border-b border-[#E5E3DC] pb-2">
            {report.registrationTrends.map((row) => (
              <div key={row.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-mono tabular-nums font-semibold text-[#222A2A]">
                  {row.count}
                </span>
                <div
                  style={{ height: `${Math.max(10, (row.count / maxReg) * 100)}%` }}
                  className="w-full max-w-[56px] bg-[#0F766E] rounded-t-md transition-all"
                />
                <span className="text-[11px] font-mono text-[#596363]">{row.month}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-[#222A2A]">Appointment Statistics</h3>
          <p className="text-xs text-[#596363] mt-0.5">Breakdown by scheduling status</p>
          <div className="mt-6 space-y-4">
            {report.appointmentStats.map((row) => {
              const barColor =
                row.status === 'Confirmed' || row.status === 'Completed'
                  ? 'bg-[#0F766E]'
                  : row.status === 'Cancelled'
                    ? 'bg-[#B43B3B]'
                    : 'bg-[#C26B27]';
              return (
                <div key={row.status} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#222A2A]">{row.status}</span>
                    <span className="font-mono tabular-nums text-[#596363]">{row.count}</span>
                  </div>
