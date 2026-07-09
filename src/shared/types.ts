export type AccountType =
  | 'asset_current'
  | 'asset_investment'
  | 'asset_fixed'
  | 'asset_other'
  | 'liability_short'
  | 'liability_long';

export const ACCOUNT_TYPE_CATEGORY: Record<AccountType, 'asset' | 'liability'> = {
  asset_current: 'asset',
  asset_investment: 'asset',
  asset_fixed: 'asset',
  asset_other: 'asset',
  liability_short: 'liability',
  liability_long: 'liability',
};

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  asset_current: '流动资产',
  asset_investment: '投资资产',
  asset_fixed: '固定资产',
  asset_other: '其他资产',
  liability_short: '短期负债',
  liability_long: '长期负债',
};

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  currency: string;
  balance: number;
  created_at: string;
  archived: number;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  currency?: string;
  initialBalance?: number;
}

export interface Transaction {
  id: number;
  account_id: number;
  amount: number;
  balance_after: number;
  note: string | null;
  occurred_at: string;
  created_at: string;
}

export interface TransactionInput {
  account_id: number;
  amount: number;
  note?: string;
  occurred_at?: string;
}

export interface Snapshot {
  id: number;
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
  recorded_at: string;
  note: string | null;
}

export interface Summary {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  byType: Array<{ type: AccountType; total: number; count: number }>;
  recentTransactions: Transaction[];
}

export interface BackupData {
  exported_at: string;
  accounts: Account[];
  transactions: Transaction[];
  snapshots: Snapshot[];
}
