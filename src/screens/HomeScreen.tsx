import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Edit3,
  Eye,
  EyeOff,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react-native';
import { ACCOUNT_TYPE_LABELS } from '../constants/categories';
import { getCurrencyMeta } from '../constants/currencies';
import { useApp } from '../context/AppContext';
import { convertAmount } from '../services/exchangeRates';
import { monoNum, PaperPalette, RADIUS, TYPO } from '../theme/paper';
import { Account, AccountType, Transaction } from '../types/finance';
import { currentMonthKey, formatRate, formatRelativeSync } from '../utils/format';
import { AccountGlyph } from '../components/CategoryIcon';
import {
  AmountText,
  DoubleRule,
  FolioSeal,
  InkButton,
  InkTile,
  LedgerRow,
  PaperCard,
  SectionHeader,
  StampBadge,
} from '../components/InkPrimitives';
import { TransactionRowItem } from '../components/TransactionRowItem';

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

export function HomeScreen({
  onOpenQuickAdd,
  onEditTransaction,
  onOpenLedger,
  onOpenNewAccount,
  onEditAccount,
  onOpenRatesBoard,
  onEditRate,
  onOpenSettings,
}: {
  onOpenQuickAdd: (accountId?: string) => void;
  onEditTransaction: (tx: Transaction) => void;
  onOpenLedger: () => void;
  onOpenNewAccount: () => void;
  onEditAccount: (acc: Account) => void;
  onOpenRatesBoard: () => void;
  onEditRate: (code: string, value: number) => void;
  onOpenSettings: () => void;
}) {
  const {
    settings,
    colors,
    isDark,
    accounts,
    categories,
    rates,
    transactions,
    syncingRates,
    lastSyncMessage,
    setThemeMode,
    toggleDiscreet,
    syncRates,
  } = useApp();

  const baseMeta = getCurrencyMeta(settings.baseCurrency);

  const accountsMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );
  const categoriesMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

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

  const monthStats = useMemo(() => {
    const monthKey = currentMonthKey();
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (!tx.date.startsWith(monthKey)) continue;
      if (tx.type === 'income') {
        income += convertAmount(
          tx.amount,
          tx.currency,
          settings.baseCurrency,
          rates,
          settings.baseCurrency
        );
      } else if (tx.type === 'expense') {
        expense += convertAmount(
          tx.amount,
          tx.currency,
          settings.baseCurrency,
          rates,
          settings.baseCurrency
        );
      }
    }
    return { income, expense, net: income - expense };
  }, [transactions, rates, settings.baseCurrency]);

  const recentTx = useMemo(() => transactions.slice(0, 5), [transactions]);

  const featuredRates = useMemo(() => {
    const preferred = ['BOB', 'USD', 'EUR', 'ARS', 'BRL', 'CLP', 'COP', 'MXN', 'PEN'];
    const map = new Map(rates.map((r) => [r.code, r]));
    return preferred
      .filter((code) => code !== settings.baseCurrency)
      .map((code) => map.get(code))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
  }, [rates, settings.baseCurrency]);

  return (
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
              accessibilityRole="button"
              accessibilityLabel="Modo discreto"
              accessibilityState={{ selected: settings.discreetMode }}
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
              accessibilityRole="button"
              accessibilityLabel="Cambiar tema claro u oscuro"
            >
              {isDark ? <Sun size={17} color={colors.brass} /> : <Moon size={17} color={colors.ink} />}
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { borderColor: colors.borderStrong, backgroundColor: colors.surface },
              ]}
              onPress={onOpenSettings}
              accessibilityRole="button"
              accessibilityLabel="Ajustes generales"
            >
              <Settings size={17} color={colors.ink} />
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
          </View>

          <AmountText
            amount={totalBase}
            currency={settings.baseCurrency}
            colors={colors}
            tone={totalBase < 0 ? 'expense' : 'ink'}
            hidden={settings.discreetMode}
            style={styles.heroAmount}
          />

          <DoubleRule colors={colors} tone="brass" style={styles.heroDoubleRule} />

          {/* Monthly Cash Flow Strip */}
          <View
            style={[
              styles.kpiStrip,
              { borderColor: colors.rule, backgroundColor: colors.surfaceAlt },
            ]}
          >
            <View
              style={[
                styles.kpiCell,
                { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.rule },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: colors.muted }]}>INGRESOS MES</Text>
              <AmountText
                amount={monthStats.income}
                currency={settings.baseCurrency}
                colors={colors}
                tone="income"
                compact
                hidden={settings.discreetMode}
                style={styles.kpiAmount}
              />
            </View>
            <View
              style={[
                styles.kpiCell,
                { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.rule },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: colors.muted }]}>GASTOS MES</Text>
              <AmountText
                amount={monthStats.expense}
                currency={settings.baseCurrency}
                colors={colors}
                tone="expense"
                compact
                hidden={settings.discreetMode}
                style={styles.kpiAmount}
              />
            </View>
            <View style={styles.kpiCell}>
              <Text style={[styles.kpiLabel, { color: colors.muted }]}>NETO MES</Text>
              <AmountText
                amount={monthStats.net}
                currency={settings.baseCurrency}
                colors={colors}
                tone={monthStats.net >= 0 ? 'income' : 'expense'}
                compact
                showSign
                hidden={settings.discreetMode}
                style={styles.kpiAmount}
              />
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
          subtitle="Toca una cuenta para editar o archivar"
          colors={colors}
          accentTone="income"
          right={
            <TouchableOpacity
              style={[
                styles.headerPillBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
              onPress={onOpenNewAccount}
              accessibilityRole="button"
              accessibilityLabel="Nueva cuenta"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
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
              onPress={() => onEditAccount(acc)}
              leading={
                <InkTile colors={colors} tone={tone} size={38}>
                  <AccountGlyph type={acc.type} color={iconColor} />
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

      {/* Recent Transactions Ledger */}
      <PaperCard colors={colors} accentTone="brass">
        <SectionHeader
          title="Últimos movimientos"
          subtitle={recentTx.length > 0 ? 'Toca para editar o anular' : 'Sin movimientos aún'}
          colors={colors}
          accentTone="brass"
          right={
            <TouchableOpacity
          style={styles.linkAction}
          onPress={onOpenLedger}
          accessibilityRole="button"
          accessibilityLabel="Ver movimientos"
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
        >
              <Text style={[styles.linkActionText, { color: colors.brass }]}>VER MOVIMIENTOS</Text>
              <ArrowRight size={13} color={colors.brass} />
            </TouchableOpacity>
          }
        />
        {recentTx.length === 0 ? (
          <View style={styles.emptyTxBox}>
            <Text style={[styles.emptyTxText, { color: colors.muted }]}>
              Registra tu primer gasto, ingreso o transferencia con el botón + de abajo.
            </Text>
            <InkButton
              label="Registrar primer movimiento"
              variant="outline"
              onPress={() => onOpenQuickAdd()}
              colors={colors}
            />
          </View>
        ) : (
          recentTx.map((tx, idx) => (
            <TransactionRowItem
              key={tx.id}
              tx={tx}
              accountsMap={accountsMap}
              categoriesMap={categoriesMap}
              colors={colors}
              discreet={settings.discreetMode}
              striped={idx % 2 === 1}
              last={idx === recentTx.length - 1}
              onPress={onEditTransaction}
            />
          ))
        )}
      </PaperCard>

      {/* Compact Exchange Rate Board */}
      <PaperCard colors={colors} accentTone="accent">
        <SectionHeader
          title={`Tipo de cambio · 1 ${settings.baseCurrency}`}
          subtitle="Toca una divisa para editar su tasa"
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
              accessibilityRole="button"
              accessibilityLabel="Actualizar tasas"
              accessibilityState={{ disabled: syncingRates, busy: syncingRates }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <RefreshCw size={12} color="#FCFBF7" />
              <Text style={[styles.headerPillText, { color: '#FCFBF7' }]}>
                {syncingRates ? '...' : 'ACTUALIZAR'}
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
        {featuredRates.slice(0, 4).map((rate, idx) => {
          const meta = getCurrencyMeta(rate.code);
          return (
            <LedgerRow
              key={rate.code}
              title={meta.name}
              subtitle={`1 ${settings.baseCurrency} = ${formatRate(rate.rateFromBase)} ${rate.code} · ${rate.isManual ? 'Tasa fija' : 'Tasa automática'}`}
              colors={colors}
              striped={idx % 2 === 1}
              last={idx === Math.min(featuredRates.length, 4) - 1}
              onPress={() => onEditRate(rate.code, rate.rateFromBase)}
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
                  label={rate.isManual ? 'FIJA' : 'AUTO'}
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
          onPress={onOpenRatesBoard}
          accessibilityRole="button"
        >
          <Text style={[styles.cardFooterText, { color: colors.accent }]}>
            VER TABLA COMPLETA DE DIVISAS ({rates.length})
          </Text>
        </TouchableOpacity>
      </PaperCard>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 28,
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
    fontSize: 11,
    letterSpacing: 1.2,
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
    gap: 7,
  },
  iconBtn: {
    width: 48,
    height: 48,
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
    fontSize: 11,
    letterSpacing: 1.1,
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
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  kpiLabel: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.4,
    fontWeight: '700',
    marginBottom: 3,
  },
  kpiAmount: {
    fontSize: 12.5,
    textAlign: 'center',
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
    justifyContent: 'center',
    gap: 4,
    minHeight: 40,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  headerPillText: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.5,
    fontWeight: '700',
  },
  linkAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkActionText: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.6,
    fontWeight: '700',
  },
  accountAmount: {
    fontSize: 14.5,
  },
  convertedSub: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyTxBox: {
    padding: 18,
    gap: 12,
  },
  emptyTxText: {
    fontFamily: TYPO.serif,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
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
    fontSize: 11,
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
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 11,
    alignItems: 'center',
  },
  cardFooterText: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    fontWeight: '700',
  },
});
