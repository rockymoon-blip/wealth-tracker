import { Router } from 'express';
import { db } from '../db/index.js';
import type { Account, AccountInput } from '@shared/types';

export const accountsRouter = Router();

accountsRouter.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM accounts WHERE archived = 0 ORDER BY type, name').all() as Account[];
  res.json(rows);
});

accountsRouter.post('/', (req, res) => {
  const { name, type, currency = 'CNY', initialBalance = 0 } = req.body as AccountInput;
  if (!name || !type) {
    res.status(400).json({ error: 'name 和 type 必填' });
    return;
  }
  const info = db
    .prepare('INSERT INTO accounts (name, type, currency, balance) VALUES (?, ?, ?, ?)')
    .run(name, type, currency, initialBalance);
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(info.lastInsertRowid) as Account;

  if (initialBalance !== 0) {
    db.prepare(
      `INSERT INTO transactions (account_id, amount, balance_after, note, occurred_at)
       VALUES (?, ?, ?, ?, datetime('now'))`,
    ).run(account.id, initialBalance, initialBalance, '初始余额');
  }

  res.status(201).json(account);
});

accountsRouter.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const { name, type, currency } = req.body as Partial<AccountInput>;
  const existing = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as Account | undefined;
  if (!existing) {
    res.status(404).json({ error: '账户不存在' });
    return;
  }
  db.prepare(
    `UPDATE accounts SET name = ?, type = ?, currency = ? WHERE id = ?`,
  ).run(name ?? existing.name, type ?? existing.type, currency ?? existing.currency, id);
  const updated = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as Account;
  res.json(updated);
});

accountsRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE accounts SET archived = 1 WHERE id = ?').run(id);
  res.status(204).send();
});
