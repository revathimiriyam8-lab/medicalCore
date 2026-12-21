import type {
  HospitalSettings,
  Invoice,
  InvoiceLineItem,
  Patient,
  PaymentRecord,
  PublicUser,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function listInvoices(statusFilter?: string): Array<
  Invoice & { patientName: string; patientEmail: string; patientPhone: string }
> {
  const patients = readJson<Patient[]>('patients', []);
  let invoices = readJson<Invoice[]>('invoices', []);
  if (statusFilter && statusFilter !== 'All') {
    invoices = invoices.filter((i) => i.status === statusFilter);
  }
  return invoices
    .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate))
    .map((inv) => {
      const p = patients.find((pt) => pt.id === inv.patientId);
      return {
        ...inv,
        patientName: p?.name || 'Unknown Patient',
        patientEmail: p?.email || '',
        patientPhone: p?.phone || '',
      };
    });
}

function recalculateInvoice(
  rawItems: Array<{ description: string; quantity: number; unitPrice: number }>,
  discountAmount: number,
  taxRate: number,
): {
  items: InvoiceLineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('At least one line item is required.');
  }
  const items: InvoiceLineItem[] = rawItems.map((it) => {
    const description = (it.description || '').trim();
    if (!description) throw new Error('Every line item requires a description.');
    const quantity = Number(it.quantity);
    const unitPrice = Number(it.unitPrice);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error('Line item quantity must be greater than 0.');
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error('Line item unit price must be non-negative.');
    }
    return {
      id: makeId('LI'),
      description,
      quantity,
      unitPrice: round2(unitPrice),
      lineTotal: round2(quantity * unitPrice),
    };
  });

  const subtotal = round2(items.reduce((sum, item) => sum + item.lineTotal, 0));
  const safeDiscount = Math.min(subtotal, Math.max(0, round2(Number(discountAmount) || 0)));
  const taxable = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.min(30, Math.max(0, Number(taxRate) || 0));
  const taxAmount = round2((taxable * safeTaxRate) / 100);
  const totalAmount = round2(taxable + taxAmount);

  return { items, subtotal, discountAmount: safeDiscount, taxAmount, totalAmount };
}

export async function createInvoice(
  input: {
    patientId: string;
    serviceRef?: string;
    items: Array<{ description: string; quantity: number; unitPrice: number }>;
    discountAmount?: number;
    taxRate?: number;
    notes?: string;
  },
  actor: PublicUser,
): Promise<Invoice> {
  if (!input.patientId) throw new Error('Patient selection is required.');

  return withStorageLock(() => {
    const patients = readJson<Patient[]>('patients', []);
    const patient = patients.find((p) => p.id === input.patientId);
    if (!patient) throw new Error('Selected patient was not found.');

    const settings = readJson<HospitalSettings>('settings', {
      hospitalName: 'MediCore',
      address: '',
      phone: '',
      email: '',
      timezone: 'UTC',
      appointmentSlotMinutes: 30,
      workdayStart: '08:00',
      workdayEnd: '18:00',
      allowWeekendAppointments: false,
      currencySymbol: '$',
      taxRatePercent: 5,
      invoicePrefix: 'INV-2026',
      paymentTermsDays: 30,
      simulatorNotice: '',
    });

    const taxRate =
      input.taxRate !== undefined ? Number(input.taxRate) : settings.taxRatePercent;
    const calc = recalculateInvoice(input.items, input.discountAmount || 0, taxRate);

    const today = new Date();
    const due = new Date(today.getTime() + (settings.paymentTermsDays || 30) * 86400000);
    const issuedDate = today.toISOString().slice(0, 10);
