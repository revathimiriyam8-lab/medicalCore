import type {
  InventoryItem,
  PublicUser,
  StockTransaction,
} from '../../shared/types.ts';
import { logActivity } from './activityService.ts';
import { makeId, readJson, withStorageLock, writeJson } from './storage.ts';

const VALID_CATEGORIES: InventoryItem['category'][] = [
  'Consumables',
  'Analgesic Stock',
  'Antiseptic Stock',
  'IV Fluids',
  'Bandages & Dressings',
  'Oral Stock',
  'Cold-Chain Stock',
];

export type EnrichedInventoryItem = InventoryItem & {
  isLowStock: boolean;
  expiryFlag: 'OK' | 'Expiring Soon' | 'Expired';
  daysUntilExpiry: number;
};

export function listInventory(): {
  items: EnrichedInventoryItem[];
  transactions: Array<StockTransaction & { itemName: string }>;
  alerts: {
    lowStockCount: number;
    expiringSoonCount: number;
    expiredCount: number;
  };
} {
  const items = readJson<InventoryItem[]>('inventory', []);
  const txns = readJson<StockTransaction[]>('stockTransactions', []);
  const nowMs = new Date().setHours(0, 0, 0, 0);

  const enriched: EnrichedInventoryItem[] = items.map((item) => {
    const expMs = new Date(item.expiryDate + 'T00:00:00').getTime();
    const daysUntilExpiry = Math.round((expMs - nowMs) / (1000 * 60 * 60 * 24));
    const expiryFlag: EnrichedInventoryItem['expiryFlag'] =
      daysUntilExpiry < 0
        ? 'Expired'
        : daysUntilExpiry <= 30
          ? 'Expiring Soon'
          : 'OK';
    return {
      ...item,
      isLowStock: item.quantity <= item.reorderLevel,
      expiryFlag,
      daysUntilExpiry,
    };
  });

  const enrichedTxns = txns.slice(0, 40).map((t) => ({
    ...t,
    itemName: items.find((i) => i.id === t.itemId)?.name || t.itemId,
  }));

  return {
    items: enriched.sort((a, b) => a.name.localeCompare(b.name)),
    transactions: enrichedTxns,
