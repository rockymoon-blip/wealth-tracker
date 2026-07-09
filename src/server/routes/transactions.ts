import { Router } from 'express';
import { db } from '../db/index.js';
import type { Transaction, TransactionInput } from '@shared/types';

export const transactionsRouter = Router();

transactionsRouter.get('/', (req, res) => {
  const limit = Number(req.query.limit ?? 100);
  const rows = db
    .prepare('SELECT * FROM transactions ORDER BY occurred_at DESC, id DESC LIMIT ?')
    .all(limit) as Transaction[];
  res.json(rows);
});

transactionsRouter.post('/', (req, res) => {
  const { account_id, amount, note, occurred_at } = req.body as TransactionInput;
  if (!account_id || !amount || amount === 0) {
    res.status(400).json({ error: 'account_id 和非零 amount 必填' });
    return;
  }

  const tx = db.transaction(() => {
    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(account_id) as
      | { id: number; balance: number }
      | undefined;
    if (!account) throw new Error('账户不存在');

    const newBalance = account.balance + amount;
    db.prepare('UPDATE accounts SET balance = ? WHERE id = ?').run(newBalance, account_id);

    const info = db
      .prepare(
        `INSERT INTO transactions (account_id, amount, balance_after, note, occurred_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(account_id, amount, newBalance, note ?? null, occurred_at ?? new Date().toISOString());

    return db.prepare('SELECT * FROM transactions WHERE id = ?').get(info.lastInsertRowid) as Transaction;
  });

  try {
    const created = tx();
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

transactionsRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const tx = db.transaction(() => {
    const t = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as
      | Transaction
      | undefined;
    if (!t) throw new Error('流水不存在');
    db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(t.amount, t.account_id);
    db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
  });

  try {
    tx();
    res.status(204).send();
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});
