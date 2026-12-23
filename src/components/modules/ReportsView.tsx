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
