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
