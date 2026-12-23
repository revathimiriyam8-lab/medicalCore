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
                  <div className="h-2.5 w-full rounded-full bg-[#F3F1EC] overflow-hidden">
                    <div
                      style={{ width: `${(row.count / maxAppt) * 100}%` }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Department Activity + Inventory Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#222A2A]">Department Activity</h3>
              <p className="text-xs text-[#596363] mt-0.5">
                Appointments (teal) vs. admissions (muted orange)
              </p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            {report.departmentActivity.map((d) => (
              <div key={d.code} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#222A2A]">
                    {d.department}{' '}
                    <span className="font-mono text-[#596363]">({d.code})</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#596363]">
                    {d.appointments} appts · {d.admissions} adm
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-[#F3F1EC] overflow-hidden">
                    <div
                      style={{ width: `${(d.appointments / maxDept) * 100}%` }}
                      className="h-full bg-[#0F766E] rounded-full"
                    />
                  </div>
                  <div className="h-2 rounded-full bg-[#F3F1EC] overflow-hidden">
                    <div
                      style={{ width: `${(d.admissions / maxDept) * 100}%` }}
                      className="h-full bg-[#C26B27] rounded-full"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#222A2A]">Inventory Status</h3>
          <div className="divide-y divide-[#E5E3DC] text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-[#596363]">Tracked SKUs</span>
              <span className="font-mono tabular-nums font-semibold">
                {report.inventoryStatus.skuCount}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#596363]">Estimated Stock Value</span>
              <span className="font-mono tabular-nums font-semibold">
                ${report.inventoryStatus.totalValue.toFixed(2)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#596363]">Low-Stock Items</span>
              <span className="font-mono tabular-nums font-semibold text-[#A6581D]">
                {report.inventoryStatus.lowStockCount}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#596363]">Expiring ≤ 30d</span>
              <span className="font-mono tabular-nums font-semibold text-[#A6581D]">
                {report.inventoryStatus.expiringSoonCount}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#596363]">Expired Batches</span>
              <span className="font-mono tabular-nums font-semibold text-[#B43B3B]">
                {report.inventoryStatus.expiredCount}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#596363] pt-2">
            Generated {new Date(report.generatedAt).toLocaleString()}
          </p>
        </Card>
      </div>
    </div>
  );
}
