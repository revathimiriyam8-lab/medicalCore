import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import type { InventoryItem, StockTransaction, UserRole } from '../../../shared/types';
import { apiRequest } from '../../lib/api';
import {
  Button,
  Card,
  Field,
  Input,
  Modal,
  NoticeBanner,
  Select,
  StatusText,
} from '../ui/Primitives';

interface EnrichedItem extends InventoryItem {
  isLowStock: boolean;
  expiryFlag: 'OK' | 'Expiring Soon' | 'Expired';
  daysUntilExpiry: number;
}

export function InventoryView({ role }: { role: UserRole }) {
  const canAdjust = role === 'Administrator' || role === 'Nurse';

  const [items, setItems] = useState<EnrichedItem[]>([]);
  const [txns, setTxns] = useState<Array<StockTransaction & { itemName: string }>>([]);
  const [alerts, setAlerts] = useState({ lowStockCount: 0, expiringSoonCount: 0, expiredCount: 0 });
  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'expiry'>('all');
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const [addModal, setAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    category: 'Consumables' as InventoryItem['category'],
    quantity: 50,
    unit: 'units',
    batchRef: '',
    expiryDate: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
    reorderLevel: 20,
    unitCost: 5,
  });

  const [moveTarget, setMoveTarget] = useState<EnrichedItem | null>(null);
  const [moveType, setMoveType] = useState<'IN' | 'OUT'>('IN');
  const [moveQty, setMoveQty] = useState(10);
  const [moveReason, setMoveReason] = useState('');

  const loadData = useCallback(() => {
    apiRequest<{
      items: EnrichedItem[];
      transactions: Array<StockTransaction & { itemName: string }>;
      alerts: { lowStockCount: number; expiringSoonCount: number; expiredCount: number };
    }>('/api/inventory')
      .then((res) => {
        setItems(res.items);
        setTxns(res.transactions);
        setAlerts(res.alerts);
      })
      .catch((err) => setNotice({ type: 'error', message: err.message }));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/inventory', { method: 'POST', body: JSON.stringify(addForm) });
      setAddModal(false);
      setNotice({ type: 'success', message: 'Stock item registered.' });
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!moveTarget) return;
    try {
      await apiRequest(`/api/inventory/${moveTarget.id}/movement`, {
        method: 'POST',
        body: JSON.stringify({ type: moveType, quantity: moveQty, reason: moveReason }),
      });
      setMoveTarget(null);
      setMoveReason('');
      setNotice({
        type: 'success',
        message: `Recorded stock ${moveType} (${moveQty} ${moveTarget.unit}) for ${moveTarget.name}.`,
      });
      loadData();
    } catch (err) {
      setNotice({ type: 'error', message: err instanceof Error ? err.message : 'Failed.' });
    }
  }

  const visibleItems = items.filter((item) => {
    if (filterMode === 'low') return item.isLowStock;
    if (filterMode === 'expiry') return item.expiryFlag !== 'OK';
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222A2A]">Pharmacy & Inventory Control</h2>
          <p className="text-xs text-[#596363] mt-1">
            Stock-control simulation only. No prescribing, dosing, or clinical recommendation features.
          </p>
        </div>
        {canAdjust && (
          <Button variant="primary" onClick={() => setAddModal(true)}>
            <Plus className="w-4 h-4" />
            Add Stock Item
          </Button>
        )}
      </div>

      {notice && (
        <NoticeBanner type={notice.type} message={notice.message} onDismiss={() => setNotice(null)} />
      )}

      {/* Alert Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Low-Stock Alerts</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#A6581D] mt-1">
            {alerts.lowStockCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Expiring ≤ 30 Days</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#A6581D] mt-1">
            {alerts.expiringSoonCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#596363]">Expired Batches</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B43B3B] mt-1">
            {alerts.expiredCount}
          </p>
        </Card>
      </div>

      <Card>
        <div className="p-4 border-b border-[#E5E3DC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            {[
              { id: 'all', label: `All Items (${items.length})` },
              { id: 'low', label: `Low Stock (${alerts.lowStockCount})` },
              { id: 'expiry', label: `Expiry Review (${alerts.expiringSoonCount + alerts.expiredCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterMode(t.id as 'all' | 'low' | 'expiry')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  filterMode === t.id ? 'bg-white text-[#222A2A] shadow-xs' : 'text-[#596363]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E3DC] text-left text-xs text-[#596363]">
                <th className="px-4 py-3 font-medium">Product & Batch</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium text-right">Qty / Reorder</th>
                <th className="px-4 py-3 font-medium">Expiry</th>
                <th className="px-4 py-3 font-medium">Flags</th>
                {canAdjust && <th className="px-4 py-3 font-medium text-right">Stock Move</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E3DC]">
              {visibleItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF9F6]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#222A2A]">{item.name}</p>
                    <p className="text-[11px] font-mono text-[#596363]">
                      {item.id} · Batch {item.batchRef}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#596363]">{item.category}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs">
                    <span className={item.isLowStock ? 'font-bold text-[#A6581D]' : 'text-[#222A2A]'}>
                      {item.quantity}
                    </span>
                    <span className="text-[#596363]"> / {item.reorderLevel} {item.unit}</span>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-xs text-[#596363]">
                    {item.expiryDate}
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    {item.isLowStock && <StatusText label="Low Stock" tone="orange" />}
                    {item.expiryFlag === 'Expired' && <StatusText label="Expired" tone="red" />}
                    {item.expiryFlag === 'Expiring Soon' && (
                      <StatusText label={`Exp. ${item.daysUntilExpiry}d`} tone="orange" />
                    )}
                    {!item.isLowStock && item.expiryFlag === 'OK' && (
                      <StatusText label="Nominal" tone="teal" />
                    )}
                  </td>
                  {canAdjust && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setMoveTarget(item);
                            setMoveType('IN');
                            setMoveQty(10);
                          }}
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5 text-[#0F766E]" />
                          In
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setMoveTarget(item);
                            setMoveType('OUT');
                            setMoveQty(1);
                          }}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#A6581D]" />
                          Out
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Stock Movement Log */}
      <Card>
        <div className="px-5 py-3.5 border-b border-[#E5E3DC]">
          <h3 className="text-sm font-semibold text-[#222A2A]">Recent Stock Ledger</h3>
        </div>
        <div className="divide-y divide-[#E5E3DC]">
          {txns.slice(0, 10).map((t) => (
            <div key={t.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-mono text-[#596363] mr-2">{t.recordedAt}</span>
                <span className="font-semibold text-[#222A2A]">{t.itemName}</span>
                <span className="text-[#596363] ml-2">· {t.reason}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#596363]">{t.recordedBy}</span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    t.type === 'IN' ? 'text-[#0F766E]' : 'text-[#A6581D]'
                  }`}
                >
                  {t.type === 'IN' ? '+' : '−'}
                  {t.quantity}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={addModal} title="Add Stock Item" onClose={() => setAddModal(false)}>
        <form onSubmit={handleAddItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Product Name" required>
              <Input
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Category">
              <Select
                value={addForm.category}
                onChange={(e) =>
                  setAddForm({ ...addForm, category: e.target.value as InventoryItem['category'] })
                }
              >
                <option value="Consumables">Consumables</option>
                <option value="Bandages & Dressings">Bandages & Dressings</option>
                <option value="IV Fluids">IV Fluids</option>
                <option value="Antiseptic Stock">Antiseptic Stock</option>
                <option value="Analgesic Stock">Analgesic Stock</option>
                <option value="Oral Stock">Oral Stock</option>
                <option value="Cold-Chain Stock">Cold-Chain Stock</option>
              </Select>
            </Field>
            <Field label="Initial Quantity" required>
              <Input
                type="number"
                min={0}
                value={addForm.quantity}
                onChange={(e) => setAddForm({ ...addForm, quantity: Number(e.target.value) })}
                required
              />
            </Field>
            <Field label="Unit" required>
              <Input
                value={addForm.unit}
                onChange={(e) => setAddForm({ ...addForm, unit: e.target.value })}
                placeholder="boxes, bags, packs"
                required
              />
            </Field>
            <Field label="Batch Reference">
              <Input
                value={addForm.batchRef}
                onChange={(e) => setAddForm({ ...addForm, batchRef: e.target.value })}
                placeholder="Auto-generated if blank"
              />
            </Field>
            <Field label="Expiry Date" required>
              <Input
                type="date"
                value={addForm.expiryDate}
                onChange={(e) => setAddForm({ ...addForm, expiryDate: e.target.value })}
                required
              />
            </Field>
            <Field label="Reorder Level" required>
              <Input
                type="number"
                min={0}
                value={addForm.reorderLevel}
                onChange={(e) =>
                  setAddForm({ ...addForm, reorderLevel: Number(e.target.value) })
                }
                required
              />
            </Field>
            <Field label="Unit Cost ($)">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={addForm.unitCost}
                onChange={(e) => setAddForm({ ...addForm, unitCost: Number(e.target.value) })}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setAddModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Stock Item
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(moveTarget)}
        title={moveTarget ? `Stock ${moveType === 'IN' ? 'In' : 'Out'} — ${moveTarget.name}` : ''}
        subtitle={
          moveTarget
            ? `Available: ${moveTarget.quantity} ${moveTarget.unit} · Batch ${moveTarget.batchRef}`
            : ''
        }
        onClose={() => setMoveTarget(null)}
      >
        <form onSubmit={handleMovement} className="space-y-4">
          <Field label="Quantity" required>
            <Input
              type="number"
              min={1}
              max={moveType === 'OUT' && moveTarget ? moveTarget.quantity : undefined}
              value={moveQty}
              onChange={(e) => setMoveQty(Number(e.target.value))}
              required
            />
          </Field>
          <Field label="Reason / Transfer Note">
            <Input
              value={moveReason}
              onChange={(e) => setMoveReason(e.target.value)}
              placeholder={moveType === 'IN' ? 'Supplier delivery (sim)' : 'Ward restock transfer'}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setMoveTarget(null)}>
              Cancel
            </Button>
            <Button variant={moveType === 'IN' ? 'primary' : 'accent'} type="submit">
              Confirm Stock {moveType}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
