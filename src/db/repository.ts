import { getDb } from './database';
import { CURRENCIES, getFallbackRate } from '../constants/currencies';
import {
  Account,
  AccountType,
  AppSettings,
  Category,
  ExchangeRate,
  ThemeMode,
  Transaction,
  TransactionType,
} from '../types/finance';
import { generateId, nowIso } from '../utils/format';

interface SettingRow {
  key: string;
  value: string;
}

interface AccountRow {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initial_balance: number;
  current_balance: number;
  archived: number;
  created_at: string;
}

interface CategoryRow {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color_key: 'income' | 'expense' | 'accent' | 'muted';
  is_default: number;
}

interface ExchangeRateRow {
  code: string;
  rate_from_base: number;
  is_manual: number;
  updated_at: string;
}

interface TransactionRow {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  account_id: string;
  to_account_id: string | null;
  to_amount: number | null;
  category_id: string | null;
  note: string;
  tags: string;
  date: string;
  created_at: string;
}

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<SettingRow>('SELECT key, value FROM settings');
  const map = new Map<string, string>(rows.map((r) => [r.key, r.value]));

  const rawTheme = (map.get('theme_mode') ?? 'system') as ThemeMode;

  return {
    baseCurrency: map.get('base_currency') || 'BOB',
    themeMode: VALID_THEMES.has(rawTheme) ? rawTheme : 'system',
    discreetMode: map.get('discreet_mode') === '1',
    biometricEnabled: map.get('biometric_enabled') === '1',
    notificationsEnabled: map.get('notifications_enabled') !== '0',
    budgetAlertsEnabled: map.get('budget_alerts_enabled') !== '0',
    onboardingDone: map.get('onboarding_done') === '1',
    lastRatesSync: map.get('last_rates_sync') || null,
  };
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
  if (patch.baseCurrency !== undefined) {
    await setSetting('base_currency', patch.baseCurrency.toUpperCase());
  }
  if (patch.themeMode !== undefined) {
    await setSetting('theme_mode', patch.themeMode);
  }
  if (patch.discreetMode !== undefined) {
    await setSetting('discreet_mode', patch.discreetMode ? '1' : '0');
  }
  if (patch.biometricEnabled !== undefined) {
    await setSetting('biometric_enabled', patch.biometricEnabled ? '1' : '0');
  }
  if (patch.notificationsEnabled !== undefined) {
    await setSetting('notifications_enabled', patch.notificationsEnabled ? '1' : '0');
  }
  if (patch.budgetAlertsEnabled !== undefined) {
    await setSetting('budget_alerts_enabled', patch.budgetAlertsEnabled ? '1' : '0');
  }
  if (patch.onboardingDone !== undefined) {
    await setSetting('onboarding_done', patch.onboardingDone ? '1' : '0');
  }
  if (patch.lastRatesSync !== undefined) {
    await setSetting('last_rates_sync', patch.lastRatesSync ?? '');
  }
}

export async function getExchangeRates(): Promise<ExchangeRate[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ExchangeRateRow>(
    'SELECT code, rate_from_base, is_manual, updated_at FROM exchange_rates ORDER BY code ASC'
  );
  return rows.map((r) => ({
    code: r.code,
    rateFromBase: r.rate_from_base,
    isManual: r.is_manual === 1,
    updatedAt: r.updated_at,
  }));
}

/**
 * Re-anchors all exchange rates when the user switches the base currency.
 * Preserves manual rates by converting them relative to the new base currency.
 */
export async function changeBaseCurrency(newBase: string): Promise<void> {
  const upperBase = newBase.toUpperCase();
  const db = await getDb();
  const existing = await getExchangeRates();
  const map = new Map(existing.map((r) => [r.code, r]));
  const newBaseRateFromOld = map.get(upperBase)?.rateFromBase;
  const ts = nowIso();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      ['base_currency', upperBase]
    );

    for (const cur of CURRENCIES) {
      const old = map.get(cur.code);
      let nextRate = getFallbackRate(upperBase, cur.code);
      let keepManual = 0;

      if (cur.code === upperBase) {
        nextRate = 1;
        keepManual = 0;
      } else if (old && newBaseRateFromOld && newBaseRateFromOld > 0 && Number.isFinite(old.rateFromBase)) {
        nextRate = old.rateFromBase / newBaseRateFromOld;
        keepManual = old.isManual ? 1 : 0;
      }

      await db.runAsync(
        `INSERT INTO exchange_rates (code, rate_from_base, is_manual, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET
           rate_from_base = excluded.rate_from_base,
           is_manual = excluded.is_manual,
           updated_at = excluded.updated_at`,
        [cur.code, nextRate, keepManual, ts]
      );
    }
  });
}

export async function setManualExchangeRate(code: string, rateFromBase: number): Promise<void> {
  if (!Number.isFinite(rateFromBase) || rateFromBase <= 0) {
    throw new Error('La tasa de cambio debe ser un número positivo.');
  }
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO exchange_rates (code, rate_from_base, is_manual, updated_at)
     VALUES (?, ?, 1, ?)
     ON CONFLICT(code) DO UPDATE SET
       rate_from_base = excluded.rate_from_base,
       is_manual = 1,
       updated_at = excluded.updated_at`,
    [code.toUpperCase(), rateFromBase, nowIso()]
  );
}

export async function clearManualExchangeRate(code: string, baseCurrency: string): Promise<void> {
  const db = await getDb();
  const fallback = getFallbackRate(baseCurrency, code);
  await db.runAsync(
    'UPDATE exchange_rates SET is_manual = 0, rate_from_base = ?, updated_at = ? WHERE code = ?',
    [fallback, nowIso(), code.toUpperCase()]
  );
}

export async function bulkUpsertAutoRates(
  ratesFromBase: Record<string, number>,
  baseCurrency: string
): Promise<{ updated: number; skippedManual: number }> {
  const db = await getDb();
  const existing = await getExchangeRates();
  const manualCodes = new Set(existing.filter((r) => r.isManual).map((r) => r.code));
  const ts = nowIso();
  const upperBase = baseCurrency.toUpperCase();
  let updated = 0;
  let skippedManual = 0;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO exchange_rates (code, rate_from_base, is_manual, updated_at)
       VALUES (?, 1, 0, ?)
       ON CONFLICT(code) DO UPDATE SET rate_from_base = 1, is_manual = 0, updated_at = excluded.updated_at`,
      [upperBase, ts]
    );

    for (const cur of CURRENCIES) {
      if (cur.code === upperBase) continue;
      if (manualCodes.has(cur.code)) {
        skippedManual += 1;
        continue;
      }
      const value = ratesFromBase[cur.code];
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        await db.runAsync(
          `INSERT INTO exchange_rates (code, rate_from_base, is_manual, updated_at)
           VALUES (?, ?, 0, ?)
           ON CONFLICT(code) DO UPDATE SET
             rate_from_base = excluded.rate_from_base,
             is_manual = 0,
             updated_at = excluded.updated_at`,
          [cur.code, value, ts]
        );
        updated += 1;
      }
    }

    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      ['last_rates_sync', ts]
    );
  });

  return { updated, skippedManual };
}

export async function getCategories(): Promise<Category[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT id, name, type, icon, color_key, is_default FROM categories ORDER BY type ASC, name ASC'
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    icon: r.icon,
    colorKey: r.color_key,
    isDefault: r.is_default === 1,
  }));
}

export async function getAccounts(includeArchived = false): Promise<Account[]> {
  const db = await getDb();
  const rows = includeArchived
    ? await db.getAllAsync<AccountRow>('SELECT * FROM accounts ORDER BY archived ASC, created_at ASC')
    : await db.getAllAsync<AccountRow>('SELECT * FROM accounts WHERE archived = 0 ORDER BY created_at ASC');

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    currency: r.currency,
    initialBalance: r.initial_balance,
    currentBalance: r.current_balance,
    archived: r.archived === 1,
    createdAt: r.created_at,
  }));
}

export async function createAccount(input: {
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
}): Promise<Account> {
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error('Ingresa un nombre para la cuenta.');
  }
  const balance = Number.isFinite(input.initialBalance) ? input.initialBalance : 0;
  const account: Account = {
    id: generateId('acc'),
    name: cleanName,
    type: input.type,
    currency: input.currency.toUpperCase(),
    initialBalance: balance,
    currentBalance: balance,
    archived: false,
    createdAt: nowIso(),
  };

  const db = await getDb();
  await db.runAsync(
    `INSERT INTO accounts (id, name, type, currency, initial_balance, current_balance, archived, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      account.id,
      account.name,
      account.type,
      account.currency,
      account.initialBalance,
      account.currentBalance,
      account.createdAt,
    ]
  );

  return account;
}

export async function getRecentTransactions(limit = 10): Promise<Transaction[]> {
  const db = await getDb();
  const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
  const rows = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM transactions ORDER BY date DESC, created_at DESC LIMIT ?',
    [safeLimit]
  );
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: r.amount,
    currency: r.currency,
    accountId: r.account_id,
    toAccountId: r.to_account_id,
    toAmount: r.to_amount,
    categoryId: r.category_id,
    note: r.note,
    tags: r.tags,
    date: r.date,
    createdAt: r.created_at,
  }));
}
