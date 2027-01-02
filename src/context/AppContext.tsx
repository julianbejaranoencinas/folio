import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import {
  BackupImportCounts,
  changeBaseCurrency,
  clearManualExchangeRate,
  createAccount,
  createCategory,
  countTransactions,
  createTemplate,
  createTransaction,
  deleteCategory,
  deleteTemplate,
  deleteTransaction,
  getAccounts,
  getCategories,
  getExchangeRates,
  getSettings,
  getTemplates,
  incrementTemplateUse,
  listTransactions,
  listTransactionsForMonth,
  setManualExchangeRate,
  TransactionInput,
  updateAccount,
  updateCategory,
  updateSettings,
  updateTransaction,
} from '../db/repository';
import { pickAndImportBackup, shareBackupJson } from '../services/backup';
import { RateSyncResult, syncExchangeRates } from '../services/exchangeRates';
import { PAPER_DARK, PAPER_LIGHT, PaperPalette } from '../theme/paper';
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
import { currentMonthKey } from '../utils/format';

const TX_PAGE_SIZE = 500;

const DEFAULT_SETTINGS: AppSettings = {
  baseCurrency: 'BOB',
  themeMode: 'system',
  discreetMode: false,
  biometricEnabled: false,
  notificationsEnabled: true,
  budgetAlertsEnabled: true,
  onboardingDone: false,
  lastRatesSync: null,
};

interface AppContextValue {
  isReady: boolean;
  loadError: string | null;
  settings: AppSettings;
  colors: PaperPalette;
  isDark: boolean;
  accounts: Account[];
  categories: Category[];
  rates: ExchangeRate[];
  transactions: Transaction[];
  transactionsTotal: number;
  monthTransactions: Transaction[];
  templates: TemplateItem[];
  syncingRates: boolean;
  lastSyncMessage: string | null;
  refreshAll: () => Promise<void>;
  retryLoad: () => Promise<void>;
  loadMoreTransactions: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleDiscreet: () => Promise<void>;
  selectBaseCurrency: (code: string) => Promise<void>;
  completeOnboarding: (input: {
    baseCurrency: string;
    accountName: string;
    accountType: AccountType;
    accountCurrency: string;
    initialBalance: number;
  }) => Promise<void>;
  syncRates: () => Promise<RateSyncResult>;
  saveManualRate: (code: string, rateFromBase: number) => Promise<void>;
  resetManualRate: (code: string) => Promise<void>;
  addAccount: (input: {
    name: string;
    type: AccountType;
    currency: string;
    initialBalance: number;
  }) => Promise<void>;
  editAccount: (
    id: string,
    patch: { name?: string; type?: AccountType; archived?: boolean }
  ) => Promise<void>;
  addCategory: (input: {
    name: string;
    type: 'income' | 'expense';
    icon: string;
  }) => Promise<void>;
  editCategory: (id: string, patch: { name?: string; icon?: string }) => Promise<void>;
  removeCategory: (id: string) => Promise<{ transactions: number; templates: number }>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  editTransaction: (id: string, input: TransactionInput) => Promise<Transaction>;
  removeTransaction: (id: string) => Promise<void>;
  saveTemplate: (input: {
    title: string;
    type: TransactionType;
    amount?: number | null;
    currency: string;
    accountId: string;
    categoryId?: string | null;
    note?: string;
  }) => Promise<TemplateItem>;
  markTemplateUsed: (id: string) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
  exportBackup: () => Promise<string>;
  importBackup: () => Promise<BackupImportCounts | null>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionsTotal, setTransactionsTotal] = useState(0);
  const [monthTransactions, setMonthTransactions] = useState<Transaction[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [syncingRates, setSyncingRates] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);
  const txLimitRef = useRef(TX_PAGE_SIZE);

  const refreshAll = useCallback(async () => {
    const monthKey = currentMonthKey();
    const [
      nextSettings,
      nextAccounts,
      nextCategories,
      nextRates,
      nextTx,
      nextTotal,
      nextMonthTx,
      nextTemplates,
    ] = await Promise.all([
      getSettings(),
      getAccounts(false),
      getCategories(),
      getExchangeRates(),
      listTransactions({ limit: txLimitRef.current }),
      countTransactions(),
      listTransactionsForMonth(monthKey),
      getTemplates(),
    ]);
    setSettings(nextSettings);
    setAccounts(nextAccounts);
    setCategories(nextCategories);
    setRates(nextRates);
    setTransactions(nextTx);
    setTransactionsTotal(nextTotal);
    setMonthTransactions(nextMonthTx);
    setTemplates(nextTemplates);
  }, []);

  const loadMoreTransactions = useCallback(async () => {
    const offset = transactions.length;
    const [nextTx, nextTotal] = await Promise.all([
      listTransactions({ limit: TX_PAGE_SIZE, offset }),
      countTransactions(),
    ]);
    const seen = new Set(transactions.map((tx) => tx.id));
    const merged = [...transactions, ...nextTx.filter((tx) => !seen.has(tx.id))];
    txLimitRef.current = Math.max(txLimitRef.current, merged.length);
    setTransactions(merged);
    setTransactionsTotal(nextTotal);
  }, [transactions]);

  const retryLoad = useCallback(async () => {
    try {
      await refreshAll();
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'No se pudieron cargar tus datos.');
    }
  }, [refreshAll]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refreshAll();
      } catch (err) {
        if (mounted) {
          setLoadError(err instanceof Error ? err.message : 'No se pudieron cargar tus datos.');
        }
      } finally {
        if (mounted) setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAll]);

  const isDark = useMemo(() => {
    if (settings.themeMode === 'dark') return true;
    if (settings.themeMode === 'light') return false;
    return systemScheme === 'dark';
  }, [settings.themeMode, systemScheme]);

  const colors = isDark ? PAPER_DARK : PAPER_LIGHT;

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    await updateSettings({ themeMode: mode });
    setSettings((prev) => ({ ...prev, themeMode: mode }));
  }, []);

  const toggleDiscreet = useCallback(async () => {
    const next = !settings.discreetMode;
    await updateSettings({ discreetMode: next });
    setSettings((prev) => ({ ...prev, discreetMode: next }));
  }, [settings.discreetMode]);

  const syncRates = useCallback(async (): Promise<RateSyncResult> => {
    setSyncingRates(true);
    try {
      const current = await getSettings();
      const result = await syncExchangeRates(current.baseCurrency);
      await refreshAll();
      if (result.ok) {
        const note =
          result.skippedManual > 0
            ? `Tasas actualizadas. Se mantuvieron ${result.skippedManual} tasas fijas.`
            : 'Tasas actualizadas.';
        setLastSyncMessage(note);
      } else {
        setLastSyncMessage(result.error ?? 'No se pudieron actualizar las tasas.');
      }
      return result;
    } finally {
      setSyncingRates(false);
    }
  }, [refreshAll]);

  const selectBaseCurrency = useCallback(
    async (code: string) => {
      await changeBaseCurrency(code);
      await refreshAll();
      void syncRates();
    },
    [refreshAll, syncRates]
  );

  const completeOnboarding = useCallback(
    async (input: {
      baseCurrency: string;
      accountName: string;
      accountType: AccountType;
      accountCurrency: string;
      initialBalance: number;
    }) => {
      await changeBaseCurrency(input.baseCurrency);
      await createAccount({
        name: input.accountName,
        type: input.accountType,
        currency: input.accountCurrency,
        initialBalance: input.initialBalance,
      });
      await updateSettings({ onboardingDone: true });
      await refreshAll();
      void syncRates();
    },
    [refreshAll, syncRates]
  );

  const saveManualRate = useCallback(
    async (code: string, rateFromBase: number) => {
      await setManualExchangeRate(code, rateFromBase);
      await refreshAll();
      setLastSyncMessage(`Tasa fija guardada para ${code.toUpperCase()}.`);
    },
    [refreshAll]
  );

  const resetManualRate = useCallback(
    async (code: string) => {
      await clearManualExchangeRate(code, settings.baseCurrency);
      await refreshAll();
      setLastSyncMessage(`Tasa de ${code.toUpperCase()} restaurada a automática.`);
    },
    [refreshAll, settings.baseCurrency]
  );

  const addAccount = useCallback(
    async (input: {
      name: string;
      type: AccountType;
      currency: string;
      initialBalance: number;
    }) => {
      await createAccount(input);
      await refreshAll();
    },
    [refreshAll]
  );

  const editAccount = useCallback(
    async (
      id: string,
      patch: { name?: string; type?: AccountType; archived?: boolean }
    ) => {
      await updateAccount(id, patch);
      await refreshAll();
    },
    [refreshAll]
  );

  const addCategory = useCallback(
    async (input: { name: string; type: 'income' | 'expense'; icon: string }) => {
      await createCategory(input);
      await refreshAll();
    },
    [refreshAll]
  );

  const editCategory = useCallback(
    async (id: string, patch: { name?: string; icon?: string }) => {
      await updateCategory(id, patch);
      await refreshAll();
    },
    [refreshAll]
  );

  const removeCategory = useCallback(
    async (id: string) => {
      const usage = await deleteCategory(id);
      await refreshAll();
      return usage;
    },
    [refreshAll]
  );

  const addTransaction = useCallback(
    async (input: TransactionInput) => {
      const tx = await createTransaction(input);
      await refreshAll();
      return tx;
    },
    [refreshAll]
  );

  const editTransaction = useCallback(
    async (id: string, input: TransactionInput) => {
      const tx = await updateTransaction(id, input);
      await refreshAll();
      return tx;
    },
    [refreshAll]
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      await deleteTransaction(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const saveTemplate = useCallback(
    async (input: {
      title: string;
      type: TransactionType;
      amount?: number | null;
      currency: string;
      accountId: string;
      categoryId?: string | null;
      note?: string;
    }) => {
      const tpl = await createTemplate(input);
      await refreshAll();
      return tpl;
    },
    [refreshAll]
  );

  const markTemplateUsed = useCallback(
    async (id: string) => {
      await incrementTemplateUse(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const removeTemplate = useCallback(
    async (id: string) => {
      await deleteTemplate(id);
      await refreshAll();
    },
    [refreshAll]
  );

  const exportBackup = useCallback(async () => {
    return shareBackupJson();
  }, []);

  const importBackup = useCallback(async () => {
    const counts = await pickAndImportBackup();
    if (counts) {
      await refreshAll();
    }
    return counts;
  }, [refreshAll]);

  const value = useMemo<AppContextValue>(
    () => ({
      isReady,
      loadError,
      settings,
      colors,
      isDark,
      accounts,
      categories,
      rates,
      transactions,
      transactionsTotal,
      monthTransactions,
      templates,
      syncingRates,
      lastSyncMessage,
      refreshAll,
      retryLoad,
      loadMoreTransactions,
      setThemeMode,
      toggleDiscreet,
      selectBaseCurrency,
      completeOnboarding,
      syncRates,
      saveManualRate,
      resetManualRate,
      addAccount,
      editAccount,
      addCategory,
      editCategory,
      removeCategory,
      addTransaction,
      editTransaction,
      removeTransaction,
      saveTemplate,
      markTemplateUsed,
      removeTemplate,
      exportBackup,
      importBackup,
    }),
    [
      isReady,
      loadError,
      settings,
      colors,
      isDark,
      accounts,
      categories,
      rates,
      transactions,
      transactionsTotal,
      monthTransactions,
      templates,
      syncingRates,
      lastSyncMessage,
      refreshAll,
      retryLoad,
      loadMoreTransactions,
      setThemeMode,
      toggleDiscreet,
      selectBaseCurrency,
      completeOnboarding,
      syncRates,
      saveManualRate,
      resetManualRate,
      addAccount,
      editAccount,
      addCategory,
      editCategory,
      removeCategory,
      addTransaction,
      editTransaction,
      removeTransaction,
      saveTemplate,
      markTemplateUsed,
      removeTemplate,
      exportBackup,
      importBackup,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
