import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from '../constants/categories';
import { CURRENCIES, getCurrencyMeta } from '../constants/currencies';
import { useApp } from '../context/AppContext';
import { Chip, InkButton, LedgerRow, PaperCard, SectionHeader } from '../components/InkPrimitives';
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

  const handleNext = () => {
    setAccountCurrency(baseCurrency);
    setStep(2);
  };

  const handleFinish = async () => {
    const cleanName = accountName.trim();
    if (!cleanName) {
      Alert.alert('Nombre requerido', 'Ingresa un nombre para tu primera cuenta.');
      return;
    }
    const parsedBalance = balanceInput.trim() === '' ? 0 : parseDecimalInput(balanceInput);
    if (!Number.isFinite(parsedBalance)) {
      Alert.alert('Monto inválido', 'Verifica el saldo inicial ingresado.');
      return;
    }

    setSaving(true);
    try {
      await completeOnboarding({
        baseCurrency,
        accountName: cleanName,
        accountType,
        accountCurrency,
        initialBalance: parsedBalance,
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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { borderBottomColor: colors.rule }]}>
          <Text style={[styles.kicker, { color: colors.muted }]}>
            PASO {step} DE 2 · CONFIGURACIÓN INICIAL
          </Text>
          <Text style={[styles.brand, { color: colors.ink }]}>Folio</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            {step === 1
              ? 'Elige tu moneda principal. Podrás manejar otras monedas y ajustar tasas cuando quieras.'
              : 'Crea tu primera cuenta para empezar a registrar movimientos en tu libro contable.'}
          </Text>
        </View>

        {step === 1 ? (
          <>
            <View style={styles.searchWrap}>
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: colors.surface, borderColor: colors.rule },
                ]}
              >
                <Search size={16} color={colors.muted} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Buscar moneda (ej. BOB, USD, EUR, MXN...)"
                  placeholderTextColor={colors.muted}
                  style={[styles.searchInput, { color: colors.ink }]}
                  autoCapitalize="characters"
                />
              </View>
            </View>

            <ScrollView contentContainerStyle={styles.listContent}>
              <PaperCard colors={colors}>
                <SectionHeader title="Monedas disponibles" colors={colors} />
                {filteredCurrencies.map((cur, index) => {
                  const selected = cur.code === baseCurrency;
                  return (
                    <LedgerRow
                      key={cur.code}
                      title={`${cur.code} — ${cur.name}`}
                      subtitle={`${cur.region} · Símbolo: ${cur.symbol}`}
                      colors={colors}
                      last={index === filteredCurrencies.length - 1}
                      onPress={() => setBaseCurrency(cur.code)}
                      right={
                        selected ? (
                          <View
                            style={[
                              styles.checkBadge,
                              { backgroundColor: colors.inverseBg },
                            ]}
                          >
                            <Check size={14} color={colors.inverseInk} />
                          </View>
                        ) : (
                          <Text style={[styles.codeMono, { color: colors.muted }]}>
                            {cur.symbol}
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
                { borderTopColor: colors.rule, backgroundColor: colors.bg },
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
              <PaperCard colors={colors} style={styles.formCard}>
                <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                  NOMBRE DE LA CUENTA
                </Text>
                <TextInput
                  value={accountName}
                  onChangeText={setAccountName}
                  placeholder="Ej. Efectivo, Banco Unión, Billetera..."
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    {
                      color: colors.ink,
                      borderColor: colors.rule,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />

                <Text style={[styles.fieldLabel, styles.fieldSpacer, { color: colors.muted }]}>
                  TIPO DE CUENTA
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
                  onChangeText={setBalanceInput}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    styles.amountInput,
                    {
                      color: colors.ink,
                      borderColor: colors.rule,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
                <Text style={[styles.hint, { color: colors.muted }]}>
                  Todos tus datos se guardan 100% en tu dispositivo, sin cuentas ni servidores externos.
                </Text>
              </PaperCard>
            </ScrollView>

            <View
              style={[
                styles.footer,
                styles.footerRow,
                { borderTopColor: colors.rule, backgroundColor: colors.bg },
              ]}
            >
              <TouchableOpacity
                style={[styles.backBtn, { borderColor: colors.rule, backgroundColor: colors.surface }]}
                onPress={() => setStep(1)}
                disabled={saving}
              >
                <Text style={[styles.backBtnText, { color: colors.ink }]}>Atrás</Text>
              </TouchableOpacity>
              <InkButton
                label={saving ? 'Guardando...' : 'Abrir mi libro'}
                onPress={handleFinish}
                colors={colors}
                disabled={saving}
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
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 16,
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
    fontSize: 32,
    fontWeight: '600',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: TYPO.sans,
    fontSize: 14,
    lineHeight: 20,
  },
  searchWrap: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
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
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 24,
  },
  checkBadge: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeMono: {
    ...monoNum,
    fontSize: 13,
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
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },
  formCard: {
    padding: 18,
  },
  fieldLabel: {
    fontFamily: TYPO.sans,
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: '600',
    marginBottom: 8,
  },
  fieldSpacer: {
    marginTop: 18,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: TYPO.sans,
    fontSize: 15,
  },
  amountInput: {
    ...monoNum,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'right',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hint: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  backBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    fontFamily: TYPO.sans,
    fontSize: 14,
    fontWeight: '500',
  },
});
