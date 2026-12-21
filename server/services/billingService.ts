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
    const dueDate = due.toISOString().slice(0, 10);

    const invoices = readJson<Invoice[]>('invoices', []);
    const seq = String(invoices.length + 101).padStart(3, '0');
    const invoice: Invoice = {
      id: `${settings.invoicePrefix || 'INV'}-${seq}`,
      patientId: patient.id,
      serviceRef: (input.serviceRef || 'Administrative Service').trim(),
      issuedDate,
      dueDate,
      items: calc.items,
      subtotal: calc.subtotal,
      discountAmount: calc.discountAmount,
      taxRate: Math.min(30, Math.max(0, Number(taxRate) || 0)),
      taxAmount: calc.taxAmount,
      totalAmount: calc.totalAmount,
      paidAmount: 0,
      balanceDue: calc.totalAmount,
      status: calc.totalAmount === 0 ? 'Paid' : 'Unpaid',
      notes: (input.notes || '').trim(),
      payments: [],
      createdAt: issuedDate,
      updatedAt: issuedDate,
    };

    // Guard against duplicate sequence IDs
    while (invoices.some((i) => i.id === invoice.id)) {
      invoice.id = `${settings.invoicePrefix || 'INV'}-${Math.floor(200 + Math.random() * 799)}`;
    }

    invoices.unshift(invoice);
    writeJson('invoices', invoices);
    logActivity(
      actor,
      'Billing',
      'Created invoice',
      `${invoice.id} (${settings.currencySymbol}${invoice.totalAmount.toFixed(2)}) for ${patient.name}`,
    );
    return invoice;
  });
}

export async function recordInvoicePayment(
  invoiceId: string,
  input: {
    amount: number;
    method: PaymentRecord['method'];
    reference?: string;
  },
  actor: PublicUser,
): Promise<Invoice> {
  const validMethods: PaymentRecord['method'][] = [
    'Card',
    'Bank Transfer',
    'Cash',
    'Insurance Sim',
  ];
  const amount = round2(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }
  const method = validMethods.includes(input.method) ? input.method : 'Card';

  return withStorageLock(() => {
    const invoices = readJson<Invoice[]>('invoices', []);
    const idx = invoices.findIndex((i) => i.id === invoiceId);
    if (idx === -1) throw new Error('Invoice not found.');
    const inv = invoices[idx];

    if (inv.status === 'Void') {
      throw new Error('Cannot record payment on a void invoice.');
    }
    if (amount > inv.balanceDue + 0.01) {
      throw new Error(
        `Payment exceeds balance due (${inv.balanceDue.toFixed(2)}).`,
      );
    }

    const payment: PaymentRecord = {
      id: makeId('PAY'),
      amount: Math.min(amount, inv.balanceDue),
      method,
      reference: (input.reference || makeId('SIM')).trim(),
      paidAt: new Date().toISOString().slice(0, 10),
      recordedBy: actor.name,
    };

    inv.payments.push(payment);
    inv.paidAmount = round2(inv.payments.reduce((sum, p) => sum + p.amount, 0));
    inv.balanceDue = Math.max(0, round2(inv.totalAmount - inv.paidAmount));
    inv.status = inv.balanceDue <= 0.01 ? 'Paid' : inv.paidAmount > 0 ? 'Partial' : 'Unpaid';
    inv.updatedAt = payment.paidAt;

    invoices[idx] = inv;
    writeJson('invoices', invoices);
    logActivity(
      actor,
      'Billing',
      'Recorded payment',
      `${inv.id} · ${payment.amount.toFixed(2)} via ${payment.method}`,
    );
    return inv;
  });
}

export async function voidInvoice(invoiceId: string, actor: PublicUser): Promise<Invoice> {
  return withStorageLock(() => {
    const invoices = readJson<Invoice[]>('invoices', []);
    const idx = invoices.findIndex((i) => i.id === invoiceId);
    if (idx === -1) throw new Error('Invoice not found.');
    const inv = invoices[idx];
    if (inv.paidAmount > 0) {
      throw new Error('Cannot void an invoice that already has recorded payments.');
    }
    inv.status = 'Void';
    inv.balanceDue = 0;
    inv.updatedAt = new Date().toISOString().slice(0, 10);
    invoices[idx] = inv;
    writeJson('invoices', invoices);
    logActivity(actor, 'Billing', 'Voided invoice', inv.id);
    return inv;
  });
}
