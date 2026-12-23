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
