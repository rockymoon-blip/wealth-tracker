import type {
  Account,
  AccountInput,
  BackupData,
  Snapshot,
  Summary,
  Transaction,
  TransactionInput,
} from '@shared/types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  listAccounts: () => request<Account[]>('/accounts'),
  createAccount: (data: AccountInput) =>
    request<Account>('/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id: number, data: Partial<AccountInput>) =>
    request<Account>(`/accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAccount: (id: number) => request<void>(`/accounts/${id}`, { method: 'DELETE' }),

  listTransactions: (limit = 100) =>
    request<Transaction[]>(`/transactions?limit=${limit}`),
  createTransaction: (data: TransactionInput) =>
    request<Transaction>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  deleteTransaction: (id: number) =>
    request<void>(`/transactions/${id}`, { method: 'DELETE' }),

  getSummary: () => request<Summary>('/summary'),
  getTrend: () => request<Snapshot[]>('/summary/trend'),
  takeSnapshot: (note?: string) =>
    request<Snapshot>('/summary/snapshot', { method: 'POST', body: JSON.stringify({ note }) }),

  exportBackup: () => request<BackupData>('/backup/export'),
  importBackup: (data: BackupData) =>
    request<{ ok: boolean }>('/backup/import', { method: 'POST', body: JSON.stringify(data) }),
};
