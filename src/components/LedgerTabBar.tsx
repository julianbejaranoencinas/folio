import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BarChart3,
  BookOpenText,
  Home,
  LucideIcon,
  Plus,
  Target,
} from 'lucide-react-native';
import { PaperPalette, RADIUS, TYPO } from '../theme/paper';

export type AppTab = 'home' | 'ledger' | 'plan' | 'analytics';

export function LedgerTabBar({
  activeTab,
  onSelectTab,
  onPressQuickAdd,
  colors,
}: {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onPressQuickAdd: () => void;
  colors: PaperPalette;
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(8, insets.bottom);

  const renderTab = (
    id: AppTab,
    label: string,
    Icon: LucideIcon,
    soon = false
  ) => {
    const active = activeTab === id;
    return (
      <TouchableOpacity
        key={id}
        activeOpacity={0.7}
        onPress={() => onSelectTab(id)}
        accessibilityRole="tab"
        accessibilityLabel={soon ? `${label}, próximamente` : label}
        accessibilityState={{ selected: active }}
        style={styles.tabBtn}
      >
        <View
          style={[
            styles.activeBar,
            { backgroundColor: active ? colors.brass : 'transparent' },
          ]}
        />
        <Icon size={19} color={active ? colors.ink : colors.muted} />
        <Text
          style={[
            styles.tabLabel,
            {
              color: active ? colors.ink : colors.muted,
              fontWeight: active ? '700' : '500',
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {label}
        </Text>
        {soon ? (
          <View
            style={[
              styles.soonBadge,
              { backgroundColor: colors.brassBg, borderColor: colors.brass },
            ]}
          >
            <Text style={[styles.soonBadgeText, { color: colors.brass }]}>Pronto</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderStrong,
          paddingBottom: bottomPad,
        },
      ]}
    >
      {renderTab('home', 'Inicio', Home)}
      {renderTab('ledger', 'Movimientos', BookOpenText)}

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPressQuickAdd}
        accessibilityRole="button"
        style={[
          styles.addStamp,
          {
            backgroundColor: colors.inverseBg,
            borderColor: colors.borderStrong,
          },
        ]}
        accessibilityLabel="Nuevo movimiento"
      >
        <Plus size={22} color={colors.inverseInk} strokeWidth={2.5} />
      </TouchableOpacity>

      {renderTab('plan', 'Plan', Target, true)}
      {renderTab('analytics', 'Análisis', BarChart3, true)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1.5,
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  activeBar: {
    width: 20,
    height: 2.5,
    borderRadius: 1,
    marginBottom: 1,
  },
  tabLabel: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  soonBadge: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginTop: 1,
  },
  soonBadgeText: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  addStamp: {
    width: 48,
    height: 48,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
  },
});
