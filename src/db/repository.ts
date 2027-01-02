import { getDb } from './database';
import { CATEGORY_ICON_NAMES } from '../constants/categories';
import { CURRENCIES, getFallbackRate } from '../constants/currencies';
import {
  Account,
  AccountType,
  AppSettings,
  Category,
  ExchangeRate,
  TemplateItem,
  ThemeMode,
  Transaction,
  TransactionType,
} from '../types/finance';
import { generateId, nowIso, todayIso } from '../utils/format';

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

interface TemplateRow {
  id: string;
  title: string;
  type: TransactionType;
  amount: number | null;
  currency: string;
  account_id: string;
  category_id: string | null;
  note: string;
  use_count: number;
}

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);

function mapAccountRow(r: AccountRow): Account {
  return {
    id: r.id,
    name: r.name,
    type: r.type,
    currency: r.currency,
    initialBalance: r.initial_balance,
    currentBalance: r.current_balance,
    archived: r.archived === 1,
    createdAt: r.created_at,
  };
}

function mapTransactionRow(r: TransactionRow): Transaction {
  return {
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
  };
}

function mapTemplateRow(r: TemplateRow): TemplateItem {
  return {
    id: r.id,
    title: r.title,
    type: r.type,
    amount: r.amount,
    currency: r.currency,
    accountId: r.account_id,
    categoryId: r.category_id,
    note: r.note,
    useCount: r.use_count,
  };
}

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

// ---------- Categories (CRUD) ----------

const MAX_CATEGORY_NAME_LENGTH = 40;

function cleanCategoryName(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) throw new Error('Ingresa un título para la categoría.');
  if (clean.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new Error(`El título no puede superar ${MAX_CATEGORY_NAME_LENGTH} caracteres.`);
  }
  return clean;
}

function assertValidCategoryIcon(icon: string): void {
  if (!CATEGORY_ICON_NAMES.includes(icon)) {
    throw new Error('El icono seleccionado no es válido.');
  }
}

async function assertUniqueCategoryName(
  name: string,
  type: 'income' | 'expense',
  excludeId?: string
): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM categories WHERE type = ? AND LOWER(name) = LOWER(?) AND id != ?',
    [type, name, excludeId ?? '']
  );
  if (row) {
    throw new Error(`Ya existe una categoría llamada "${name}" en este tipo.`);
  }
}

export async function createCategory(input: {
  name: string;
  type: 'income' | 'expense';
  icon: string;
}): Promise<Category> {
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new Error('Tipo de categoría no válido.');
  }
  const cleanName = cleanCategoryName(input.name);
  assertValidCategoryIcon(input.icon);
  await assertUniqueCategoryName(cleanName, input.type);

  const category: Category = {
    id: generateId('cat'),
    name: cleanName,
    type: input.type,
    icon: input.icon,
    colorKey: input.type === 'income' ? 'income' : 'expense',
    isDefault: false,
  };

  const db = await getDb();
  await db.runAsync(
    'INSERT INTO categories (id, name, type, icon, color_key, is_default) VALUES (?, ?, ?, ?, ?, 0)',
    [category.id, category.name, category.type, category.icon, category.colorKey]
  );
  return category;
}

export async function updateCategory(
  id: string,
  patch: { name?: string; icon?: string }
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<CategoryRow>(
    'SELECT * FROM categories WHERE id = ?',
    [id]
  );
  if (!existing) throw new Error('Categoría no encontrada.');

  const nextName = patch.name !== undefined ? cleanCategoryName(patch.name) : existing.name;
  const nextIcon = patch.icon !== undefined ? patch.icon : existing.icon;
  if (patch.icon !== undefined) assertValidCategoryIcon(patch.icon);

  if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
    await assertUniqueCategoryName(nextName, existing.type, id);
  }

  await db.runAsync('UPDATE categories SET name = ?, icon = ? WHERE id = ?', [
    nextName,
    nextIcon,
    id,
  ]);
}

export interface CategoryUsage {
  transactions: number;
  templates: number;
}

export async function getCategoryUsage(id: string): Promise<CategoryUsage> {
  const db = await getDb();
  const txRow = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM transactions WHERE category_id = ?',
    [id]
  );
  const tplRow = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM templates WHERE category_id = ?',
    [id]
  );
  return {
    transactions: txRow?.cnt ?? 0,
    templates: tplRow?.cnt ?? 0,
  };
}

export async function deleteCategory(id: string): Promise<CategoryUsage> {
  const db = await getDb();
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM categories WHERE id = ?',
    [id]
  );
  if (!existing) throw new Error('Categoría no encontrada.');

  const usage = await getCategoryUsage(id);
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE transactions SET category_id = NULL WHERE category_id = ?', [id]);
    await db.runAsync('UPDATE templates SET category_id = NULL WHERE category_id = ?', [id]);
    await db.runAsync('UPDATE recurring_items SET category_id = NULL WHERE category_id = ?', [id]);
    await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  });
  return usage;
}

export async function getAccounts(includeArchived = false): Promise<Account[]> {
  const db = await getDb();
  const rows = includeArchived
    ? await db.getAllAsync<AccountRow>('SELECT * FROM accounts ORDER BY archived ASC, created_at ASC')
    : await db.getAllAsync<AccountRow>('SELECT * FROM accounts WHERE archived = 0 ORDER BY created_at ASC');

  return rows.map(mapAccountRow);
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

export async function updateAccount(
  id: string,
  patch: { name?: string; type?: AccountType; archived?: boolean }
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<AccountRow>(
    'SELECT * FROM accounts WHERE id = ?',
    [id]
  );
  if (!existing) throw new Error('Cuenta no encontrada.');

  const nextName = patch.name !== undefined ? patch.name.trim() : existing.name;
  if (!nextName) throw new Error('El nombre de la cuenta no puede estar vacío.');
  const nextType = patch.type ?? existing.type;
  const nextArchived = patch.archived !== undefined ? (patch.archived ? 1 : 0) : existing.archived;

  await db.runAsync(
    'UPDATE accounts SET name = ?, type = ?, archived = ? WHERE id = ?',
    [nextName, nextType, nextArchived, id]
  );
}

// ---------- Transactions ----------

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string | null;
  toAmount?: number | null;
  categoryId?: string | null;
  note?: string;
  tags?: string;
  date?: string;
}

export interface TransactionFilter {
  search?: string;
  type?: TransactionType | 'all';
  accountId?: string | null;
  categoryId?: string | null;
  month?: string | null; // YYYY-MM
  limit?: number;
  offset?: number;
}

async function applyBalanceDelta(
  accountId: string,
  delta: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE accounts SET current_balance = ROUND(current_balance + ?, 6) WHERE id = ?',
    [delta, accountId]
  );
}

async function applyTxEffect(
  tx: {
    type: TransactionType;
    amount: number;
    accountId: string;
    toAccountId?: string | null;
    toAmount?: number | null;
  },
  direction: 1 | -1
): Promise<void> {
  if (tx.type === 'income') {
    await applyBalanceDelta(tx.accountId, direction * tx.amount);
  } else if (tx.type === 'expense') {
    await applyBalanceDelta(tx.accountId, -direction * tx.amount);
  } else if (tx.type === 'transfer') {
    await applyBalanceDelta(tx.accountId, -direction * tx.amount);
    if (tx.toAccountId) {
      const credit =
        tx.toAmount && Number.isFinite(tx.toAmount) && tx.toAmount > 0
          ? tx.toAmount
          : tx.amount;
      await applyBalanceDelta(tx.toAccountId, direction * credit);
    }
  }
}

export async function listTransactions(filter?: TransactionFilter): Promise<Transaction[]> {
  const db = await getDb();
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (filter?.type && filter.type !== 'all') {
    clauses.push('type = ?');
    params.push(filter.type);
  }
  if (filter?.accountId) {
    clauses.push('(account_id = ? OR to_account_id = ?)');
    params.push(filter.accountId, filter.accountId);
  }
  if (filter?.categoryId) {
    clauses.push('category_id = ?');
    params.push(filter.categoryId);
  }
  if (filter?.month) {
    clauses.push('substr(date, 1, 7) = ?');
    params.push(filter.month);
  }
  if (filter?.search && filter.search.trim()) {
    const pattern = `%${filter.search.trim().toLowerCase()}%`;
    clauses.push('(LOWER(note) LIKE ? OR LOWER(tags) LIKE ?)');
    params.push(pattern, pattern);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const safeLimit = Math.max(1, Math.min(10000, Math.floor(filter?.limit ?? 300)));
  const safeOffset = Math.max(0, Math.floor(filter?.offset ?? 0));
  params.push(safeLimit, safeOffset);

  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT * FROM transactions ${whereSql} ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?`,
    params
  );

  return rows.map(mapTransactionRow);
}

export async function countTransactions(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM transactions'
  );
  return row?.count ?? 0;
}

export async function listTransactionsForMonth(month: string): Promise<Transaction[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE substr(date, 1, 7) = ? ORDER BY date DESC, created_at DESC',
    [month]
  );
  return rows.map(mapTransactionRow);
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const db = await getDb();
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('El monto debe ser mayor a cero.');
  }

  const srcAcc = await db.getFirstAsync<AccountRow>(
    'SELECT * FROM accounts WHERE id = ?',
    [input.accountId]
  );
  if (!srcAcc) {
    throw new Error('La cuenta seleccionada no existe.');
  }

  let cleanToAccountId: string | null = null;
  let cleanToAmount: number | null = null;

  if (input.type === 'transfer') {
    if (!input.toAccountId) {
      throw new Error('Selecciona la cuenta de destino.');
    }
    if (input.toAccountId === input.accountId) {
      throw new Error('La cuenta origen y destino deben ser distintas.');
    }
    const dstAcc = await db.getFirstAsync<AccountRow>(
      'SELECT * FROM accounts WHERE id = ?',
      [input.toAccountId]
    );
    if (!dstAcc) {
      throw new Error('La cuenta destino no existe.');
    }
    cleanToAccountId = dstAcc.id;
    cleanToAmount =
      input.toAmount && Number.isFinite(input.toAmount) && input.toAmount > 0
        ? input.toAmount
        : input.amount;
  }

  const cleanDate =
    input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : todayIso();

  const tx: Transaction = {
    id: generateId('tx'),
    type: input.type,
    amount: Math.round(input.amount * 100) / 100,
    currency: srcAcc.currency,
    accountId: srcAcc.id,
    toAccountId: cleanToAccountId,
    toAmount: cleanToAmount !== null ? Math.round(cleanToAmount * 100) / 100 : null,
    categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
    note: (input.note ?? '').trim(),
    tags: (input.tags ?? '').trim(),
    date: cleanDate,
    createdAt: nowIso(),
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO transactions
        (id, type, amount, currency, account_id, to_account_id, to_amount, category_id, note, tags, date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tx.id,
        tx.type,
        tx.amount,
        tx.currency,
        tx.accountId,
        tx.toAccountId ?? null,
        tx.toAmount ?? null,
        tx.categoryId ?? null,
        tx.note,
        tx.tags,
        tx.date,
        tx.createdAt,
      ]
    );
    await applyTxEffect(tx, 1);
  });

  return tx;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const db = await getDb();
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('El monto debe ser mayor a cero.');
  }

  const existingRow = await db.getFirstAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE id = ?',
    [id]
  );
  if (!existingRow) {
    throw new Error('El movimiento ya no existe.');
  }
  const oldTx = mapTransactionRow(existingRow);

  const srcAcc = await db.getFirstAsync<AccountRow>(
    'SELECT * FROM accounts WHERE id = ?',
    [input.accountId]
  );
  if (!srcAcc) {
    throw new Error('La cuenta seleccionada no existe.');
  }

  let cleanToAccountId: string | null = null;
  let cleanToAmount: number | null = null;

  if (input.type === 'transfer') {
    if (!input.toAccountId) throw new Error('Selecciona la cuenta destino.');
    if (input.toAccountId === input.accountId) {
      throw new Error('La cuenta origen y destino deben ser distintas.');
    }
    const dstAcc = await db.getFirstAsync<AccountRow>(
      'SELECT * FROM accounts WHERE id = ?',
      [input.toAccountId]
    );
    if (!dstAcc) throw new Error('La cuenta destino no existe.');
    cleanToAccountId = dstAcc.id;
    cleanToAmount =
      input.toAmount && Number.isFinite(input.toAmount) && input.toAmount > 0
        ? input.toAmount
        : input.amount;
  }

  const cleanDate =
    input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : oldTx.date;

  const updatedTx: Transaction = {
    ...oldTx,
    type: input.type,
    amount: Math.round(input.amount * 100) / 100,
    currency: srcAcc.currency,
    accountId: srcAcc.id,
    toAccountId: cleanToAccountId,
    toAmount: cleanToAmount !== null ? Math.round(cleanToAmount * 100) / 100 : null,
    categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
    note: (input.note ?? '').trim(),
    tags: (input.tags ?? '').trim(),
    date: cleanDate,
  };

  await db.withTransactionAsync(async () => {
    await applyTxEffect(oldTx, -1);
    await db.runAsync(
      `UPDATE transactions SET
         type = ?, amount = ?, currency = ?, account_id = ?,
         to_account_id = ?, to_amount = ?, category_id = ?,
         note = ?, tags = ?, date = ?
       WHERE id = ?`,
      [
        updatedTx.type,
        updatedTx.amount,
        updatedTx.currency,
        updatedTx.accountId,
        updatedTx.toAccountId ?? null,
        updatedTx.toAmount ?? null,
        updatedTx.categoryId ?? null,
        updatedTx.note,
        updatedTx.tags,
        updatedTx.date,
        id,
      ]
    );
    await applyTxEffect(updatedTx, 1);
  });

  return updatedTx;
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDb();
  const existingRow = await db.getFirstAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE id = ?',
    [id]
  );
  if (!existingRow) return;
  const oldTx = mapTransactionRow(existingRow);

  await db.withTransactionAsync(async () => {
    await applyTxEffect(oldTx, -1);
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
  });
}

export async function getFrequentCategoryIds(
  type: 'income' | 'expense',
  limit = 4
): Promise<string[]> {
  const db = await getDb();
  const safeLimit = Math.max(1, Math.min(10, Math.floor(limit)));
  const rows = await db.getAllAsync<{ category_id: string; cnt: number }>(
    `SELECT category_id, COUNT(*) as cnt
     FROM transactions
     WHERE type = ? AND category_id IS NOT NULL
     GROUP BY category_id
     ORDER BY cnt DESC, MAX(created_at) DESC
     LIMIT ?`,
    [type, safeLimit]
  );
  return rows.map((r) => r.category_id);
}

// ---------- Templates ----------

export async function getTemplates(): Promise<TemplateItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TemplateRow>(
    'SELECT * FROM templates ORDER BY use_count DESC, title ASC'
  );
  return rows.map(mapTemplateRow);
}

export async function createTemplate(input: {
  title: string;
  type: TransactionType;
  amount?: number | null;
  currency: string;
  accountId: string;
  categoryId?: string | null;
  note?: string;
}): Promise<TemplateItem> {
  const cleanTitle = input.title.trim();
  if (!cleanTitle) {
    throw new Error('La plantilla requiere un título.');
  }
  const tpl: TemplateItem = {
    id: generateId('tpl'),
    title: cleanTitle,
    type: input.type,
    amount:
      input.amount && Number.isFinite(input.amount) && input.amount > 0
        ? Math.round(input.amount * 100) / 100
        : null,
    currency: input.currency.toUpperCase(),
    accountId: input.accountId,
    categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
    note: (input.note ?? '').trim(),
    useCount: 1,
  };

  const db = await getDb();
  await db.runAsync(
    `INSERT INTO templates (id, title, type, amount, currency, account_id, category_id, note, use_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tpl.id,
      tpl.title,
      tpl.type,
      tpl.amount ?? null,
      tpl.currency,
      tpl.accountId,
      tpl.categoryId ?? null,
      tpl.note,
      tpl.useCount,
    ]
  );
  return tpl;
}

export async function incrementTemplateUse(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE templates SET use_count = use_count + 1 WHERE id = ?', [id]);
}

export async function deleteTemplate(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM templates WHERE id = ?', [id]);
}

// ---------- Backup (exportar / importar JSON) ----------

export interface FolioBackup {
  app: 'folio';
  version: 1;
  exportedAt: string;
  settings: AppSettings;
  exchangeRates: ExchangeRate[];
  categories: Category[];
  accounts: Account[];
  transactions: Transaction[];
  templates: TemplateItem[];
}

export interface BackupImportCounts {
  accounts: number;
  transactions: number;
  categories: number;
  templates: number;
}

export async function buildBackup(): Promise<FolioBackup> {
  const db = await getDb();
  const txRows = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM transactions ORDER BY date ASC, created_at ASC'
  );
  const [settings, exchangeRates, categories, accounts, templates] = await Promise.all([
    getSettings(),
    getExchangeRates(),
    getCategories(),
    getAccounts(true),
    getTemplates(),
  ]);
  return {
    app: 'folio',
    version: 1,
    exportedAt: nowIso(),
    settings,
    exchangeRates,
    categories,
    accounts,
    transactions: txRows.map(mapTransactionRow),
    templates,
  };
}

export async function exportBackupJson(): Promise<string> {
  return JSON.stringify(await buildBackup(), null, 2);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function reqString(rec: Record<string, unknown>, key: string): string {
  const v = rec[key];
  if (typeof v !== 'string' || v.length === 0) throw new Error(`Respaldo inválido: falta "${key}".`);
  return v;
}

function optStringOrNull(rec: Record<string, unknown>, key: string): string | null {
  const v = rec[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new Error(`Respaldo inválido: "${key}" debe ser texto o nulo.`);
  return v;
}

function reqNumber(rec: Record<string, unknown>, key: string): number {
  const v = rec[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new Error(`Respaldo inválido: "${key}" debe ser un número.`);
  }
  return v;
}

function optNumberOrNull(rec: Record<string, unknown>, key: string): number | null {
  const v = rec[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new Error(`Respaldo inválido: "${key}" debe ser un número o nulo.`);
  }
  return v;
}

function reqBool(rec: Record<string, unknown>, key: string): boolean {
  const v = rec[key];
  if (typeof v !== 'boolean') throw new Error(`Respaldo inválido: "${key}" debe ser verdadero o falso.`);
  return v;
}

function reqArray(v: unknown, key: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`Respaldo inválido: "${key}" debe ser una lista.`);
  return v;
}

const VALID_ACCOUNT_TYPES = new Set<AccountType>(['cash', 'bank', 'debit', 'credit', 'wallet']);
const VALID_TX_TYPES = new Set<TransactionType>(['income', 'expense', 'transfer']);

function parseBackup(raw: unknown): FolioBackup {
  if (!isRecord(raw)) throw new Error('Respaldo inválido: se esperaba un objeto JSON.');
  if (raw.app !== 'folio' || raw.version !== 1) {
    throw new Error('Este archivo no es un respaldo de Folio (versión 1) válido.');
  }

  if (!isRecord(raw.settings)) throw new Error('Respaldo inválido: falta "settings".');
  const s = raw.settings;
  const themeRaw = reqString(s, 'themeMode');
  if (!VALID_THEMES.has(themeRaw as ThemeMode)) throw new Error('Respaldo inválido: tema no reconocido.');
  const settings: AppSettings = {
    baseCurrency: reqString(s, 'baseCurrency').toUpperCase(),
    themeMode: themeRaw as ThemeMode,
    discreetMode: reqBool(s, 'discreetMode'),
    biometricEnabled: reqBool(s, 'biometricEnabled'),
    notificationsEnabled: reqBool(s, 'notificationsEnabled'),
    budgetAlertsEnabled: reqBool(s, 'budgetAlertsEnabled'),
    onboardingDone: reqBool(s, 'onboardingDone'),
    lastRatesSync: optStringOrNull(s, 'lastRatesSync'),
  };

  const exchangeRates: ExchangeRate[] = reqArray(raw.exchangeRates, 'exchangeRates').map((item) => {
    if (!isRecord(item)) throw new Error('Respaldo inválido: tasa no válida.');
    const rate = reqNumber(item, 'rateFromBase');
    if (rate <= 0) throw new Error('Respaldo inválido: una tasa debe ser mayor que cero.');
    return {
      code: reqString(item, 'code').toUpperCase(),
      rateFromBase: rate,
      isManual: reqBool(item, 'isManual'),
      updatedAt: reqString(item, 'updatedAt'),
    };
  });

  const categories: Category[] = reqArray(raw.categories, 'categories').map((item) => {
    if (!isRecord(item)) throw new Error('Respaldo inválido: categoría no válida.');
    const type = reqString(item, 'type');
    if (type !== 'income' && type !== 'expense') throw new Error('Respaldo inválido: tipo de categoría no reconocido.');
    return {
      id: reqString(item, 'id'),
      name: reqString(item, 'name'),
      type,
      icon: reqString(item, 'icon'),
      colorKey: (reqString(item, 'colorKey') as Category['colorKey']) ?? 'muted',
      isDefault: reqBool(item, 'isDefault'),
    };
  });

  const accounts: Account[] = reqArray(raw.accounts, 'accounts').map((item) => {
    if (!isRecord(item)) throw new Error('Respaldo inválido: cuenta no válida.');
    const type = reqString(item, 'type');
    if (!VALID_ACCOUNT_TYPES.has(type as AccountType)) throw new Error('Respaldo inválido: tipo de cuenta no reconocido.');
    return {
      id: reqString(item, 'id'),
      name: reqString(item, 'name'),
      type: type as AccountType,
      currency: reqString(item, 'currency').toUpperCase(),
      initialBalance: reqNumber(item, 'initialBalance'),
      currentBalance: reqNumber(item, 'currentBalance'),
      archived: reqBool(item, 'archived'),
      createdAt: reqString(item, 'createdAt'),
    };
  });

  const accountIds = new Set(accounts.map((a) => a.id));
  const categoryIds = new Set(categories.map((c) => c.id));

  const transactions: Transaction[] = reqArray(raw.transactions, 'transactions').map((item) => {
    if (!isRecord(item)) throw new Error('Respaldo inválido: movimiento no válido.');
    const type = reqString(item, 'type');
    if (!VALID_TX_TYPES.has(type as TransactionType)) throw new Error('Respaldo inválido: tipo de movimiento no reconocido.');
    const accountId = reqString(item, 'accountId');
    const toAccountId = optStringOrNull(item, 'toAccountId');
    const categoryId = optStringOrNull(item, 'categoryId');
    if (!accountIds.has(accountId)) throw new Error('Respaldo inválido: un movimiento apunta a una cuenta inexistente.');
    if (toAccountId !== null && !accountIds.has(toAccountId)) throw new Error('Respaldo inválido: una transferencia apunta a una cuenta inexistente.');
    if (categoryId !== null && !categoryIds.has(categoryId)) throw new Error('Respaldo inválido: un movimiento apunta a una categoría inexistente.');
    return {
      id: reqString(item, 'id'),
      type: type as TransactionType,
      amount: reqNumber(item, 'amount'),
      currency: reqString(item, 'currency').toUpperCase(),
      accountId,
      toAccountId,
      toAmount: optNumberOrNull(item, 'toAmount'),
      categoryId,
      note: typeof item.note === 'string' ? item.note : '',
      tags: typeof item.tags === 'string' ? item.tags : '',
      date: reqString(item, 'date'),
      createdAt: reqString(item, 'createdAt'),
    };
  });

  const templates: TemplateItem[] = reqArray(raw.templates, 'templates').map((item) => {
    if (!isRecord(item)) throw new Error('Respaldo inválido: plantilla no válida.');
    const type = reqString(item, 'type');
    if (!VALID_TX_TYPES.has(type as TransactionType)) throw new Error('Respaldo inválido: tipo de plantilla no reconocido.');
    const accountId = reqString(item, 'accountId');
    const categoryId = optStringOrNull(item, 'categoryId');
    if (!accountIds.has(accountId)) throw new Error('Respaldo inválido: una plantilla apunta a una cuenta inexistente.');
    if (categoryId !== null && !categoryIds.has(categoryId)) throw new Error('Respaldo inválido: una plantilla apunta a una categoría inexistente.');
    return {
      id: reqString(item, 'id'),
      title: reqString(item, 'title'),
      type: type as TransactionType,
      amount: optNumberOrNull(item, 'amount'),
      currency: reqString(item, 'currency').toUpperCase(),
      accountId,
      categoryId,
      note: typeof item.note === 'string' ? item.note : '',
      useCount: reqNumber(item, 'useCount'),
    };
  });

  const allIds = [...categories.map((c) => c.id), ...accounts.map((a) => a.id), ...transactions.map((t) => t.id), ...templates.map((t) => t.id)];
  if (new Set(allIds).size !== allIds.length) throw new Error('Respaldo inválido: hay identificadores duplicados.');

  return {
    app: 'folio',
    version: 1,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    settings,
    exchangeRates,
    categories,
    accounts,
    transactions,
    templates,
  };
}

export async function importBackupJson(rawText: string): Promise<BackupImportCounts> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const backup = parseBackup(parsed);
  const db = await getDb();

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM transactions');
    await db.runAsync('DELETE FROM templates');
    await db.runAsync('DELETE FROM budgets');
    await db.runAsync('DELETE FROM savings_goals');
    await db.runAsync('DELETE FROM recurring_items');
    await db.runAsync('DELETE FROM accounts');
    await db.runAsync('DELETE FROM categories');
    await db.runAsync('DELETE FROM exchange_rates');
    await db.runAsync('DELETE FROM settings');

    await updateSettings(backup.settings);

    for (const c of backup.categories) {
      await db.runAsync(
        'INSERT INTO categories (id, name, type, icon, color_key, is_default) VALUES (?, ?, ?, ?, ?, ?)',
        [c.id, c.name, c.type, c.icon, c.colorKey, c.isDefault ? 1 : 0]
      );
    }
    for (const a of backup.accounts) {
      await db.runAsync(
        `INSERT INTO accounts (id, name, type, currency, initial_balance, current_balance, archived, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [a.id, a.name, a.type, a.currency, a.initialBalance, a.currentBalance, a.archived ? 1 : 0, a.createdAt]
      );
    }
    for (const r of backup.exchangeRates) {
      await db.runAsync(
        'INSERT INTO exchange_rates (code, rate_from_base, is_manual, updated_at) VALUES (?, ?, ?, ?)',
        [r.code, r.rateFromBase, r.isManual ? 1 : 0, r.updatedAt]
      );
    }
    for (const t of backup.transactions) {
      await db.runAsync(
        `INSERT INTO transactions (id, type, amount, currency, account_id, to_account_id, to_amount, category_id, note, tags, date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.type, t.amount, t.currency, t.accountId, t.toAccountId ?? null, t.toAmount ?? null, t.categoryId ?? null, t.note, t.tags, t.date, t.createdAt]
      );
    }
    for (const t of backup.templates) {
      await db.runAsync(
        `INSERT INTO templates (id, title, type, amount, currency, account_id, category_id, note, use_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.title, t.type, t.amount ?? null, t.currency, t.accountId, t.categoryId ?? null, t.note, t.useCount]
      );
    }
  });

  return {
    accounts: backup.accounts.length,
    transactions: backup.transactions.length,
    categories: backup.categories.length,
    templates: backup.templates.length,
  };
}
