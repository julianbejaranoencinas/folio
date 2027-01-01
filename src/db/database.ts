import * as SQLite from 'expo-sqlite';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import { CURRENCIES, getFallbackRate } from '../constants/currencies';
import { nowIso } from '../utils/format';

const DB_NAME = 'folio.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exchange_rates (
      code TEXT PRIMARY KEY NOT NULL,
      rate_from_base REAL NOT NULL,
      is_manual INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      icon TEXT NOT NULL,
      color_key TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('cash', 'bank', 'debit', 'credit', 'wallet')),
      currency TEXT NOT NULL,
      initial_balance REAL NOT NULL DEFAULT 0,
      current_balance REAL NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer')),
      amount REAL NOT NULL,
      currency TEXT NOT NULL,
      account_id TEXT NOT NULL,
      to_account_id TEXT,
      to_amount REAL,
      category_id TEXT,
      note TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (to_account_id) REFERENCES accounts(id) ON DELETE SET NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      category_id TEXT NOT NULL,
      month TEXT NOT NULL,
      limit_amount REAL NOT NULL,
      currency TEXT NOT NULL,
      alert_at_80 INTEGER NOT NULL DEFAULT 1,
      alert_at_100 INTEGER NOT NULL DEFAULT 1,
      UNIQUE(category_id, month),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL,
      deadline TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recurring_items (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      amount REAL NOT NULL,
      currency TEXT NOT NULL,
      account_id TEXT NOT NULL,
      category_id TEXT,
      frequency TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly', 'biweekly', 'monthly', 'yearly')),
      next_due_date TEXT NOT NULL,
      remind_days_before INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'transfer')),
      amount REAL,
      currency TEXT NOT NULL,
      account_id TEXT NOT NULL,
      category_id TEXT,
      note TEXT NOT NULL DEFAULT '',
      use_count INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date DESC);
    CREATE INDEX IF NOT EXISTS idx_tx_account ON transactions(account_id);
    CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(category_id);
  `);

  // Seed default settings if missing
  const defaultSettings: Record<string, string> = {
    base_currency: 'BOB',
    theme_mode: 'system',
    discreet_mode: '0',
    biometric_enabled: '0',
    notifications_enabled: '1',
    budget_alerts_enabled: '1',
    onboarding_done: '0',
    last_rates_sync: '',
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await db.runAsync(
      'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    );
  }

  // Seed default categories only once, so categories deleted by the user are not recreated
  const categoriesSeeded = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['categories_seeded']
  );
  if (!categoriesSeeded || categoriesSeeded.value !== '1') {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.runAsync(
        'INSERT OR IGNORE INTO categories (id, name, type, icon, color_key, is_default) VALUES (?, ?, ?, ?, ?, ?)',
        [cat.id, cat.name, cat.type, cat.icon, cat.colorKey, cat.isDefault ? 1 : 0]
      );
    }
    await db.runAsync(
      "INSERT INTO settings (key, value) VALUES ('categories_seeded', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"
    );
  }

  // Seed offline fallback rates for current base currency
  const baseRow = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['base_currency']
  );
  const baseCurrency = baseRow?.value || 'BOB';
  const ts = nowIso();

  for (const cur of CURRENCIES) {
    const rate = getFallbackRate(baseCurrency, cur.code);
    await db.runAsync(
      'INSERT OR IGNORE INTO exchange_rates (code, rate_from_base, is_manual, updated_at) VALUES (?, ?, 0, ?)',
      [cur.code, rate, ts]
    );
  }

  dbInstance = db;
  return db;
}

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (!initPromise) {
    initPromise = initializeDatabase();
  }
  return initPromise;
}
