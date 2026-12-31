import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Edit3, Eye, EyeOff, Moon, Plus, RefreshCw, Sun, X } from 'lucide-react-native';
import {
  AmountText,
  Chip,
  HairlineRule,
  InkButton,
  LedgerRow,
  PaperCard,
  SectionHeader,
} from './src/components/InkPrimitives';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from './src/constants/categories';
import { CURRENCIES, getCurrencyMeta } from './src/constants/currencies';
import { AppProvider, useApp } from './src/context/AppContext';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { convertAmount } from './src/services/exchangeRates';
import { monoNum, RADIUS, TYPO } from './src/theme/paper';
import { AccountType } from './src/types/finance';
import { formatRate, formatRelativeSync, parseDecimalInput } from './src/utils/format';

function FolioWorkspace() {
  const {
    isReady,
    loadError,
    settings,
    colors,
    isDark,
    accounts,
    rates,
    syncingRates,
    lastSyncMessage,
    setThemeMode,
    toggleDiscreet,
    syncRates,
    saveManualRate,
    resetManualRate,
    addAccount,
  } = useApp();

  const [ratesModalOpen, setRatesModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [manualRateInput, setManualRateInput] = useState('');

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState<AccountType>('bank');
  const [newAccCurrency, setNewAccCurrency] = useState(settings.baseCurrency);
  const [newAccBalance, setNewAccBalance] = useState('0');

  const totalBase = useMemo(() => {
    return accounts.reduce((sum, acc) => {
      return (
        sum +
        convertAmount(
          acc.currentBalance,
          acc.currency,
          settings.baseCurrency,
          rates,
          settings.baseCurrency
        )
      );
    }, 0);
  }, [accounts, rates, settings.baseCurrency]);

  const featuredRates = useMemo(() => {
    const preferred = ['BOB', 'USD', 'EUR', 'ARS', 'BRL', 'CLP', 'COP', 'MXN', 'PEN'];
    const map = new Map(rates.map((r) => [r.code, r]));
    return preferred
      .filter((code) => code !== settings.baseCurrency)
      .map((code) => map.get(code))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
  }, [rates, settings.baseCurrency]);

  if (!isReady) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.ink} />
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Abriendo tu libro contable...
        </Text>
      </SafeAreaView>
    );
  }

  if (loadError) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text style={[styles.errorTitle, { color: colors.expense }]}>Error de base de datos</Text>
        <Text style={[styles.loadingText, { color: colors.muted }]}>{loadError}</Text>
      </SafeAreaView>
    );
  }

  if (!settings.onboardingDone) {
    return <OnboardingScreen />;
  }

  const baseMeta = getCurrencyMeta(settings.baseCurrency);

  const handleOpenRateEdit = (code: string, currentValue: number) => {
    setEditingCode(code);
    setManualRateInput(String(Number(currentValue.toFixed(4))));
  };

  const handleSaveManualRate = async () => {
    if (!editingCode) return;
    const val = parseDecimalInput(manualRateInput);
    if (!Number.isFinite(val) || val <= 0) {
      Alert.alert('Tasa inválida', 'Ingresa un número mayor que cero.');
      return;
    }
    await saveManualRate(editingCode, val);
    setEditingCode(null);
    setManualRateInput('');
  };

  const handleCreateAccount = async () => {
    if (!newAccName.trim()) {
      Alert.alert('Nombre requerido', 'Escribe un nombre para la cuenta.');
      return;
    }
    const bal = newAccBalance.trim() === '' ? 0 : parseDecimalInput(newAccBalance);
    if (!Number.isFinite(bal)) {
      Alert.alert('Saldo inválido', 'Verifica el saldo inicial.');
      return;
    }
    await addAccount({
      name: newAccName,
      type: newAccType,
      currency: newAccCurrency,
      initialBalance: bal,
    });
    setAccountModalOpen(false);
    setNewAccName('');
    setNewAccBalance('0');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.bg} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.rule }]}>
          <View>
            <Text style={[styles.kicker, { color: colors.muted }]}>
              {baseMeta.code} · {baseMeta.name.toUpperCase()}
            </Text>
            <Text style={[styles.brand, { color: colors.ink }]}>Folio</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { borderColor: colors.rule, backgroundColor: colors.surface }]}
              onPress={() => void toggleDiscreet()}
              accessibilityLabel="Modo discreto"
            >
              {settings.discreetMode ? (
                <EyeOff size={18} color={colors.ink} />
              ) : (
                <Eye size={18} color={colors.ink} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { borderColor: colors.rule, backgroundColor: colors.surface }]}
              onPress={() => void setThemeMode(isDark ? 'light' : 'dark')}
              accessibilityLabel="Cambiar tema papel o carbón"
            >
              {isDark ? <Sun size={18} color={colors.ink} /> : <Moon size={18} color={colors.ink} />}
            </TouchableOpacity>
          </View>
        </View>

        <PaperCard colors={colors} style={styles.heroCard}>
          <Text style={[styles.heroLabel, { color: colors.muted }]}>
            PATRIMONIO NETO ({settings.baseCurrency})
          </Text>
          <AmountText
            amount={totalBase}
            currency={settings.baseCurrency}
            colors={colors}
            hidden={settings.discreetMode}
            style={styles.heroAmount}
          />
          <HairlineRule colors={colors} style={styles.heroRule} />
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.muted }]}>Cuentas activas</Text>
            <Text style={[styles.metaValue, { color: colors.ink }]}>{accounts.length}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.muted }]}>Tasas de cambio</Text>
            <Text style={[styles.metaValue, { color: colors.ink }]}>
              {formatRelativeSync(settings.lastRatesSync)}
            </Text>
          </View>
        </PaperCard>

        <PaperCard colors={colors}>
          <SectionHeader
            title="Cuentas"
            colors={colors}
            right={
              <TouchableOpacity
                style={styles.inlineAction}
                onPress={() => {
                  setNewAccCurrency(settings.baseCurrency);
                  setAccountModalOpen(true);
                }}
              >
                <Plus size={14} color={colors.ink} />
                <Text style={[styles.inlineActionText, { color: colors.ink }]}>Nueva</Text>
              </TouchableOpacity>
            }
          />
          {accounts.map((acc, idx) => {
            const converted = convertAmount(
              acc.currentBalance,
              acc.currency,
              settings.baseCurrency,
              rates,
              settings.baseCurrency
            );
            return (
              <LedgerRow
                key={acc.id}
                title={acc.name}
                subtitle={`${ACCOUNT_TYPE_LABELS[acc.type]} · ${acc.currency}`}
                colors={colors}
                last={idx === accounts.length - 1}
                right={
                  <View>
                    <AmountText
                      amount={acc.currentBalance}
                      currency={acc.currency}
                      colors={colors}
                      hidden={settings.discreetMode}
                    />
                    {acc.currency !== settings.baseCurrency ? (
                      <AmountText
                        amount={converted}
                        currency={settings.baseCurrency}
                        colors={colors}
                        tone="muted"
                        hidden={settings.discreetMode}
                        style={styles.convertedSub}
                      />
                    ) : null}
                  </View>
                }
              />
            );
          })}
        </PaperCard>

        <PaperCard colors={colors}>
          <SectionHeader
            title={`Tasas · 1 ${settings.baseCurrency}`}
            colors={colors}
            right={
              <View style={styles.rateHeaderActions}>
                <TouchableOpacity
                  style={styles.inlineAction}
                  onPress={() => void syncRates()}
                  disabled={syncingRates}
                >
                  <RefreshCw size={13} color={colors.ink} />
                  <Text style={[styles.inlineActionText, { color: colors.ink }]}>
                    {syncingRates ? 'Sincronizando...' : 'Actualizar'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.inlineAction}
                  onPress={() => setRatesModalOpen(true)}
                >
                  <Text style={[styles.inlineActionText, { color: colors.accent }]}>Ver todas</Text>
                </TouchableOpacity>
              </View>
            }
          />
          {lastSyncMessage ? (
            <View style={[styles.syncBanner, { borderBottomColor: colors.rule }]}>
              <Text style={[styles.syncBannerText, { color: colors.muted }]}>{lastSyncMessage}</Text>
            </View>
          ) : null}
          {featuredRates.slice(0, 5).map((rate, idx) => {
            const meta = getCurrencyMeta(rate.code);
            return (
              <LedgerRow
                key={rate.code}
                title={`${rate.code} — ${meta.name}`}
                subtitle={rate.isManual ? 'Tasa manual fija' : 'Automática (caché local)'}
                colors={colors}
                last={idx === Math.min(featuredRates.length, 5) - 1}
                onPress={() => handleOpenRateEdit(rate.code, rate.rateFromBase)}
                right={
                  <View style={styles.rateRight}>
                    <Text style={[styles.rateValue, { color: colors.ink }]}>
                      {formatRate(rate.rateFromBase)}
                    </Text>
                    <Edit3 size={12} color={colors.muted} />
                  </View>
                }
              />
            );
          })}
        </PaperCard>

        <Text style={[styles.footerNote, { color: colors.muted }]}>
          Folio · Bloque 2 listo (SQLite + Diseño Paper + Multi-moneda). Próximo: Bloque 3 (Movimientos y calculadora).
        </Text>
      </ScrollView>

      {/* Modal: Todas las tasas de cambio */}
      <Modal visible={ratesModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.bg, borderColor: colors.rule }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.rule }]}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                Tasas respecto a 1 {settings.baseCurrency}
              </Text>
              <TouchableOpacity onPress={() => setRatesModalOpen(false)}>
                <X size={20} color={colors.ink} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalList}>
              <PaperCard colors={colors}>
                {rates
                  .filter((r) => r.code !== settings.baseCurrency)
                  .map((rate, idx, arr) => {
                    const meta = getCurrencyMeta(rate.code);
                    return (
                      <LedgerRow
                        key={rate.code}
                        title={`${rate.code} — ${meta.name}`}
                        subtitle={rate.isManual ? 'Manual · Toca para editar' : 'Automática · Toca para fijar'}
                        colors={colors}
                        last={idx === arr.length - 1}
                        onPress={() => {
                          setRatesModalOpen(false);
                          handleOpenRateEdit(rate.code, rate.rateFromBase);
                        }}
                        right={
                          <Text style={[styles.rateValue, { color: rate.isManual ? colors.accent : colors.ink }]}>
                            {formatRate(rate.rateFromBase)}
                          </Text>
                        }
                      />
                    );
                  })}
              </PaperCard>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal: Editar tasa manual */}
      <Modal visible={editingCode !== null} animationType="fade" transparent>
        <View style={styles.modalBackdropCenter}>
          <PaperCard colors={colors} style={styles.dialogCard}>
            <Text style={[styles.modalTitle, { color: colors.ink }]}>
              Tasa manual · {editingCode}
            </Text>
            <Text style={[styles.dialogSub, { color: colors.muted }]}>
              ¿Cuántos {editingCode} equivalen a 1 {settings.baseCurrency}? Las tasas manuales no se sobrescriben al sincronizar.
            </Text>
            <TextInput
              value={manualRateInput}
              onChangeText={setManualRateInput}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                styles.inputMono,
                { color: colors.ink, borderColor: colors.rule, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.dialogActions}>
              <InkButton
                label="Usar automática"
                variant="outline"
                colors={colors}
                onPress={async () => {
                  if (editingCode) await resetManualRate(editingCode);
                  setEditingCode(null);
                }}
                style={styles.flex}
              />
              <InkButton
                label="Guardar"
                colors={colors}
                onPress={() => void handleSaveManualRate()}
                style={styles.flex}
              />
            </View>
            <TouchableOpacity style={styles.cancelLink} onPress={() => setEditingCode(null)}>
              <Text style={[styles.cancelLinkText, { color: colors.muted }]}>Cancelar</Text>
            </TouchableOpacity>
          </PaperCard>
        </View>
      </Modal>

      {/* Modal: Nueva cuenta */}
      <Modal visible={accountModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.bg, borderColor: colors.rule }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.rule }]}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Nueva cuenta</Text>
              <TouchableOpacity onPress={() => setAccountModalOpen(false)}>
                <X size={20} color={colors.ink} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalForm}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>NOMBRE</Text>
              <TextInput
                value={newAccName}
                onChangeText={setNewAccName}
                placeholder="Ej. Banco Unión, Ahorros USD..."
                placeholderTextColor={colors.muted}
                style={[styles.input, { color: colors.ink, borderColor: colors.rule, backgroundColor: colors.surface }]}
              />

              <Text style={[styles.fieldLabel, styles.spacer, { color: colors.muted }]}>TIPO</Text>
              <View style={styles.chipWrap}>
                {ACCOUNT_TYPES.map((t) => (
                  <Chip
                    key={t}
                    label={ACCOUNT_TYPE_LABELS[t]}
                    selected={newAccType === t}
                    onPress={() => setNewAccType(t)}
                    colors={colors}
                  />
                ))}
              </View>

              <Text style={[styles.fieldLabel, styles.spacer, { color: colors.muted }]}>MONEDA</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.currencyStrip}>
                {CURRENCIES.map((c) => (
                  <Chip
                    key={c.code}
                    label={`${c.code} (${c.symbol})`}
                    selected={newAccCurrency === c.code}
                    onPress={() => setNewAccCurrency(c.code)}
                    colors={colors}
                  />
                ))}
              </ScrollView>

              <Text style={[styles.fieldLabel, styles.spacer, { color: colors.muted }]}>
                SALDO INICIAL ({newAccCurrency})
              </Text>
              <TextInput
                value={newAccBalance}
                onChangeText={setNewAccBalance}
                keyboardType="decimal-pad"
                style={[styles.input, styles.inputMono, { color: colors.ink, borderColor: colors.rule, backgroundColor: colors.surface }]}
              />

              <InkButton
                label="Guardar cuenta"
                onPress={() => void handleCreateAccount()}
                colors={colors}
                style={styles.saveAccountBtn}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <FolioWorkspace />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    textAlign: 'center',
  },
  errorTitle: {
    fontFamily: TYPO.serif,
    fontSize: 20,
    fontWeight: '600',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  kicker: {
    fontFamily: TYPO.sans,
    fontSize: 10,
    letterSpacing: 1.6,
    fontWeight: '600',
    marginBottom: 4,
  },
  brand: {
    fontFamily: TYPO.serif,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    padding: 20,
  },
  heroLabel: {
    fontFamily: TYPO.sans,
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: '600',
    marginBottom: 8,
  },
  heroAmount: {
    fontSize: 32,
    textAlign: 'left',
    marginBottom: 16,
  },
  heroRule: {
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  metaLabel: {
    fontFamily: TYPO.sans,
    fontSize: 12,
  },
  metaValue: {
    ...monoNum,
    fontSize: 12,
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineActionText: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  convertedSub: {
    fontSize: 11,
    marginTop: 2,
  },
  rateHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  syncBanner: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  syncBannerText: {
    fontFamily: TYPO.sans,
    fontSize: 11,
  },
  rateRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rateValue: {
    ...monoNum,
    fontSize: 14,
    fontWeight: '600',
  },
  footerNote: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalSheet: {
    maxHeight: '85%',
    borderTopWidth: 1,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontFamily: TYPO.serif,
    fontSize: 20,
    fontWeight: '600',
  },
  modalList: {
    padding: 20,
  },
  modalForm: {
    padding: 20,
    paddingBottom: 36,
  },
  dialogCard: {
    padding: 20,
    gap: 12,
  },
  dialogSub: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    lineHeight: 19,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  cancelLinkText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
  },
  fieldLabel: {
    fontFamily: TYPO.sans,
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: '600',
    marginBottom: 8,
  },
  spacer: {
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: TYPO.sans,
    fontSize: 15,
  },
  inputMono: {
    ...monoNum,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'right',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyStrip: {
    gap: 8,
  },
  saveAccountBtn: {
    marginTop: 22,
  },
});
