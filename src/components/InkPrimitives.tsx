import React from 'react';
import {
  AccessibilityState,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { monoNum, PaperPalette, RADIUS, TYPO } from '../theme/paper';
import { formatMoney } from '../utils/format';

export type AccentTone = 'ink' | 'income' | 'expense' | 'accent' | 'brass' | 'muted';

function getToneColors(colors: PaperPalette, tone: AccentTone) {
  switch (tone) {
    case 'income':
      return { fg: colors.income, bg: colors.incomeBg };
    case 'expense':
      return { fg: colors.expense, bg: colors.expenseBg };
    case 'accent':
      return { fg: colors.accent, bg: colors.accentBg };
    case 'brass':
      return { fg: colors.brass, bg: colors.brassBg };
    case 'muted':
      return { fg: colors.muted, bg: colors.surfaceAlt };
    default:
      return { fg: colors.ink, bg: colors.surfaceAlt };
  }
}

/**
 * Classic stationery / letterpress sheet with crisp ink border and hard bottom lip
 * (zero blurry shadows). Supports an optional colored top bookmark strip.
 */
export function PaperCard({
  colors,
  style,
  children,
  accentTone,
  elevated = true,
}: {
  colors: PaperPalette;
  style?: ViewStyle;
  children: React.ReactNode;
  accentTone?: 'ink' | 'income' | 'expense' | 'accent' | 'brass';
  elevated?: boolean;
}) {
  const stripColor = accentTone ? getToneColors(colors, accentTone).fg : undefined;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderStrong,
          borderBottomWidth: elevated ? 3 : 1,
          borderRightWidth: elevated ? 2 : 1,
        },
        style,
      ]}
    >
      {stripColor ? (
        <View style={[styles.accentStrip, { backgroundColor: stripColor }]} />
      ) : null}
      {children}
    </View>
  );
}

/**
 * Vintage monogram square stamp for the Folio masthead and onboarding seal.
 */
export function FolioSeal({
  colors,
  size = 44,
  letter = 'F',
}: {
  colors: PaperPalette;
  size?: number;
  letter?: string;
}) {
  return (
    <View
      style={[
        styles.sealOuter,
        {
          width: size,
          height: size,
          borderColor: colors.borderStrong,
          backgroundColor: colors.surface,
          borderBottomWidth: 3,
          borderRightWidth: 2,
        },
      ]}
    >
      <View
        style={[
          styles.sealInner,
          { borderColor: colors.rule },
        ]}
      >
        <Text
          style={[
            styles.sealLetter,
            { color: colors.ink, fontSize: Math.round(size * 0.52) },
          ]}
        >
          {letter}
        </Text>
      </View>
    </View>
  );
}

/**
 * Archival rubber-stamp badge (e.g. MANUAL, AUTO, LOCAL, LATAM, BANCO).
 */
export function StampBadge({
  label,
  colors,
  tone = 'muted',
  style,
}: {
  label: string;
  colors: PaperPalette;
  tone?: AccentTone;
  style?: ViewStyle;
}) {
  const { fg, bg } = getToneColors(colors, tone);
  return (
    <View
      style={[
        styles.stamp,
        {
          backgroundColor: bg,
          borderColor: fg,
        },
        style,
      ]}
    >
      <Text style={[styles.stampText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  colors,
  right,
  accentTone = 'brass',
  bordered = true,
}: {
  title: string;
  subtitle?: string;
  colors: PaperPalette;
  right?: React.ReactNode;
  accentTone?: AccentTone;
  bordered?: boolean;
}) {
  const marker = getToneColors(colors, accentTone).fg;
  return (
    <View
      style={[
        styles.sectionHeader,
        { backgroundColor: colors.surfaceAlt },
        bordered && {
          borderBottomWidth: 1,
          borderBottomColor: colors.rule,
        },
      ]}
    >
      <View style={styles.sectionTitleWrap}>
        <View style={[styles.sectionMarker, { backgroundColor: marker }]} />
        <View>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>{subtitle}</Text>
          ) : null}
        </View>
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

/**
 * Ruled accounting ledger row with optional leading monogram/icon box and alternating tint.
 */
export function LedgerRow({
  title,
  subtitle,
  colors,
  leading,
  metaBadge,
  right,
  last = false,
  striped = false,
  onPress,
  accessibilityLabel,
  accessibilityState,
}: {
  title: string;
  subtitle?: string;
  colors: PaperPalette;
  leading?: React.ReactNode;
  metaBadge?: React.ReactNode;
  right?: React.ReactNode;
  last?: boolean;
  striped?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
}) {
  const content = (
    <View
      style={[
        styles.ledgerRow,
        striped && { backgroundColor: colors.surfaceAlt },
        !last && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.rule,
        },
      ]}
    >
      {leading ? <View style={styles.ledgerLeading}>{leading}</View> : null}
      <View style={styles.ledgerLeft}>
        <View style={styles.ledgerTitleRow}>
          <Text style={[styles.ledgerTitle, { color: colors.ink }]} numberOfLines={2}>
            {title}
          </Text>
          {metaBadge}
        </View>
        {subtitle ? (
          <Text style={[styles.ledgerSubtitle, { color: colors.muted }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.ledgerRight}>{right}</View> : null}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
      >
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

/**
 * Small framed ink tile for icons or currency symbols inside ledger rows.
 */
export function InkTile({
  colors,
  tone = 'ink',
  size = 36,
  children,
}: {
  colors: PaperPalette;
  tone?: AccentTone;
  size?: number;
  children: React.ReactNode;
}) {
  const { fg, bg } = getToneColors(colors, tone);
  return (
    <View
      style={[
        styles.inkTile,
        {
          width: size,
          height: size,
          backgroundColor: bg,
          borderColor: fg,
        },
      ]}
    >
      {children}
    </View>
  );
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
  tone?: AccentTone;
  hidden?: boolean;
  showSign?: boolean;
  compact?: boolean;
  style?: TextStyle;
}) {
  const color = getToneColors(colors, tone).fg;

  return (
    <Text
      style={[styles.amount, { color }, style]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
    >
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
  variant?: 'primary' | 'outline' | 'accent' | 'ghost';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? colors.inverseBg
      : variant === 'accent'
        ? colors.accent
        : variant === 'outline'
          ? colors.surface
          : 'transparent';
  const borderColor =
    variant === 'outline'
      ? colors.borderStrong
      : variant === 'primary'
        ? colors.borderStrong
        : variant === 'accent'
          ? colors.accent
          : 'transparent';
  const textColor =
    variant === 'primary'
      ? colors.inverseInk
      : variant === 'accent'
        ? '#FCFBF7'
        : colors.ink;

  const showLip = variant !== 'ghost';

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'ghost' ? 0 : 1,
          borderBottomWidth: showLip ? 3 : 0,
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
      activeOpacity={0.72}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.inverseBg : colors.surface,
          borderColor: selected ? colors.borderStrong : colors.rule,
          borderBottomWidth: selected ? 2.5 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          {
            color: selected ? colors.inverseInk : colors.inkSoft,
            fontWeight: selected ? '700' : '500',
          },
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

/**
 * Classic double horizontal line used under grand totals and mastheads in accounting books.
 */
export function DoubleRule({
  colors,
  tone = 'borderStrong',
  style,
}: {
  colors: PaperPalette;
  tone?: 'borderStrong' | 'rule' | 'brass' | 'ink';
  style?: ViewStyle;
}) {
  const lineColor =
    tone === 'rule'
      ? colors.rule
      : tone === 'brass'
        ? colors.brass
        : tone === 'ink'
          ? colors.ink
          : colors.borderStrong;

  return (
    <View style={[styles.doubleRuleWrap, style]}>
      <View style={[styles.doubleRuleTop, { backgroundColor: lineColor }]} />
      <View style={[styles.doubleRuleBottom, { backgroundColor: lineColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  accentStrip: {
    height: 3,
    width: '100%',
  },
  sealOuter: {
    borderWidth: 1.5,
    borderRadius: RADIUS.sm,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealInner: {
    flex: 1,
    width: '100%',
    borderWidth: 1,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealLetter: {
    fontFamily: TYPO.serif,
    fontWeight: '700',
  },
  stamp: {
    flexShrink: 0,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderRadius: 2,
  },
  stampText: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.6,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  sectionMarker: {
    width: 3,
    height: 14,
    borderRadius: 1,
  },
  sectionTitle: {
    fontFamily: TYPO.sans,
    fontSize: 11,
    letterSpacing: 1.4,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sectionSubtitle: {
    fontFamily: TYPO.serif,
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 1,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  ledgerLeading: {
    marginRight: 11,
  },
  ledgerLeft: {
    flex: 1,
    paddingRight: 10,
  },
  ledgerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  ledgerTitle: {
    fontFamily: TYPO.sans,
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  ledgerSubtitle: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    marginTop: 2,
  },
  ledgerRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
    maxWidth: '48%',
  },
  inkTile: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    ...monoNum,
    fontSize: 14,
    fontWeight: '700',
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
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  chipText: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    letterSpacing: 0.3,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
  },
  doubleRuleWrap: {
    width: '100%',
    gap: 2.5,
  },
  doubleRuleTop: {
    height: 1.5,
  },
  doubleRuleBottom: {
    height: 1,
  },
});
