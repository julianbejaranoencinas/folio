import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import {
  changeBaseCurrency,
  clearManualExchangeRate,
  createAccount,
  getAccounts,
  getCategories,
  getExchangeRates,
  getSettings,
  setManualExchangeRate,
  updateSettings,
} from '../db/repository';
import { RateSyncResult, syncExchangeRates } from '../services/exchangeRates';
import { PAPER_DARK, PAPER_LIGHT, PaperPalette } from '../theme/paper';
import {
  Account,
  AccountType,
  AppSettings,
  Category,
  ExchangeRate,
  ThemeMode,
} from '../types/finance';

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
  syncingRates: boolean;
  lastSyncMessage: string | null;
  refreshAll: () => Promise<void>;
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
  const [syncingRates, setSyncingRates] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    const [nextSettings, nextAccounts, nextCategories, nextRates] = await Promise.all([
      getSettings(),
      getAccounts(false),
      getCategories(),
      getExchangeRates(),
    ]);
    setSettings(nextSettings);
    setAccounts(nextAccounts);
    setCategories(nextCategories);
    setRates(nextRates);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refreshAll();
      } catch (err) {
        if (mounted) {
          setLoadError(err instanceof Error ? err.message : 'Error al inicializar SQLite');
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
            ? `Tasas actualizadas (${result.source}). Se mantuvieron ${result.skippedManual} manuales.`
            : `Tasas actualizadas (${result.source}).`;
        setLastSyncMessage(note);
      } else {
        setLastSyncMessage(result.error ?? 'Modo offline: usando tasas guardadas.');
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
      // Silent best-effort sync after changing base currency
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
      setLastSyncMessage(`Tasa manual guardada para ${code.toUpperCase()}.`);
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
      syncingRates,
      lastSyncMessage,
      refreshAll,
      setThemeMode,
      toggleDiscreet,
      selectBaseCurrency,
      completeOnboarding,
      syncRates,
      saveManualRate,
      resetManualRate,
      addAccount,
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
      syncingRates,
      lastSyncMessage,
      refreshAll,
      setThemeMode,
      toggleDiscreet,
      selectBaseCurrency,
      completeOnboarding,
      syncRates,
      saveManualRate,
      resetManualRate,
      addAccount,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
