import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Eye, EyeOff, Plus, Search, X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { convertAmount } from '../services/exchangeRates';
import { monoNum, RADIUS, TYPO } from '../theme/paper';
import { Transaction, TransactionType } from '../types/finance';
import { formatDateHeader } from '../utils/format';
import {
  AmountText,
  Chip,
  DoubleRule,
  InkButton,
  PaperCard,
  StampBadge,
} from '../components/InkPrimitives';
import { TransactionRowItem } from '../components/TransactionRowItem';

export function TransactionsScreen({
  onOpenQuickAdd,
  onEditTransaction,
}: {
  onOpenQuickAdd: () => void;
  onEditTransaction: (tx: Transaction) => void;
}) {
  const {
    settings,
    colors,
    accounts,
    categories,
    rates,
    transactions,
    toggleDiscreet,
  } = useApp();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [accountFilter, setAccountFilter] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const accountsMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );
  const categoriesMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (
        accountFilter &&
        tx.accountId !== accountFilter &&
        tx.toAccountId !== accountFilter
      ) {
        return false;
      }
      if (categoryFilter && tx.categoryId !== categoryFilter) return false;
      if (q) {
        const catName = tx.categoryId
          ? (categoriesMap.get(tx.categoryId)?.name.toLowerCase() ?? '')
          : '';
        const accName = accountsMap.get(tx.accountId)?.name.toLowerCase() ?? '';
        const haystack = `${tx.note.toLowerCase()} ${tx.tags.toLowerCase()} ${catName} ${accName}`;
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    transactions,
    typeFilter,
    accountFilter,
    categoryFilter,
    search,
    categoriesMap,
    accountsMap,
  ]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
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
  }, [filtered, rates, settings.baseCurrency]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.date);
      if (list) list.push(tx);
      else map.set(tx.date, [tx]);
    }
    return Array.from(map.entries()).map(([date, items]) => {
      let dayNet = 0;
      for (const tx of items) {
        if (tx.type === 'income') {
          dayNet += convertAmount(
            tx.amount,
            tx.currency,
            settings.baseCurrency,
            rates,
            settings.baseCurrency
          );
        } else if (tx.type === 'expense') {
          dayNet -= convertAmount(
            tx.amount,
            tx.currency,
            settings.baseCurrency,
            rates,
            settings.baseCurrency
          );
        }
      }
      return { date, items, dayNet };
    });
  }, [filtered, rates, settings.baseCurrency]);

  const hasFilters =
    search.trim() !== '' ||
    typeFilter !== 'all' ||
    accountFilter !== null ||
    categoryFilter !== null;

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setAccountFilter(null);
    setCategoryFilter(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Page Masthead */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.kicker, { color: colors.brass }]}>
              {filtered.length} {filtered.length === 1 ? 'MOVIMIENTO' : 'MOVIMIENTOS'}
            </Text>
            <Text style={[styles.title, { color: colors.ink }]}>Movimientos</Text>
          </View>
          <View style={styles.headerRight}>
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
                <EyeOff size={16} color={colors.inverseInk} />
              ) : (
                <Eye size={16} color={colors.ink} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.addBtn,
                { borderColor: colors.borderStrong, backgroundColor: colors.inverseBg },
              ]}
              onPress={onOpenQuickAdd}
              accessibilityRole="button"
              accessibilityLabel="Nuevo movimiento"
            >
              <Plus size={14} color={colors.inverseInk} />
              <Text style={[styles.addBtnText, { color: colors.inverseInk }]}>NUEVO</Text>
            </TouchableOpacity>
          </View>
        </View>
        <DoubleRule colors={colors} style={styles.headRule} />
      </View>

      {/* Compact Filtered Summary */}
      <PaperCard colors={colors} accentTone="brass">
        <View style={styles.summaryRow}>
          <View style={[styles.sumCell, { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.rule }]}>
            <Text style={[styles.sumLabel, { color: colors.muted }]}>INGRESOS</Text>
            <AmountText
              amount={summary.income}
              currency={settings.baseCurrency}
              colors={colors}
              tone="income"
              compact
              hidden={settings.discreetMode}
              style={styles.sumVal}
            />
          </View>
          <View style={[styles.sumCell, { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.rule }]}>
            <Text style={[styles.sumLabel, { color: colors.muted }]}>GASTOS</Text>
            <AmountText
              amount={summary.expense}
              currency={settings.baseCurrency}
              colors={colors}
              tone="expense"
              compact
              hidden={settings.discreetMode}
              style={styles.sumVal}
            />
          </View>
          <View style={styles.sumCell}>
            <Text style={[styles.sumLabel, { color: colors.muted }]}>BALANCE</Text>
            <AmountText
              amount={summary.net}
              currency={settings.baseCurrency}
              colors={colors}
              tone={summary.net >= 0 ? 'income' : 'expense'}
              compact
              showSign
              hidden={settings.discreetMode}
              style={styles.sumVal}
            />
          </View>
        </View>
      </PaperCard>

      {/* Search & Filters */}
      <View style={styles.filterBlock}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <Search size={16} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar nota, #etiqueta, categoría o cuenta..."
            placeholderTextColor={colors.muted}
            accessibilityLabel="Buscar movimientos"
            style={[styles.searchInput, { color: colors.ink }]}
          />
          {search ? (
            <TouchableOpacity
              onPress={() => setSearch('')}
              accessibilityRole="button"
              accessibilityLabel="Borrar búsqueda"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.searchClear}
            >
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
          <Chip
            label="Todos"
            selected={typeFilter === 'all'}
            onPress={() => setTypeFilter('all')}
            colors={colors}
          />
          <Chip
            label="Gastos"
            selected={typeFilter === 'expense'}
            onPress={() => setTypeFilter('expense')}
            colors={colors}
          />
          <Chip
            label="Ingresos"
            selected={typeFilter === 'income'}
            onPress={() => setTypeFilter('income')}
            colors={colors}
          />
          <Chip
            label="Transferencias"
            selected={typeFilter === 'transfer'}
            onPress={() => setTypeFilter('transfer')}
            colors={colors}
          />
        </ScrollView>

        {accounts.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
            <Chip
              label="Todas las cuentas"
              selected={accountFilter === null}
              onPress={() => setAccountFilter(null)}
              colors={colors}
            />
            {accounts.map((acc) => (
              <Chip
                key={acc.id}
                label={acc.name}
                selected={accountFilter === acc.id}
                onPress={() =>
                  setAccountFilter((cur) => (cur === acc.id ? null : acc.id))
                }
                colors={colors}
              />
            ))}
          </ScrollView>
        ) : null}

        {typeFilter !== 'transfer' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipStrip}>
            <Chip
              label="Todas las categorías"
              selected={categoryFilter === null}
              onPress={() => setCategoryFilter(null)}
              colors={colors}
            />
            {categories
              .filter((c) => typeFilter === 'all' || c.type === typeFilter)
              .map((cat) => (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  selected={categoryFilter === cat.id}
                  onPress={() =>
                    setCategoryFilter((cur) => (cur === cat.id ? null : cat.id))
                  }
                  colors={colors}
                />
              ))}
          </ScrollView>
        ) : null}

        {hasFilters ? (
          <TouchableOpacity
            style={styles.clearRow}
            onPress={clearFilters}
            accessibilityRole="button"
            accessibilityLabel="Limpiar filtros"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <StampBadge label="LIMPIAR FILTROS" colors={colors} tone="brass" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Date-Grouped Ledger Cards */}
      {groupedByDate.length === 0 ? (
        <PaperCard colors={colors}>
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyTitle, { color: colors.ink }]}>
              {hasFilters ? 'Sin coincidencias' : 'Aún no hay apuntes'}
            </Text>
            <Text style={[styles.emptySub, { color: colors.muted }]}>
              {hasFilters
                ? 'Prueba quitando o ajustando tus filtros de búsqueda.'
                : 'Registra tu primer gasto, ingreso o transferencia para verlo aquí.'}
            </Text>
            <InkButton
              label={hasFilters ? 'Limpiar filtros' : 'Registrar movimiento'}
              variant="outline"
              onPress={hasFilters ? clearFilters : onOpenQuickAdd}
              colors={colors}
            />
          </View>
        </PaperCard>
      ) : (
        groupedByDate.map((group) => (
          <PaperCard key={group.date} colors={colors} elevated>
            <View
              style={[
                styles.dateBanner,
                { backgroundColor: colors.surfaceAlt, borderBottomColor: colors.rule },
              ]}
            >
              <Text style={[styles.dateBannerTitle, { color: colors.ink }]}>
                {formatDateHeader(group.date)}
              </Text>
              <AmountText
                amount={group.dayNet}
                currency={settings.baseCurrency}
                colors={colors}
                tone={group.dayNet > 0 ? 'income' : group.dayNet < 0 ? 'expense' : 'muted'}
                showSign
                hidden={settings.discreetMode}
                style={styles.dateBannerNet}
              />
            </View>
            {group.items.map((tx, idx) => (
              <TransactionRowItem
                key={tx.id}
                tx={tx}
                accountsMap={accountsMap}
                categoriesMap={categoriesMap}
                colors={colors}
                discreet={settings.discreetMode}
                striped={idx % 2 === 1}
                last={idx === group.items.length - 1}
                showDate={false}
                onPress={onEditTransaction}
              />
            ))}
          </PaperCard>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 28,
    gap: 14,
  },
  header: {
    gap: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    fontFamily: TYPO.mono,
    fontSize: 9.5,
    letterSpacing: 1.4,
    fontWeight: '700',
    marginBottom: 1,
  },
  title: {
    fontFamily: TYPO.serif,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderBottomWidth: 2.5,
    borderRadius: RADIUS.sm,
  },
  addBtnText: {
    fontFamily: TYPO.mono,
    fontSize: 10.5,
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  headRule: {
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
  },
  sumCell: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  sumLabel: {
    fontFamily: TYPO.mono,
    fontSize: 8.5,
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: 3,
  },
  sumVal: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  filterBlock: {
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontFamily: TYPO.sans,
    fontSize: 14,
    padding: 0,
  },
  searchClear: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipStrip: {
    gap: 7,
  },
  clearRow: {
    alignSelf: 'flex-start',
  },
  dateBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  dateBannerTitle: {
    fontFamily: TYPO.mono,
    fontSize: 10.5,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
  dateBannerNet: {
    ...monoNum,
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyWrap: {
    padding: 22,
    gap: 10,
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: TYPO.serif,
    fontSize: 18,
    fontWeight: '700',
  },
  emptySub: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
