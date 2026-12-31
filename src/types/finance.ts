export type ThemeMode = 'light' | 'dark' | 'system';

export type AccountType = 'cash' | 'bank' | 'debit' | 'credit' | 'wallet';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type RecurrenceFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';

export interface CurrencyMeta {
  code: string;
  name: string;
  symbol: string;
  region: 'LATAM' | 'Global';
  /** Decimals normally shown for display */
  decimals: number;
  /** Approximate fallback units per 1 USD (used only offline before first sync) */
  fallbackPerUsd: number;
}

export interface ExchangeRate {
  code: string;
  /** Units of `code` per 1 unit of base currency */
  rateFromBase: number;
  isManual: boolean;
  updatedAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
  currentBalance: number;
  archived: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  colorKey: 'income' | 'expense' | 'accent' | 'muted';
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  accountId: string;
  toAccountId?: string | null;
  toAmount?: number | null;
  categoryId?: string | null;
  note: string;
  tags: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string; // YYYY-MM
  limitAmount: number;
  currency: string;
  alertAt80: boolean;
  alertAt100: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  deadline?: string | null;
  createdAt: string;
}

export interface RecurringItem {
  id: string;
  title: string;
  type: 'income' | 'expense';
  amount: number;
  currency: string;
  accountId: string;
  categoryId?: string | null;
  frequency: RecurrenceFrequency;
  nextDueDate: string; // YYYY-MM-DD
  remindDaysBefore: number; // 0 = same day, 1 = day before, -1 = disabled
  active: boolean;
  createdAt: string;
}

export interface TemplateItem {
  id: string;
  title: string;
  type: TransactionType;
  amount?: number | null;
  currency: string;
  accountId: string;
  categoryId?: string | null;
  note: string;
  useCount: number;
}

export interface AppSettings {
  baseCurrency: string;
  themeMode: ThemeMode;
  discreetMode: boolean;
  biometricEnabled: boolean;
  notificationsEnabled: boolean;
  budgetAlertsEnabled: boolean;
  onboardingDone: boolean;
  lastRatesSync: string | null;
}
