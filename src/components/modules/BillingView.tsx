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
