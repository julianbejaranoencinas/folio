import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Search } from 'lucide-react-native';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from '../constants/categories';
import { CURRENCIES, getCurrencyMeta } from '../constants/currencies';
import { useApp } from '../context/AppContext';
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
} from '../components/InkPrimitives';
import { monoNum, RADIUS, TYPO } from '../theme/paper';
import { AccountType } from '../types/finance';
import { parseDecimalInput } from '../utils/format';

export function OnboardingScreen() {
  const { colors, completeOnboarding } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [search, setSearch] = useState('');
  const [baseCurrency, setBaseCurrency] = useState('BOB');

  const [accountName, setAccountName] = useState('Cuenta principal');
  const [accountType, setAccountType] = useState<AccountType>('cash');
  const [accountCurrency, setAccountCurrency] = useState('BOB');
  const [balanceInput, setBalanceInput] = useState('0');
  const [saving, setSaving] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [balanceTouched, setBalanceTouched] = useState(false);

  const filteredCurrencies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    );
  }, [search]);

  const previewAmount = useMemo(() => {
    const parsed = balanceInput.trim() === '' ? 0 : parseDecimalInput(balanceInput);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [balanceInput]);

  const cleanAccountName = accountName.trim();
  const nameInvalid = cleanAccountName.length === 0;
  const balanceRaw = balanceInput.trim();
  const parsedBalanceValue = balanceRaw === '' ? 0 : parseDecimalInput(balanceRaw);
  const balanceValid = Number.isFinite(parsedBalanceValue);
  const canFinish = !nameInvalid && balanceValid;
  const nameError =
    nameTouched && nameInvalid ? 'Escribe un nombre para la cuenta.' : null;
  const balanceError =
    balanceTouched && !balanceValid
      ? 'Escribe un saldo válido (ej. 1500,50).'
      : null;

  const handleNext = () => {
    setAccountCurrency(baseCurrency);
    setNameTouched(false);
    setBalanceTouched(false);
    setStep(2);
  };

  const handleFinish = async () => {
    if (!canFinish) return;

    setSaving(true);
    try {
      await completeOnboarding({
        baseCurrency,
        accountName: cleanAccountName,
        accountType,
        accountCurrency,
        initialBalance: parsedBalanceValue,
      });
    } catch (err) {
      Alert.alert(
        'Error al guardar',
        err instanceof Error ? err.message : 'No se pudo completar la configuración inicial.'
      );
      setSaving(false);
    }
  };

  const baseMeta = getCurrencyMeta(baseCurrency);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.bg }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Editorial Passbook Masthead */}
        <View style={styles.header}>
          <View style={styles.mastheadRow}>
            <FolioSeal colors={colors} size={46} />
            <View style={styles.mastheadText}>
              <Text style={[styles.kicker, { color: colors.brass }]}>
                CONFIGURACIÓN INICIAL
              </Text>
              <Text style={[styles.brand, { color: colors.ink }]}>Folio</Text>
            </View>
          </View>

          <DoubleRule colors={colors} style={styles.mastheadRule} />

          {/* Stamped 2-step indicator */}
          <View style={styles.stepsBar}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setStep(1)}
              accessibilityRole="button"
              accessibilityLabel="Paso 1: Moneda principal"
              accessibilityState={{ selected: step === 1 }}
              style={[
                styles.stepBox,
                {
                  borderColor: step === 1 ? colors.borderStrong : colors.rule,
                  backgroundColor: step === 1 ? colors.surface : colors.surfaceAlt,
                  borderBottomWidth: step === 1 ? 2.5 : 1,
                },
              ]}
            >
              <Text style={[styles.stepNum, { color: step === 1 ? colors.brass : colors.muted }]}>
                01
              </Text>
              <Text style={[styles.stepLabel, { color: step === 1 ? colors.ink : colors.muted }]}>
                MONEDA PRINCIPAL
              </Text>
            </TouchableOpacity>
            <View
              style={[
                styles.stepBox,
                {
                  borderColor: step === 2 ? colors.borderStrong : colors.rule,
                  backgroundColor: step === 2 ? colors.surface : colors.surfaceAlt,
                  borderBottomWidth: step === 2 ? 2.5 : 1,
                },
              ]}
            >
              <Text style={[styles.stepNum, { color: step === 2 ? colors.brass : colors.muted }]}>
                02
              </Text>
              <Text style={[styles.stepLabel, { color: step === 2 ? colors.ink : colors.muted }]}>
                PRIMERA CUENTA
              </Text>
            </View>
          </View>

          <Text style={[styles.subtitle, { color: colors.inkSoft }]}>
            {step === 1
              ? 'Elige tu moneda principal. Podrás agregar cuentas en otras monedas más adelante.'
              : 'Registra tu primera cuenta: elige su tipo y anota el saldo inicial.'}
          </Text>
        </View>

        {step === 1 ? (
          <>
            <View style={styles.searchWrap}>
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                  },
                ]}
              >
                <Search size={16} color={colors.muted} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Buscar divisa (BOB, USD, EUR, MXN...)"
                  placeholderTextColor={colors.muted}
                  style={[styles.searchInput, { color: colors.ink }]}
                  autoCapitalize="characters"
                />
              </View>
            </View>

            <ScrollView contentContainerStyle={styles.listContent}>
              <PaperCard colors={colors} accentTone="accent">
                <SectionHeader
                  title="Elige tu moneda"
                  subtitle={`${filteredCurrencies.length} divisas disponibles`}
                  colors={colors}
                  accentTone="accent"
                />
                {filteredCurrencies.map((cur, index) => {
                  const selected = cur.code === baseCurrency;
                  return (
                    <LedgerRow
                      key={cur.code}
                      title={cur.name}
                      colors={colors}
                      striped={!selected && index % 2 === 1}
                      last={index === filteredCurrencies.length - 1}
                      onPress={() => setBaseCurrency(cur.code)}
                      accessibilityState={{ selected }}
                      leading={
                        <InkTile
                          colors={colors}
                          tone={selected ? 'brass' : 'muted'}
                          size={38}
                        >
                          <Text
                            style={[
                              styles.symbolTile,
                              { color: selected ? colors.brass : colors.inkSoft },
                            ]}
                          >
                            {cur.symbol}
                          </Text>
                        </InkTile>
                      }
                      metaBadge={
                        <StampBadge
                          label={cur.region}
                          colors={colors}
                          tone={cur.region === 'LATAM' ? 'income' : 'accent'}
                        />
                      }
                      right={
                        selected ? (
                          <View
                            style={[
                              styles.checkBadge,
                              {
                                backgroundColor: colors.inverseBg,
                                borderColor: colors.borderStrong,
                              },
                            ]}
                          >
                            <Check size={14} color={colors.inverseInk} />
                          </View>
                        ) : (
                          <Text style={[styles.codeMono, { color: colors.muted }]}>
                            {cur.code}
                          </Text>
                        )
                      }
                    />
                  );
                })}
                {filteredCurrencies.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <Text style={[styles.emptyText, { color: colors.muted }]}>
                      No se encontraron monedas para &quot;{search}&quot;.
                    </Text>
                  </View>
                ) : null}
              </PaperCard>
            </ScrollView>

            <View
              style={[
                styles.footer,
                { borderTopColor: colors.borderStrong, backgroundColor: colors.surface },
              ]}
            >
              <InkButton
                label={`Continuar con ${baseMeta.code} (${baseMeta.symbol})`}
                onPress={handleNext}
                colors={colors}
              />
            </View>
          </>
        ) : (
          <>
            <ScrollView contentContainerStyle={styles.formContent}>
              {/* Live Passbook Preview Ticket */}
              <PaperCard colors={colors} accentTone="income">
                <View style={styles.previewInner}>
                  <View style={styles.previewTop}>
                    <Text style={[styles.previewKicker, { color: colors.muted }]}>
                      VISTA PREVIA
                    </Text>
                    <StampBadge
                      label={ACCOUNT_TYPE_LABELS[accountType]}
                      colors={colors}
                      tone="income"
                    />
                  </View>
                  <Text style={[styles.previewName, { color: colors.ink }]} numberOfLines={2}>
                    {accountName.trim() || 'Nueva cuenta'}
                  </Text>
                  <DoubleRule colors={colors} tone="rule" style={styles.previewRule} />
                  <View style={styles.previewBalanceRow}>
                    <Text style={[styles.previewBalLabel, { color: colors.muted }]}>
                      SALDO INICIAL ({accountCurrency})
                    </Text>
                    <AmountText
                      amount={previewAmount}
                      currency={accountCurrency}
                      colors={colors}
                      tone="income"
                      style={styles.previewAmount}
                    />
                  </View>
                </View>
              </PaperCard>

              <PaperCard colors={colors} style={styles.formCard}>
                <SectionHeader
                  title="Datos de la cuenta"
                  colors={colors}
                  accentTone="brass"
                />
                <View style={styles.formInner}>
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                    NOMBRE DE LA CUENTA
                  </Text>
                  <TextInput
                    value={accountName}
                    onChangeText={(value) => {
                      setAccountName(value);
                      setNameTouched(true);
                    }}
                    onBlur={() => setNameTouched(true)}
                    placeholder="Ej. Efectivo, Banco Unión, Billetera..."
                    placeholderTextColor={colors.muted}
                    accessibilityLabel="Nombre de la cuenta"
                    style={[
                      styles.input,
                      {
                        color: colors.ink,
                        borderColor: nameError ? colors.expense : colors.borderStrong,
                        backgroundColor: colors.bg,
                      },
                    ]}
                  />
                  {nameError ? (
                    <Text
                      style={[styles.fieldError, { color: colors.expense }]}
                      accessibilityLiveRegion="polite"
                    >
                      {nameError}
                    </Text>
                  ) : null}

                  <Text style={[styles.fieldLabel, styles.fieldSpacer, { color: colors.muted }]}>
                    CLASE DE CUENTA
                  </Text>
                  <View style={styles.chipWrap}>
                    {ACCOUNT_TYPES.map((type) => (
                      <Chip
                        key={type}
                        label={ACCOUNT_TYPE_LABELS[type]}
                        selected={accountType === type}
                        onPress={() => setAccountType(type)}
                        colors={colors}
                      />
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, styles.fieldSpacer, { color: colors.muted }]}>
                    SALDO INICIAL ({accountCurrency})
                  </Text>
                  <TextInput
                    value={balanceInput}
                    onChangeText={(value) => {
                      setBalanceInput(value);
                      setBalanceTouched(true);
                    }}
                    onBlur={() => setBalanceTouched(true)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={colors.muted}
                    accessibilityLabel={`Saldo inicial en ${accountCurrency}`}
                    style={[
                      styles.input,
                      styles.amountInput,
                      {
                        color: colors.ink,
                        borderColor: balanceError ? colors.expense : colors.borderStrong,
                        backgroundColor: colors.bg,
                      },
                    ]}
                  />
                  {balanceError ? (
                    <Text
                      style={[styles.fieldError, { color: colors.expense }]}
                      accessibilityLiveRegion="polite"
                    >
                      {balanceError}
                    </Text>
                  ) : null}

                </View>
              </PaperCard>
            </ScrollView>

            <View
              style={[
                styles.footer,
                styles.footerRow,
                { borderTopColor: colors.borderStrong, backgroundColor: colors.surface },
              ]}
            >
              <InkButton
                label="Atrás"
                variant="outline"
                onPress={() => setStep(1)}
                colors={colors}
                disabled={saving}
              />
              <InkButton
                label={saving ? 'Guardando...' : 'Comenzar'}
                onPress={handleFinish}
                colors={colors}
                disabled={saving || !canFinish}
                style={styles.flex}
              />
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 12,
  },
  mastheadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mastheadText: {
    flex: 1,
  },
  kicker: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  brand: {
    fontFamily: TYPO.serif,
    fontSize: 32,
    lineHeight: 35,
    fontWeight: '700',
  },
  mastheadRule: {
    marginTop: 14,
    marginBottom: 12,
  },
  stepsBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  stepBox: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  stepNum: {
    ...monoNum,
    fontSize: 12,
    fontWeight: '700',
  },
  stepLabel: {
    fontFamily: TYPO.sans,
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: TYPO.serif,
    fontSize: 13.5,
    lineHeight: 19,
  },
  searchWrap: {
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: TYPO.sans,
    fontSize: 14,
    padding: 0,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 24,
  },
  symbolTile: {
    ...monoNum,
    fontSize: 12,
    fontWeight: '700',
  },
  checkBadge: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeMono: {
    ...monoNum,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyWrap: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
  },
  formContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 14,
  },
  previewInner: {
    padding: 16,
  },
  previewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  previewKicker: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  previewName: {
    fontFamily: TYPO.serif,
    fontSize: 22,
    fontWeight: '700',
  },
  previewRule: {
    marginVertical: 10,
  },
  previewBalanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewBalLabel: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '600',
  },
  previewAmount: {
    fontSize: 20,
  },
  formCard: {},
  formInner: {
    padding: 16,
  },
  fieldLabel: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '700',
    marginBottom: 7,
  },
  fieldSpacer: {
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
  amountInput: {
    ...monoNum,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'right',
  },
  fieldError: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footer: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderTopWidth: 1.5,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
