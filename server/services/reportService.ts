import type {
  Admission,
  Appointment,
  Bed,
  DashboardSummary,
  Department,
  InventoryItem,
  Invoice,
  Patient,
  StaffMember,
} from '../../shared/types.ts';
import { listRecentActivities } from './activityService.ts';
import { listInventory } from './inventoryService.ts';
import { csvEscape, readJson } from './storage.ts';

export function buildDashboardSummary(): DashboardSummary {
  const patients = readJson<Patient[]>('patients', []);
  const appointments = readJson<Appointment[]>('appointments', []);
  const beds = readJson<Bed[]>('beds', []);
  const admissions = readJson<Admission[]>('admissions', []);
  const staff = readJson<StaffMember[]>('staff', []);
  const departments = readJson<Department[]>('departments', []);
  const invoices = readJson<Invoice[]>('invoices', []);
  const inventoryData = listInventory();

  const today = new Date().toISOString().slice(0, 10);
  const todayAppointmentsList = appointments
    .filter((a) => a.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));

  const pendingInvoices = invoices.filter(
    (i) => i.status === 'Unpaid' || i.status === 'Partial',
  );

  return {
    totalPatients: patients.length,
    activePatients: patients.filter((p) => !p.archived).length,
    todayAppointments: todayAppointmentsList.filter((a) => a.status !== 'Cancelled').length,
    availableBeds: beds.filter((b) => b.status === 'Available').length,
    totalBeds: beds.length,
    occupiedBeds: beds.filter((b) => b.status === 'Occupied').length,
    maintenanceBeds: beds.filter((b) => b.status === 'Maintenance').length,
    currentAdmissions: admissions.filter((a) => a.status !== 'Discharged').length,
    staffCount: staff.filter((s) => s.employmentStatus !== 'Inactive').length,
    pendingBillsCount: pendingInvoices.length,
    pendingBillsAmount: Math.round(
      pendingInvoices.reduce((s, i) => s + i.balanceDue, 0) * 100,
    ) / 100,
    lowStockCount: inventoryData.alerts.lowStockCount,
    expiringSoonCount:
      inventoryData.alerts.expiringSoonCount + inventoryData.alerts.expiredCount,
    departmentStats: departments.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code,
      staffCount: staff.filter((s) => s.departmentId === d.id).length,
      todayAppointments: todayAppointmentsList.filter(
        (a) => a.departmentId === d.id && a.status !== 'Cancelled',
      ).length,
      activeAdmissions: admissions.filter(
        (a) => a.departmentId === d.id && a.status !== 'Discharged',
      ).length,
    })),
    recentActivities: listRecentActivities(8),
    todaySchedule: todayAppointmentsList.map((a) => ({
      ...a,
      patientName: patients.find((p) => p.id === a.patientId)?.name || 'Unknown',
      doctorName: staff.find((s) => s.id === a.doctorId)?.name || 'Unknown',
      departmentName: departments.find((d) => d.id === a.departmentId)?.name || 'Unknown',
    })),
  };
}

export function buildAnalyticsReport() {
  const patients = readJson<Patient[]>('patients', []);
  const appointments = readJson<Appointment[]>('appointments', []);
  const beds = readJson<Bed[]>('beds', []);
  const departments = readJson<Department[]>('departments', []);
  const admissions = readJson<Admission[]>('admissions', []);
  const invoices = readJson<Invoice[]>('invoices', []);
  const inventoryData = listInventory();

  // Registration trend grouped by YYYY-MM
  const regMap = new Map<string, number>();
  for (const p of patients) {
    const month = p.registrationDate.slice(0, 7);
    regMap.set(month, (regMap.get(month) || 0) + 1);
  }
  const registrationTrends = Array.from(regMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));

  // Appointment status breakdown
  const appointmentStats = (
    ['Scheduled', 'Confirmed', 'Completed', 'Cancelled'] as const
  ).map((status) => ({
    status,
    count: appointments.filter((a) => a.status === status).length,
  }));

  // Bed utilization
  const totalBeds = beds.length || 1;
  const bedUtilization = {
    total: beds.length,
    available: beds.filter((b) => b.status === 'Available').length,
    occupied: beds.filter((b) => b.status === 'Occupied').length,
    maintenance: beds.filter((b) => b.status === 'Maintenance').length,
    occupancyRatePercent: Math.round(
      (beds.filter((b) => b.status === 'Occupied').length / totalBeds) * 100,
    ),
  };

  // Department activity
  const departmentActivity = departments.map((d) => ({
    department: d.name,
    code: d.code,
    appointments: appointments.filter((a) => a.departmentId === d.id).length,
    admissions: admissions.filter((a) => a.departmentId === d.id).length,
  }));

  // Billing summary
  const validInvoices = invoices.filter((i) => i.status !== 'Void');
  const billingSummary = {
    totalInvoiced: Math.round(
      validInvoices.reduce((s, i) => s + i.totalAmount, 0) * 100,
    ) / 100,
    totalCollected: Math.round(
      validInvoices.reduce((s, i) => s + i.paidAmount, 0) * 100,
    ) / 100,
    totalOutstanding: Math.round(
      validInvoices.reduce((s, i) => s + i.balanceDue, 0) * 100,
    ) / 100,
    invoiceCount: validInvoices.length,
    paidCount: validInvoices.filter((i) => i.status === 'Paid').length,
    partialCount: validInvoices.filter((i) => i.status === 'Partial').length,
    unpaidCount: validInvoices.filter((i) => i.status === 'Unpaid').length,
  };

  // Inventory status
  const inventoryStatus = {
    skuCount: inventoryData.items.length,
    totalValue: Math.round(
      inventoryData.items.reduce((s, i) => s + i.quantity * i.unitCost, 0) * 100,
    ) / 100,
    lowStockCount: inventoryData.alerts.lowStockCount,
    expiringSoonCount: inventoryData.alerts.expiringSoonCount,
    expiredCount: inventoryData.alerts.expiredCount,
  };

  return {
    generatedAt: new Date().toISOString(),
    registrationTrends,
    appointmentStats,
    bedUtilization,
    departmentActivity,
    billingSummary,
    inventoryStatus,
  };
}

export function buildReportCsv(dataset: string): { filename: string; content: string } {
  if (dataset === 'patients') {
    const rows = readJson<Patient[]>('patients', []);
    const header = ['ID', 'Name', 'DOB', 'Gender', 'Phone', 'Email', 'Registered', 'Archived'];
    const lines = [
      header.join(','),
      ...rows.map((p) =>
        [p.id, p.name, p.dateOfBirth, p.gender, p.phone, p.email, p.registrationDate, p.archived]
          .map(csvEscape)
          .join(','),
      ),
    ];
    return { filename: 'medicore-patients.csv', content: lines.join('\n') };
  }

  if (dataset === 'appointments') {
    const rows = readJson<Appointment[]>('appointments', []);
    const header = ['ID', 'PatientID', 'DoctorID', 'DepartmentID', 'Date', 'Time', 'Type', 'Status'];
    const lines = [
      header.join(','),
      ...rows.map((a) =>
        [a.id, a.patientId, a.doctorId, a.departmentId, a.date, a.time, a.type, a.status]
          .map(csvEscape)
          .join(','),
      ),
    ];
    return { filename: 'medicore-appointments.csv', content: lines.join('\n') };
  }

  if (dataset === 'inventory') {
    const rows = readJson<InventoryItem[]>('inventory', []);
    const header = ['ID', 'Name', 'Category', 'Quantity', 'Unit', 'BatchRef', 'ExpiryDate', 'ReorderLevel', 'UnitCost'];
    const lines = [
      header.join(','),
      ...rows.map((i) =>
        [i.id, i.name, i.category, i.quantity, i.unit, i.batchRef, i.expiryDate, i.reorderLevel, i.unitCost]
          .map(csvEscape)
          .join(','),
      ),
    ];
    return { filename: 'medicore-inventory.csv', content: lines.join('\n') };
  }

  if (dataset === 'billing') {
    const rows = readJson<Invoice[]>('invoices', []);
    const header = ['InvoiceID', 'PatientID', 'ServiceRef', 'IssuedDate', 'DueDate', 'Total', 'Paid', 'BalanceDue', 'Status'];
    const lines = [
      header.join(','),
      ...rows.map((inv) =>
        [inv.id, inv.patientId, inv.serviceRef, inv.issuedDate, inv.dueDate, inv.totalAmount, inv.paidAmount, inv.balanceDue, inv.status]
          .map(csvEscape)
          .join(','),
      ),
    ];
    return { filename: 'medicore-billing.csv', content: lines.join('\n') };
  }

  // Default: department summary CSV
  const report = buildAnalyticsReport();
  const header = ['Department', 'Code', 'Appointments', 'Admissions'];
  const lines = [
    header.join(','),
    ...report.departmentActivity.map((d) =>
      [d.department, d.code, d.appointments, d.admissions].map(csvEscape).join(','),
    ),
  ];
  return { filename: 'medicore-summary.csv', content: lines.join('\n') };
}
