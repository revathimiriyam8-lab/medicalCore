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
