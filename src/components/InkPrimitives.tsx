import React from 'react';
import {
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { monoNum, PaperPalette, RADIUS, TYPO } from '../theme/paper';
import { formatMoney } from '../utils/format';

export function PaperCard({
  colors,
  style,
  children,
}: {
  colors: PaperPalette;
  style?: ViewStyle;
  children: React.ReactNode;
}) {
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.rule },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  colors,
  right,
  bordered = true,
}: {
  title: string;
  colors: PaperPalette;
  right?: React.ReactNode;
  bordered?: boolean;
}) {
  return (
    <View
      style={[
        styles.sectionHeader,
        bordered && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.rule,
        },
      ]}
    >
      <Text style={[styles.sectionTitle, { color: colors.muted }]}>{title}</Text>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

export function LedgerRow({
  title,
  subtitle,
  colors,
  right,
  last = false,
  onPress,
}: {
  title: string;
  subtitle?: string;
  colors: PaperPalette;
  right?: React.ReactNode;
  last?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <View
      style={[
        styles.ledgerRow,
        !last && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.rule,
        },
      ]}
    >
      <View style={styles.ledgerLeft}>
        <Text style={[styles.ledgerTitle, { color: colors.ink }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.ledgerSubtitle, { color: colors.muted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.ledgerRight}>{right}</View> : null}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.65} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

export function AmountText({
  amount,
  currency,
  colors,
  tone = 'ink',
  hidden = false,
  showSign = false,
  compact = false,
  style,
}: {
  amount: number;
  currency: string;
  colors: PaperPalette;
  tone?: 'ink' | 'income' | 'expense' | 'accent' | 'muted';
  hidden?: boolean;
  showSign?: boolean;
  compact?: boolean;
  style?: TextStyle;
}) {
  const color =
    tone === 'income'
      ? colors.income
      : tone === 'expense'
        ? colors.expense
        : tone === 'accent'
          ? colors.accent
          : tone === 'muted'
            ? colors.muted
            : colors.ink;

  return (
    <Text style={[styles.amount, { color }, style]}>
      {formatMoney(amount, currency, { hidden, showSign, compact })}
    </Text>
  );
}

export function InkButton({
  label,
  onPress,
  colors,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  colors: PaperPalette;
  variant?: 'primary' | 'outline' | 'ghost';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? colors.inverseBg
      : variant === 'outline'
        ? colors.surface
        : 'transparent';
  const borderColor = variant === 'outline' ? colors.rule : 'transparent';
  const textColor = variant === 'primary' ? colors.inverseInk : colors.ink;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  colors,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  colors: PaperPalette;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.inverseBg : colors.surface,
          borderColor: selected ? colors.inverseBg : colors.rule,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: selected ? colors.inverseInk : colors.inkSoft },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function HairlineRule({
  colors,
  style,
}: {
  colors: PaperPalette;
  style?: ViewStyle;
}) {
  return <View style={[styles.rule, { backgroundColor: colors.rule }, style]} />;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  sectionTitle: {
    fontFamily: TYPO.sans,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  ledgerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  ledgerTitle: {
    fontFamily: TYPO.sans,
    fontSize: 15,
    fontWeight: '500',
  },
  ledgerSubtitle: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    marginTop: 2,
  },
  ledgerRight: {
    alignItems: 'flex-end',
  },
  amount: {
    ...monoNum,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: TYPO.sans,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  chipText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    fontWeight: '500',
  },
  rule: {
    height: StyleSheet.hairlineWidth,
  },
});
