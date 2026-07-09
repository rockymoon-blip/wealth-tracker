import { Router } from 'express';
import { db } from '../db/index.js';
import type { Account, BackupData, Snapshot, Transaction } from '@shared/types';

export const backupRouter = Router();

backupRouter.get('/export', (_req, res) => {
  const accounts = db.prepare('SELECT * FROM accounts').all() as Account[];
  const transactions = db.prepare('SELECT * FROM transactions').all() as Transaction[];
  const snapshots = db.prepare('SELECT * FROM snapshots').all() as Snapshot[];

  const payload: BackupData = {
    exported_at: new Date().toISOString(),
    accounts,
    transactions,
    snapshots,
  };

  res.setHeader('Content-Disposition', `attachment; filename="wealth-tracker-${Date.now()}.json"`);
  res.json(payload);
});

backupRouter.post('/import', (req, res) => {
  const data = req.body as BackupData;
  if (!data?.accounts || !data?.transactions) {
    res.status(400).json({ error: '备份文件格式不正确' });
    return;
  }

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM transactions').run();
    db.prepare('DELETE FROM snapshots').run();
    db.prepare('DELETE FROM accounts').run();

    const insertAccount = db.prepare(
      `INSERT INTO accounts (id, name, type, currency, balance, created_at, archived)
       VALUES (@id, @name, @type, @currency, @balance, @created_at, @archived)`,
    );
    for (const a of data.accounts) insertAccount.run(a);

    const insertTx = db.prepare(
      `INSERT INTO transactions (id, account_id, amount, balance_after, note, occurred_at, created_at)
       VALUES (@id, @account_id, @amount, @balance_after, @note, @occurred_at, @created_at)`,
    );
    for (const t of data.transactions) insertTx.run(t);

    if (data.snapshots?.length) {
      const insertSnap = db.prepare(
        `INSERT INTO snapshots (id, total_assets, total_liabilities, net_worth, recorded_at, note)
         VALUES (@id, @total_assets, @total_liabilities, @net_worth, @recorded_at, @note)`,
      );
      for (const s of data.snapshots) insertSnap.run(s);
    }
  });

  try {
    tx();
    res.json({ ok: true, accounts: data.accounts.length, transactions: data.transactions.length });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});
