import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PaperPalette } from '../theme/paper';
import { Account, Category, Transaction } from '../types/finance';
import { formatShortDate } from '../utils/format';
import { CategoryGlyph } from './CategoryIcon';
import { AmountText, InkTile, LedgerRow, StampBadge } from './InkPrimitives';

export function TransactionRowItem({
  tx,
  accountsMap,
  categoriesMap,
  colors,
  discreet,
  striped = false,
  last = false,
  showDate = true,
  onPress,
}: {
  tx: Transaction;
  accountsMap: Map<string, Account>;
  categoriesMap: Map<string, Category>;
  colors: PaperPalette;
  discreet: boolean;
  striped?: boolean;
  last?: boolean;
  showDate?: boolean;
  onPress: (tx: Transaction) => void;
}) {
  const src = accountsMap.get(tx.accountId);
  const dst = tx.toAccountId ? accountsMap.get(tx.toAccountId) : undefined;
  const cat = tx.categoryId ? categoriesMap.get(tx.categoryId) : undefined;

  const tone =
    tx.type === 'income' ? 'income' : tx.type === 'transfer' ? 'accent' : 'expense';
  const glyphColor =
    tone === 'income'
      ? colors.income
      : tone === 'accent'
        ? colors.accent
        : colors.expense;

  const title =
    tx.type === 'transfer'
      ? tx.note || `${src?.name ?? 'Origen'} → ${dst?.name ?? 'Destino'}`
      : tx.note || cat?.name || (tx.type === 'income' ? 'Ingreso' : 'Gasto');

  const subtitleParts: string[] = [];
  if (showDate) subtitleParts.push(formatShortDate(tx.date));
  if (tx.type === 'transfer') {
    subtitleParts.push(`${src?.name ?? 'Origen'} → ${dst?.name ?? 'Destino'}`);
  } else {
    if (cat && tx.note) subtitleParts.push(cat.name);
    if (src) subtitleParts.push(src.name);
  }
  if (tx.tags) subtitleParts.push(tx.tags);

  const signedAmount =
    tx.type === 'expense' ? -tx.amount : tx.type === 'income' ? tx.amount : tx.amount;

  return (
    <LedgerRow
      title={title}
      subtitle={subtitleParts.join(' · ')}
      colors={colors}
      striped={striped}
      last={last}
      onPress={() => onPress(tx)}
      leading={
        <InkTile colors={colors} tone={tone} size={36}>
          <CategoryGlyph
            name={tx.type === 'transfer' ? 'Transfer' : cat?.icon ?? 'FileText'}
            color={glyphColor}
            size={16}
          />
        </InkTile>
      }
      metaBadge={
        tx.type === 'transfer' ? (
          <StampBadge label="TRANSFERENCIA" colors={colors} tone="accent" />
        ) : undefined
      }
      right={
        <View style={styles.rightCol}>
          <AmountText
            amount={signedAmount}
            currency={tx.currency}
            colors={colors}
            tone={tone}
            showSign={tx.type !== 'transfer'}
            hidden={discreet}
            style={styles.txAmount}
          />
          {tx.type === 'transfer' &&
          dst &&
          dst.currency !== tx.currency &&
          tx.toAmount ? (
            <AmountText
              amount={tx.toAmount}
              currency={dst.currency}
              colors={colors}
              tone="muted"
              hidden={discreet}
              style={styles.subAmount}
            />
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  rightCol: {
    alignItems: 'flex-end',
  },
  txAmount: {
    fontSize: 14.5,
  },
  subAmount: {
    fontSize: 11,
    marginTop: 2,
  },
});
