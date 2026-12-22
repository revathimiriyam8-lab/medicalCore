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
    alerts: {
      lowStockCount: enriched.filter((i) => i.isLowStock).length,
      expiringSoonCount: enriched.filter((i) => i.expiryFlag === 'Expiring Soon').length,
      expiredCount: enriched.filter((i) => i.expiryFlag === 'Expired').length,
    },
  };
}

export async function createInventoryItem(
  input: Partial<InventoryItem>,
  actor: PublicUser,
): Promise<InventoryItem> {
  if (!input.name || input.name.trim().length < 2) {
    throw new Error('Product name is required.');
  }
  const quantity = Number(input.quantity);
  const reorderLevel = Number(input.reorderLevel);
  const unitCost = Number(input.unitCost ?? 0);
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error('Quantity must be a non-negative number.');
  }
  if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
    throw new Error('Reorder level must be a non-negative number.');
  }
  if (!input.expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.expiryDate)) {
    throw new Error('Expiry date must be in YYYY-MM-DD format.');
  }

  const today = new Date().toISOString().slice(0, 10);
  const item: InventoryItem = {
    id: makeId('INV'),
    name: input.name.trim(),
    category:
      input.category && VALID_CATEGORIES.includes(input.category)
        ? input.category
        : 'Consumables',
    quantity: Math.floor(quantity),
    unit: (input.unit || 'units').trim(),
    batchRef: (input.batchRef || makeId('BCH')).trim().toUpperCase(),
    expiryDate: input.expiryDate,
    reorderLevel: Math.floor(reorderLevel),
    unitCost: Math.max(0, Math.round(unitCost * 100) / 100),
    updatedAt: today,
  };

  return withStorageLock(() => {
    const items = readJson<InventoryItem[]>('inventory', []);
    items.push(item);
    writeJson('inventory', items);

    if (item.quantity > 0) {
      const txns = readJson<StockTransaction[]>('stockTransactions', []);
      txns.unshift({
        id: makeId('TXN'),
        itemId: item.id,
        type: 'IN',
        quantity: item.quantity,
        reason: 'Initial stock registration',
        recordedBy: actor.name,
        recordedAt: today,
      });
      writeJson('stockTransactions', txns);
    }

    logActivity(
      actor,
      'Inventory',
      'Added stock item',
      `${item.name} (${item.quantity} ${item.unit})`,
    );
    return item;
  });
}

export async function recordStockMovement(
  itemId: string,
  input: { type: 'IN' | 'OUT'; quantity: number; reason?: string },
  actor: PublicUser,
): Promise<InventoryItem> {
  if (input.type !== 'IN' && input.type !== 'OUT') {
    throw new Error('Movement type must be IN or OUT.');
  }
  const qty = Math.floor(Number(input.quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Quantity must be a positive whole number.');
  }

  return withStorageLock(() => {
    const items = readJson<InventoryItem[]>('inventory', []);
    const idx = items.findIndex((i) => i.id === itemId);
    if (idx === -1) throw new Error('Inventory item not found.');
    const item = items[idx];

    if (input.type === 'OUT' && qty > item.quantity) {
      throw new Error(
        `Insufficient stock. Only ${item.quantity} ${item.unit} available for ${item.name}.`,
      );
    }

    item.quantity = input.type === 'IN' ? item.quantity + qty : item.quantity - qty;
    item.updatedAt = new Date().toISOString().slice(0, 10);
    items[idx] = item;
    writeJson('inventory', items);

    const txns = readJson<StockTransaction[]>('stockTransactions', []);
    txns.unshift({
      id: makeId('TXN'),
      itemId: item.id,
      type: input.type,
      quantity: qty,
      reason: (input.reason || (input.type === 'IN' ? 'Stock replenishment' : 'Department transfer')).trim(),
      recordedBy: actor.name,
      recordedAt: new Date().toISOString().slice(0, 10),
    });
    writeJson('stockTransactions', txns.slice(0, 200));

    logActivity(
      actor,
      'Inventory',
      input.type === 'IN' ? 'Stock in' : 'Stock out',
      `${qty} ${item.unit} · ${item.name}`,
    );
    return item;
  });
}
