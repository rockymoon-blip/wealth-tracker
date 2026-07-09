import { Router } from 'express';
import { db } from '../db/index.js';
import { ACCOUNT_TYPE_CATEGORY, type AccountType, type Summary, type Transaction } from '@shared/types';

export const summaryRouter = Router();

summaryRouter.get('/', (_req, res) => {
  const accounts = db
    .prepare('SELECT * FROM accounts WHERE archived = 0')
    .all() as Array<{ type: AccountType; balance: number }>;

  let totalAssets = 0;
  let totalLiabilities = 0;
  const byTypeMap = new Map<AccountType, { total: number; count: number }>();

  for (const a of accounts) {
    const isAsset = ACCOUNT_TYPE_CATEGORY[a.type] === 'asset';
    const signed = isAsset ? a.balance : -a.balance;
    if (isAsset) totalAssets += a.balance;
    else totalLiabilities += Math.abs(a.balance);

    const entry = byTypeMap.get(a.type) ?? { total: 0, count: 0 };
    entry.total += signed;
    entry.count += 1;
    byTypeMap.set(a.type, entry);
  }

  const recent = db
    .prepare('SELECT * FROM transactions ORDER BY occurred_at DESC, id DESC LIMIT 10')
    .all() as Transaction[];

  const summary: Summary = {
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
    byType: Array.from(byTypeMap.entries()).map(([type, v]) => ({ type, ...v })),
    recentTransactions: recent,
  };

  res.json(summary);
});

summaryRouter.get('/trend', (_req, res) => {
  const snapshots = db
    .prepare('SELECT * FROM snapshots ORDER BY recorded_at DESC LIMIT 12')
    .all() as Array<{
    id: number;
    total_assets: number;
    total_liabilities: number;
    net_worth: number;
    recorded_at: string;
  }>;
  res.json(snapshots.reverse());
});

summaryRouter.post('/snapshot', (req, res) => {
  const { note } = req.body as { note?: string };
  const accounts = db
    .prepare('SELECT * FROM accounts WHERE archived = 0')
    .all() as Array<{ type: AccountType; balance: number }>;

  let totalAssets = 0;
  let totalLiabilities = 0;
  for (const a of accounts) {
    if (ACCOUNT_TYPE_CATEGORY[a.type] === 'asset') totalAssets += a.balance;
    else totalLiabilities += Math.abs(a.balance);
  }

  const info = db
    .prepare(
      `INSERT INTO snapshots (total_assets, total_liabilities, net_worth, recorded_at, note)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(totalAssets, totalLiabilities, totalAssets - totalLiabilities, new Date().toISOString(), note ?? null);

  res.status(201).json(db.prepare('SELECT * FROM snapshots WHERE id = ?').get(info.lastInsertRowid));
});
