import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Plus, Printer, Trash2 } from 'lucide-react';
import type {
  HospitalSettings,
  Invoice,
  Patient,
  PaymentRecord,
  UserRole,
} from '../../../shared/types';
import { apiRequest } from '../../lib/api';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  NoticeBanner,
  Select,
  StatusText,
} from '../ui/Primitives';

interface EnrichedInvoice extends Invoice {
  patientName: string;
  patientEmail: string;
  patientPhone: string;
}

export function BillingView({ role }: { role: UserRole }) {
  const canEdit = role === 'Administrator' || role === 'Billing Staff';

  const [invoices, setInvoices] = useState<EnrichedInvoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [settings, setSettings] = useState<HospitalSettings | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [invPatientId, setInvPatientId] = useState('');
  const [invRef, setInvRef] = useState('Administrative Consultation');
  const [invDiscount, setInvDiscount] = useState(0);
  const [invNotes, setInvNotes] = useState('');
  const [lineItems, setLineItems] = useState([
    { description: 'Outpatient administrative fee', quantity: 1, unitPrice: 120 },
  ]);

  const [payTarget, setPayTarget] = useState<EnrichedInvoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('Card');
  const [payRef, setPayRef] = useState('');

  const [printTarget, setPrintTarget] = useState<EnrichedInvoice | null>(null);

  const loadAll = useCallback(() => {
    const params = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
    Promise.all([
      apiRequest<{ invoices: EnrichedInvoice[] }>(`/api/invoices${params}`),
      apiRequest<{ patients: Patient[] }>('/api/patients'),
      apiRequest<{ settings: HospitalSettings }>('/api/settings'),
    ])
      .then(([inv, pat, setRes]) => {
        setInvoices(inv.invoices);
        setPatients(pat.patients);
        setSettings(setRes.settings);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const currency = settings?.currencySymbol || '$';
  const taxRate = settings?.taxRatePercent ?? 5;

  const previewSubtotal = lineItems.reduce(
    (s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0,
  );
  const previewTaxable = Math.max(0, previewSubtotal - (Number(invDiscount) || 0));
  const previewTax = (previewTaxable * taxRate) / 100;
  const previewTotal = previewTaxable + previewTax;

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({
          patientId: invPatientId,
          serviceRef: invRef,
          items: lineItems,
          discountAmount: invDiscount,
          taxRate,
          notes: invNotes,
        }),
      });
      setCreateOpen(false);
      setNotice({ type: 'success', message: 'Invoice created with server-verified totals.' });
      loadAll();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    try {
      await apiRequest(`/api/invoices/${payTarget.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: payAmount, method: payMethod, reference: payRef }),
      });
      setPayTarget(null);
      setNotice({ type: 'success', message: `Payment recorded for ${payTarget.id}.` });
      loadAll();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Billing Management</h2>
          <p className="text-xs text-[#596363] mt-1">
            Administrative invoicing with server-calculated totals, payment logs, and printable statements.
          </p>
        </div>
        {canEdit && (
          <Button
            variant="primary"
            onClick={() => {
              setInvPatientId(patients[0]?.id || '');
              setInvRef('Administrative Service');
              setInvDiscount(0);
              setInvNotes('');
              setLineItems([{ description: 'Administrative desk fee', quantity: 1, unitPrice: 120 }]);
              setCreateOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Create Invoice
          </Button>
        )}
      </div>

      {notice && (
        <div className="no-print">
          <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
        </div>
      )}

      <Card className="no-print">
        <div className="p-4 border-b border-[#E5E3DC] flex items-center gap-1">
          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            {['All', 'Unpaid', 'Partial', 'Paid', 'Void'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  statusFilter === s ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {invoices.length === 0 ? (
          <EmptyState
            title="No invoices found"
            description="Create an administrative invoice to simulate billing statements."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                  <th className="px-4 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Patient</th>
                  <th className="px-4 py-3 font-medium">Issued / Due</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-4 py-3 font-medium text-right">Balance</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-[#222A2A]">{inv.id}</p>
                      <p className="text-[11px] text-[#596363]">{inv.serviceRef}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#222A2A]">{inv.patientName}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-[#596363]">
                      {inv.issuedDate} / {inv.dueDate}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-[#222A2A]">
                      {currency}
                      {inv.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-xs font-semibold text-[#222A2A]">
                      {currency}
                      {inv.balanceDue.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={inv.status}
                        tone={
                          inv.status === 'Paid'
                            ? 'teal'
                            : inv.status === 'Partial'
                              ? 'orange'
                              : inv.status === 'Void'
                                ? 'neutral'
                                : 'red'
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {canEdit && inv.balanceDue > 0 && inv.status !== 'Void' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setPayTarget(inv);
                              setPayAmount(inv.balanceDue);
                              setPayMethod('Card');
                              setPayRef('');
                            }}
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPrintTarget(inv)}
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Statement
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        title="Create Administrative Invoice"
        subtitle="Totals are verified and recalculated on the server upon submission."
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Patient" required>
              <Select
                value={invPatientId}
                onChange={(e) => setInvPatientId(e.target.value)}
                required
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Service Reference" required>
              <Input
                value={invRef}
                onChange={(e) => setInvRef(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#222A2A]">Line Items</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setLineItems([
                    ...lineItems,
                    { description: '', quantity: 1, unitPrice: 0 },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add Row
              </Button>
            </div>
            {lineItems.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <Input
                    placeholder="Service description"
                    value={it.description}
                    onChange={(e) => {
                      const next = [...lineItems];
                      next[idx].description = e.target.value;
                      setLineItems(next);
                    }}
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) => {
                      const next = [...lineItems];
                      next[idx].quantity = Number(e.target.value);
                      setLineItems(next);
                    }}
                    required
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={it.unitPrice}
                    onChange={(e) => {
                      const next = [...lineItems];
                      next[idx].unitPrice = Number(e.target.value);
                      setLineItems(next);
                    }}
                    required
                  />
                </div>
                <div className="col-span-1 text-right">
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}
                      className="text-[#B43B3B] hover:opacity-80 cursor-pointer p-1"
                      aria-label="Remove line item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E5E3DC]">
            <Field label={`Discount (${currency})`}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={invDiscount}
                onChange={(e) => setInvDiscount(Number(e.target.value))}
              />
            </Field>
            <div className="text-xs space-y-1 text-right self-end font-mono tabular-nums">
              <p className="text-[#596363]">
                Subtotal: {currency}
                {previewSubtotal.toFixed(2)}
              </p>
              <p className="text-[#596363]">
                Tax ({taxRate}%): {currency}
                {previewTax.toFixed(2)}
              </p>
              <p className="text-base font-bold text-[#222A2A]">
                Total: {currency}
                {previewTotal.toFixed(2)}
              </p>
            </div>
          </div>

          <Field label="Notes">
            <Input value={invNotes} onChange={(e) => setInvNotes(e.target.value)} />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Issue Invoice
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        title={payTarget ? `Record Payment — ${payTarget.id}` : ''}
        subtitle={
          payTarget
            ? `Balance due: ${currency}${payTarget.balanceDue.toFixed(2)}`
            : ''
        }
        onClose={() => setPayTarget(null)}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <Field label={`Payment Amount (${currency})`} required>
            <Input
              type="number"
              min={0.01}
              step="0.01"
              max={payTarget?.balanceDue}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              required
            />
          </Field>
          <Field label="Method">
            <Select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])}
            >
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Insurance Sim">Insurance Sim</option>
            </Select>
          </Field>
          <Field label="Reference Code">
            <Input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="SIM-REF-1001"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Record Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Printable Billing Statement (renders in modal on screen and clean full page on print) */}
      {printTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#182020]/50 flex items-center justify-center p-4 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPrintTarget(null);
          }}
        >
          <div className="bg-white border border-[#E5E3DC] rounded-xl max-w-2xl w-full p-8 print-container">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E3DC] pb-6">
              <div>
                <h3 className="text-xl font-bold text-[#222A2A]">
                  {settings?.hospitalName || 'MediCore General (Simulation Campus)'}
                </h3>
                <p className="text-xs text-[#596363] mt-1">{settings?.address}</p>
                <p className="text-xs text-[#596363]">
                  {settings?.phone} · {settings?.email}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-[#C26B27]">
                  ADMINISTRATIVE STATEMENT (SIM)
                </p>
                <p className="font-mono text-base font-bold text-[#222A2A] mt-1">
                  {printTarget.id}
                </p>
                <p className="text-xs text-[#596363]">Issued: {printTarget.issuedDate}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 py-5 text-xs">
              <div>
                <p className="text-[#596363]">Billed To (Fictional)</p>
                <p className="text-sm font-semibold text-[#222A2A] mt-0.5">
                  {printTarget.patientName}
                </p>
                <p className="text-[#596363]">{printTarget.patientId}</p>
                <p className="text-[#596363]">{printTarget.patientPhone}</p>
              </div>
              <div className="text-right">
                <p className="text-[#596363]">Reference</p>
                <p className="font-medium text-[#222A2A] mt-0.5">{printTarget.serviceRef}</p>
                <p className="text-[#596363] mt-1">Due: {printTarget.dueDate}</p>
                <p className="text-[#596363]">Status: {printTarget.status}</p>
              </div>
            </div>

            <table className="w-full text-xs border-y border-[#E5E3DC]">
              <thead>
                <tr className="text-left text-[#596363] border-b border-[#E5E3DC]">
                  <th className="py-2.5 font-medium">Description</th>
                  <th className="py-2.5 font-medium text-right">Qty</th>
                  <th className="py-2.5 font-medium text-right">Unit Price</th>
                  <th className="py-2.5 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {printTarget.items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2.5 text-[#222A2A]">{it.description}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{it.quantity}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {currency}
                      {it.unitPrice.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-medium">
                      {currency}
                      {it.lineTotal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 ml-auto max-w-xs space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#596363]">Subtotal</span>
                <span>
                  {currency}
                  {printTarget.subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#596363]">Discount</span>
                <span>
                  −{currency}
                  {printTarget.discountAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#596363]">Tax ({printTarget.taxRate}%)</span>
                <span>
                  {currency}
                  {printTarget.taxAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E3DC] text-sm font-bold text-[#222A2A]">
                <span>Total</span>
                <span>
                  {currency}
                  {printTarget.totalAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-[#0F766E]">
                <span>Paid</span>
                <span>
                  {currency}
                  {printTarget.paidAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-[#A6581D]">
                <span>Balance Due</span>
                <span>
                  {currency}
                  {printTarget.balanceDue.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="mt-8 pt-4 border-t border-[#E5E3DC] text-[11px] text-[#596363]">
              Educational simulator statement using fictional data. Not a real medical bill.
            </p>

            <div className="mt-6 flex justify-end gap-2 no-print">
              <Button variant="secondary" onClick={() => setPrintTarget(null)}>
                Close
              </Button>
              <Button variant="primary" onClick={() => window.print()}>
                <Printer className="w-4 h-4" />
                Print Statement
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
