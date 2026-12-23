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
