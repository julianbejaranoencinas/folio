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
import {
  Banknote,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Landmark,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  X,
} from 'lucide-react-native';
import {
  AmountText,
  Chip,
  DoubleRule,
  FolioSeal,
  InkButton,
  InkTile,
  LedgerRow,
  PaperCard,
  SectionHeader,
  StampBadge,
} from './src/components/InkPrimitives';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from './src/constants/categories';
import { CURRENCIES, getCurrencyMeta } from './src/constants/currencies';
import { AppProvider, useApp } from './src/context/AppContext';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { convertAmount } from './src/services/exchangeRates';
import { monoNum, PaperPalette, RADIUS, TYPO } from './src/theme/paper';
import { AccountType } from './src/types/finance';
import { formatRate, formatRelativeSync, parseDecimalInput } from './src/utils/format';

function getEditionLabel(): string {
  const months = [
    'ENERO',
    'FEBRERO',
    'MARZO',
    'ABRIL',
    'MAYO',
    'JUNIO',
    'JULIO',
    'AGOSTO',
    'SEPTIEMBRE',
    'OCTUBRE',
    'NOVIEMBRE',
    'DICIEMBRE',
  ];
  const now = new Date();
  return `${months[now.getMonth()]} ${now.getFullYear()}`;
}

function renderAccountIcon(type: AccountType, color: string) {
  switch (type) {
    case 'bank':
      return <Landmark size={17} color={color} />;
    case 'debit':
      return <CreditCard size={17} color={color} />;
    case 'credit':
      return <CreditCard size={17} color={color} />;
    case 'wallet':
      return <Smartphone size={17} color={color} />;
    default:
      return <Banknote size={17} color={color} />;
  }
}

function getAccountTone(type: AccountType): 'income' | 'accent' | 'brass' | 'expense' | 'ink' {
  switch (type) {
    case 'bank':
      return 'accent';
    case 'debit':
      return 'ink';
    case 'credit':
      return 'expense';
    case 'wallet':
      return 'brass';
    default:
      return 'income';
  }
}

function getToneFg(colors: PaperPalette, tone: 'income' | 'accent' | 'brass' | 'expense' | 'ink') {
  if (tone === 'income') return colors.income;
  if (tone === 'accent') return colors.accent;
  if (tone === 'brass') return colors.brass;
  if (tone === 'expense') return colors.expense;
  return colors.ink;
}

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

  const manualRateCount = useMemo(() => rates.filter((r) => r.isManual).length, [rates]);
  const currencyCount = useMemo(
    () => new Set(accounts.map((a) => a.currency)).size,
    [accounts]
  );

  if (!isReady) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <FolioSeal colors={colors} size={52} />
        <ActivityIndicator color={colors.ink} style={styles.loaderSpin} />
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
        {/* Editorial Masthead */}
        <View style={styles.masthead}>
          <View style={styles.mastheadRow}>
            <View style={styles.mastheadLeft}>
              <FolioSeal colors={colors} size={46} />
              <View>
                <Text style={[styles.edition, { color: colors.brass }]}>
                  {getEditionLabel()} · {baseMeta.code}
                </Text>
                <Text style={[styles.brand, { color: colors.ink }]}>Folio</Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    borderColor: colors.borderStrong,
                    backgroundColor: settings.discreetMode ? colors.inverseBg : colors.surface,
                  },
                ]}
                onPress={() => void toggleDiscreet()}
                accessibilityLabel="Modo discreto"
              >
                {settings.discreetMode ? (
                  <EyeOff size={17} color={colors.inverseInk} />
                ) : (
                  <Eye size={17} color={colors.ink} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  { borderColor: colors.borderStrong, backgroundColor: colors.surface },
                ]}
                onPress={() => void setThemeMode(isDark ? 'light' : 'dark')}
                accessibilityLabel="Cambiar tema papel o carbón"
              >
                {isDark ? <Sun size={17} color={colors.brass} /> : <Moon size={17} color={colors.ink} />}
              </TouchableOpacity>
            </View>
          </View>
          <DoubleRule colors={colors} style={styles.mastheadRule} />
        </View>

        {/* Passbook Hero Summary */}
        <PaperCard colors={colors} accentTone="ink">
          <View style={styles.heroInner}>
            <View style={styles.heroTopRow}>
              <Text style={[styles.heroLabel, { color: colors.muted }]}>
                PATRIMONIO CONSOLIDADO
              </Text>
              <StampBadge
                label={settings.lastRatesSync ? 'EN CACHÉ' : 'REF. LOCAL'}
                colors={colors}
                tone={settings.lastRatesSync ? 'income' : 'brass'}
              />
            </View>

            <AmountText
              amount={totalBase}
              currency={settings.baseCurrency}
              colors={colors}
              tone={totalBase < 0 ? 'expense' : 'ink'}
              hidden={settings.discreetMode}
              style={styles.heroAmount}
            />

            {/* Classic accounting double underline under total */}
            <DoubleRule colors={colors} tone="brass" style={styles.heroDoubleRule} />

            {/* Ruled KPI Strip */}
            <View style={[styles.kpiStrip, { borderColor: colors.rule, backgroundColor: colors.surfaceAlt }]}>
              <View style={[styles.kpiCell, { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.rule }]}>
                <Text style={[styles.kpiLabel, { color: colors.muted }]}>CUENTAS</Text>
                <Text style={[styles.kpiValue, { color: colors.ink }]}>
                  {String(accounts.length).padStart(2, '0')}
                </Text>
              </View>
              <View style={[styles.kpiCell, { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.rule }]}>
                <Text style={[styles.kpiLabel, { color: colors.muted }]}>DIVISAS</Text>
                <Text style={[styles.kpiValue, { color: colors.accent }]}>
                  {String(currencyCount).padStart(2, '0')}
                </Text>
              </View>
              <View style={styles.kpiCell}>
                <Text style={[styles.kpiLabel, { color: colors.muted }]}>FIJAS</Text>
                <Text style={[styles.kpiValue, { color: manualRateCount > 0 ? colors.brass : colors.muted }]}>
                  {String(manualRateCount).padStart(2, '0')}
                </Text>
              </View>
            </View>

            <Text style={[styles.syncCaption, { color: colors.muted }]}>
              {formatRelativeSync(settings.lastRatesSync)}
            </Text>
          </View>
        </PaperCard>

        {/* Accounts Ledger */}
        <PaperCard colors={colors} accentTone="income">
          <SectionHeader
            title="Cuentas activas"
            subtitle="Saldos por libreta y moneda"
            colors={colors}
            accentTone="income"
            right={
              <TouchableOpacity
                style={[
                  styles.headerPillBtn,
                  { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                ]}
                onPress={() => {
                  setNewAccCurrency(settings.baseCurrency);
                  setAccountModalOpen(true);
                }}
              >
                <Plus size={13} color={colors.ink} />
                <Text style={[styles.headerPillText, { color: colors.ink }]}>NUEVA</Text>
              </TouchableOpacity>
            }
          />
          {accounts.map((acc, idx) => {
            const tone = getAccountTone(acc.type);
            const iconColor = getToneFg(colors, tone);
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
                subtitle={`Moneda ${acc.currency}${acc.currency !== settings.baseCurrency ? ` · ≈ en ${settings.baseCurrency}` : ''}`}
                colors={colors}
                striped={idx % 2 === 1}
                last={idx === accounts.length - 1}
                leading={
                  <InkTile colors={colors} tone={tone} size={38}>
                    {renderAccountIcon(acc.type, iconColor)}
                  </InkTile>
                }
                metaBadge={
                  <StampBadge
                    label={ACCOUNT_TYPE_LABELS[acc.type]}
                    colors={colors}
                    tone={tone}
                  />
                }
                right={
                  <View>
                    <AmountText
                      amount={acc.currentBalance}
                      currency={acc.currency}
                      colors={colors}
                      tone={acc.currentBalance < 0 ? 'expense' : 'ink'}
                      hidden={settings.discreetMode}
                      style={styles.accountAmount}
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

        {/* Exchange Rate Board */}
        <PaperCard colors={colors} accentTone="accent">
          <SectionHeader
            title={`Pizarra de cambio · 1 ${settings.baseCurrency}`}
            subtitle="Toca una divisa para fijar tasa manual"
            colors={colors}
            accentTone="accent"
            right={
              <TouchableOpacity
                style={[
                  styles.headerPillBtn,
                  { backgroundColor: colors.accent, borderColor: colors.accent },
                ]}
                onPress={() => void syncRates()}
                disabled={syncingRates}
              >
                <RefreshCw size={12} color="#FCFBF7" />
                <Text style={[styles.headerPillText, { color: '#FCFBF7' }]}>
                  {syncingRates ? '...' : 'SYNC'}
                </Text>
              </TouchableOpacity>
            }
          />
          {lastSyncMessage ? (
            <View
              style={[
                styles.syncBanner,
                { borderBottomColor: colors.rule, backgroundColor: colors.brassBg },
              ]}
            >
              <Text style={[styles.syncBannerText, { color: colors.brass }]}>{lastSyncMessage}</Text>
            </View>
          ) : null}
          {featuredRates.slice(0, 5).map((rate, idx) => {
            const meta = getCurrencyMeta(rate.code);
            return (
              <LedgerRow
                key={rate.code}
                title={meta.name}
                subtitle={`1 ${settings.baseCurrency} = ${formatRate(rate.rateFromBase)} ${rate.code}`}
                colors={colors}
                striped={idx % 2 === 1}
                last={idx === Math.min(featuredRates.length, 5) - 1}
                onPress={() => handleOpenRateEdit(rate.code, rate.rateFromBase)}
                leading={
                  <InkTile colors={colors} tone={rate.isManual ? 'brass' : 'accent'} size={36}>
                    <Text
                      style={[
                        styles.rateCodeTile,
                        { color: rate.isManual ? colors.brass : colors.accent },
                      ]}
                    >
                      {rate.code}
                    </Text>
                  </InkTile>
                }
                metaBadge={
                  <StampBadge
                    label={rate.isManual ? 'MANUAL' : 'AUTO'}
                    colors={colors}
                    tone={rate.isManual ? 'brass' : 'accent'}
                  />
                }
                right={
                  <View style={styles.rateRight}>
                    <Text
                      style={[
                        styles.rateValue,
                        { color: rate.isManual ? colors.brass : colors.ink },
                      ]}
                    >
                      {formatRate(rate.rateFromBase)}
                    </Text>
                    <Edit3 size={12} color={colors.muted} />
                  </View>
                }
              />
            );
          })}
          <TouchableOpacity
            style={[
              styles.cardFooterBtn,
              { borderTopColor: colors.rule, backgroundColor: colors.surfaceAlt },
            ]}
            onPress={() => setRatesModalOpen(true)}
          >
            <Text style={[styles.cardFooterText, { color: colors.accent }]}>
              VER TABLA COMPLETA DE DIVISAS ({rates.length})
            </Text>
          </TouchableOpacity>
        </PaperCard>

        {/* Archival Colophon Footer */}
        <View style={styles.colophon}>
          <DoubleRule colors={colors} tone="rule" />
          <View style={styles.colophonRow}>
            <ShieldCheck size={14} color={colors.income} />
            <Text style={[styles.colophonText, { color: colors.muted }]}>
              SQLITE LOCAL · SIN TELEMETRÍA · ESTILO LIBRETA
            </Text>
          </View>
          <Text style={[styles.colophonSub, { color: colors.muted }]}>
            Folio · Bloque 2 con carácter editorial · Siguiente: Movimientos y calculadora
          </Text>
        </View>
      </ScrollView>

      {/* Modal: Todas las tasas de cambio */}
      <Modal visible={ratesModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.bg, borderColor: colors.borderStrong },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                { borderBottomColor: colors.borderStrong, backgroundColor: colors.surface },
              ]}
            >
              <View>
                <Text style={[styles.modalKicker, { color: colors.accent }]}>
                  PIZARRA COMPLETA
                </Text>
                <Text style={[styles.modalTitle, { color: colors.ink }]}>
                  1 {settings.baseCurrency} en otras monedas
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.iconBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bg }]}
                onPress={() => setRatesModalOpen(false)}
              >
                <X size={18} color={colors.ink} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalList}>
              <PaperCard colors={colors} accentTone="accent">
                {rates
                  .filter((r) => r.code !== settings.baseCurrency)
                  .map((rate, idx, arr) => {
                    const meta = getCurrencyMeta(rate.code);
                    return (
                      <LedgerRow
                        key={rate.code}
                        title={`${rate.code} — ${meta.name}`}
                        subtitle="Toca para editar tasa manual"
                        colors={colors}
                        striped={idx % 2 === 1}
                        last={idx === arr.length - 1}
                        metaBadge={
                          <StampBadge
                            label={rate.isManual ? 'MANUAL' : 'AUTO'}
                            colors={colors}
                            tone={rate.isManual ? 'brass' : 'accent'}
                          />
                        }
                        onPress={() => {
                          setRatesModalOpen(false);
                          handleOpenRateEdit(rate.code, rate.rateFromBase);
                        }}
                        right={
                          <Text
                            style={[
                              styles.rateValue,
                              { color: rate.isManual ? colors.brass : colors.ink },
                            ]}
                          >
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
          <PaperCard colors={colors} accentTone="brass">
            <View style={styles.dialogInner}>
              <View style={styles.dialogHeader}>
                <Text style={[styles.modalTitle, { color: colors.ink }]}>
                  Tasa fija · {editingCode}
                </Text>
                <StampBadge label="MANUAL" colors={colors} tone="brass" />
              </View>
              <Text style={[styles.dialogSub, { color: colors.inkSoft }]}>
                ¿Cuántos {editingCode} equivalen a 1 {settings.baseCurrency}? Las tasas fijadas manualmente se protegen cuando sincronizas.
              </Text>
              <TextInput
                value={manualRateInput}
                onChangeText={setManualRateInput}
                keyboardType="decimal-pad"
                style={[
                  styles.input,
                  styles.inputMono,
                  {
                    color: colors.ink,
                    borderColor: colors.borderStrong,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
              <View style={styles.dialogActions}>
                <InkButton
                  label="Automática"
                  variant="outline"
                  colors={colors}
                  onPress={async () => {
                    if (editingCode) await resetManualRate(editingCode);
                    setEditingCode(null);
                  }}
                  style={styles.flex}
                />
                <InkButton
                  label="Fijar tasa"
                  variant="accent"
                  colors={colors}
                  onPress={() => void handleSaveManualRate()}
                  style={styles.flex}
                />
              </View>
              <TouchableOpacity style={styles.cancelLink} onPress={() => setEditingCode(null)}>
                <Text style={[styles.cancelLinkText, { color: colors.muted }]}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </PaperCard>
        </View>
      </Modal>

      {/* Modal: Nueva cuenta */}
      <Modal visible={accountModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.bg, borderColor: colors.borderStrong },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                { borderBottomColor: colors.borderStrong, backgroundColor: colors.surface },
              ]}
            >
              <View>
                <Text style={[styles.modalKicker, { color: colors.income }]}>
                  NUEVA LIBRETA
                </Text>
                <Text style={[styles.modalTitle, { color: colors.ink }]}>Agregar cuenta</Text>
              </View>
              <TouchableOpacity
                style={[styles.iconBtn, { borderColor: colors.borderStrong, backgroundColor: colors.bg }]}
                onPress={() => setAccountModalOpen(false)}
              >
                <X size={18} color={colors.ink} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalForm}>
              <PaperCard colors={colors} accentTone="income">
                <View style={styles.modalFormInner}>
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>NOMBRE</Text>
                <TextInput
                  value={newAccName}
                  onChangeText={setNewAccName}
                  placeholder="Ej. Banco Unión, Ahorros USD..."
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.bg },
                  ]}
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
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.currencyStrip}
                >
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
                  style={[
                    styles.input,
                    styles.inputMono,
                    { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.bg },
                  ]}
                />

                  <InkButton
                    label="Guardar cuenta"
                    onPress={() => void handleCreateAccount()}
                    colors={colors}
                    style={styles.saveAccountBtn}
                  />
                </View>
              </PaperCard>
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
  container: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 38,
    gap: 16,
  },
  masthead: {
    gap: 12,
  },
  mastheadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mastheadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  edition: {
    fontFamily: TYPO.mono,
    fontSize: 9.5,
    letterSpacing: 1.5,
    fontWeight: '700',
    marginBottom: 1,
  },
  brand: {
    fontFamily: TYPO.serif,
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '700',
  },
  mastheadRule: {
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderBottomWidth: 2.5,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInner: {
    padding: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heroLabel: {
    fontFamily: TYPO.mono,
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 34,
    lineHeight: 38,
    textAlign: 'left',
  },
  heroDoubleRule: {
    marginTop: 12,
    marginBottom: 14,
  },
  kpiStrip: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    marginBottom: 10,
  },
  kpiCell: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  kpiLabel: {
    fontFamily: TYPO.mono,
    fontSize: 9,
    letterSpacing: 1.1,
    fontWeight: '700',
    marginBottom: 2,
  },
  kpiValue: {
    ...monoNum,
    fontSize: 16,
    fontWeight: '700',
  },
  syncCaption: {
    fontFamily: TYPO.serif,
    fontSize: 11.5,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  headerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  headerPillText: {
    fontFamily: TYPO.mono,
    fontSize: 10,
    letterSpacing: 0.9,
    fontWeight: '700',
  },
  accountAmount: {
    fontSize: 14.5,
  },
  convertedSub: {
    fontSize: 11,
    marginTop: 2,
  },
  syncBanner: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  syncBannerText: {
    fontFamily: TYPO.sans,
    fontSize: 11.5,
    fontWeight: '600',
  },
  rateCodeTile: {
    ...monoNum,
    fontSize: 10.5,
    fontWeight: '700',
  },
  rateRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rateValue: {
    ...monoNum,
    fontSize: 14,
    fontWeight: '700',
  },
  cardFooterBtn: {
    borderTopWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cardFooterText: {
    fontFamily: TYPO.mono,
    fontSize: 10,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
  colophon: {
    marginTop: 6,
    gap: 8,
    alignItems: 'center',
  },
  colophonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colophonText: {
    fontFamily: TYPO.mono,
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
  colophonSub: {
    fontFamily: TYPO.serif,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.55)',
    justifyContent: 'flex-end',
  },
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalSheet: {
    maxHeight: '86%',
    borderTopWidth: 2,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalKicker: {
    fontFamily: TYPO.mono,
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: '700',
    marginBottom: 2,
  },
  modalTitle: {
    fontFamily: TYPO.serif,
    fontSize: 20,
    fontWeight: '700',
  },
  modalList: {
    padding: 18,
    paddingBottom: 34,
  },
  modalForm: {
    padding: 18,
    paddingBottom: 36,
  },
  modalFormInner: {
    padding: 16,
  },
  dialogInner: {
    padding: 18,
    gap: 12,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    fontWeight: '500',
  },
  fieldLabel: {
    fontFamily: TYPO.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '700',
    marginBottom: 7,
  },
  spacer: {
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: TYPO.sans,
    fontSize: 15,
  },
  inputMono: {
    ...monoNum,
    fontSize: 19,
    fontWeight: '700',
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
