import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AccountModal } from './src/components/AccountModal';
import { CategoryManagerModal } from './src/components/CategoryManagerModal';
import { FolioSeal, InkButton } from './src/components/InkPrimitives';
import { AppTab, LedgerTabBar } from './src/components/LedgerTabBar';
import { QuickEntryModal } from './src/components/QuickEntryModal';
import { EditRateModal, RatesBoardModal } from './src/components/RatesModals';
import { AppProvider, useApp } from './src/context/AppContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import {
  AnalyticsPlaceholderScreen,
  PlanPlaceholderScreen,
  QuickSettingsModal,
} from './src/screens/PlaceholderTabs';
import { TransactionsScreen } from './src/screens/TransactionsScreen';
import { TYPO } from './src/theme/paper';
import { Account, Transaction } from './src/types/finance';

function FolioAppShell() {
  const { isReady, loadError, settings, colors, isDark, retryLoad } = useApp();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [quickAddAccountId, setQuickAddAccountId] = useState<string | null>(null);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const [ratesBoardOpen, setRatesBoardOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<{ code: string; value: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const openCategoriesFromSettings = () => {
    setSettingsOpen(false);
    // Espera a que termine de cerrarse la hoja de ajustes antes de abrir la de categorías
    setTimeout(() => setCategoriesOpen(true), 320);
  };

  const [retrying, setRetrying] = useState(false);

  // Atrás desde una pestaña secundaria vuelve a Inicio antes de salir de la app.
  // Con una hoja abierta, el propio Modal captura Atrás mediante onRequestClose.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [activeTab]);

  const handleRetry = useCallback(async () => {
    setRetrying(true);
    try {
      await retryLoad();
    } finally {
      setRetrying(false);
    }
  }, [retryLoad]);

  if (!isReady) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.center, { backgroundColor: colors.bg }]}
      >
        <FolioSeal colors={colors} size={52} />
        <ActivityIndicator color={colors.ink} style={styles.loaderSpin} />
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Cargando tus datos...
        </Text>
      </SafeAreaView>
    );
  }

  if (loadError) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.center, { backgroundColor: colors.bg }]}
      >
        <FolioSeal colors={colors} size={44} />
        <Text style={[styles.errorTitle, { color: colors.expense }]}>
          No se pudieron cargar tus datos
        </Text>
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Inténtalo de nuevo. Si sigue fallando, cierra la app y vuelve a abrirla.
        </Text>
        <InkButton
          label={retrying ? 'Reintentando...' : 'Reintentar'}
          onPress={() => void handleRetry()}
          colors={colors}
          disabled={retrying}
          style={styles.retryButton}
        />
        <Text style={[styles.errorDetail, { color: colors.muted }]}>{loadError}</Text>
      </SafeAreaView>
    );
  }

  if (!settings.onboardingDone) {
    return <OnboardingScreen />;
  }

  const openNewTx = (accountId?: string) => {
    setEditingTx(null);
    setQuickAddAccountId(accountId ?? null);
    setQuickAddOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setQuickAddAccountId(null);
    setQuickAddOpen(true);
  };

  const openNewAccount = () => {
    setEditingAccount(null);
    setAccountModalOpen(true);
  };

  const openEditAccount = (acc: Account) => {
    setEditingAccount(acc);
    setAccountModalOpen(true);
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.bg }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.bg} />

      <View style={styles.content}>
        {activeTab === 'home' ? (
          <HomeScreen
            onOpenQuickAdd={openNewTx}
            onEditTransaction={openEditTx}
            onOpenLedger={() => setActiveTab('ledger')}
            onOpenNewAccount={openNewAccount}
            onEditAccount={openEditAccount}
            onOpenRatesBoard={() => setRatesBoardOpen(true)}
            onEditRate={(code, value) => setEditingRate({ code, value })}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : activeTab === 'ledger' ? (
          <TransactionsScreen
            onOpenQuickAdd={() => openNewTx()}
            onEditTransaction={openEditTx}
          />
        ) : activeTab === 'plan' ? (
          <PlanPlaceholderScreen />
        ) : (
          <AnalyticsPlaceholderScreen />
        )}
      </View>

      <LedgerTabBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPressQuickAdd={() => openNewTx()}
        colors={colors}
      />

      <QuickEntryModal
        visible={quickAddOpen}
        editingTx={editingTx}
        initialAccountId={quickAddAccountId}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingTx(null);
        }}
      />

      <AccountModal
        visible={accountModalOpen}
        editingAccount={editingAccount}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
      />

      <RatesBoardModal
        visible={ratesBoardOpen}
        onClose={() => setRatesBoardOpen(false)}
        onSelectRateToEdit={(code, value) => setEditingRate({ code, value })}
      />

      <EditRateModal
        editingRate={editingRate}
        onClose={() => setEditingRate(null)}
      />

      <QuickSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenCategories={openCategoriesFromSettings}
      />

      <CategoryManagerModal
        visible={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <FolioAppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loaderSpin: {
    marginTop: 4,
  },
  loadingText: {
    fontFamily: TYPO.serif,
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  errorTitle: {
    fontFamily: TYPO.serif,
    fontSize: 22,
    fontWeight: '700',
  },
  retryButton: {
    marginTop: 8,
    minWidth: 160,
    paddingHorizontal: 24,
  },
  errorDetail: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    textAlign: 'center',
    opacity: 0.7,
  },
});
