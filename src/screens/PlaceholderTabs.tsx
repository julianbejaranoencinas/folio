import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BarChart3, Calendar, Check, PiggyBank, Repeat, Target, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CURRENCIES } from '../constants/currencies';
import { useApp } from '../context/AppContext';
import { RADIUS, TYPO } from '../theme/paper';
import { ThemeMode } from '../types/finance';
import {
  Chip,
  DoubleRule,
  InkButton,
  InkTile,
  LedgerRow,
  PaperCard,
  SectionHeader,
} from '../components/InkPrimitives';
import { SheetScrollView } from '../components/SheetScrollView';

export function PlanPlaceholderScreen() {
  const { colors } = useApp();
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.kicker, { color: colors.brass }]}>PRÓXIMAMENTE</Text>
        <Text style={[styles.title, { color: colors.ink }]}>Planificación</Text>
        <DoubleRule colors={colors} style={styles.rule} />
      </View>

      <PaperCard colors={colors} accentTone="brass">
        <SectionHeader
          title="Pronto"
          subtitle="Esta sección aún no está disponible. Esto es una vista previa."
          colors={colors}
          accentTone="brass"
        />
        <LedgerRow
          title="Presupuestos mensuales"
          subtitle="Límites por categoría con avisos al 80% y 100%."
          colors={colors}
          leading={
            <InkTile colors={colors} tone="expense">
              <Target size={17} color={colors.expense} />
            </InkTile>
          }
        />
        <LedgerRow
          title="Metas de ahorro"
          subtitle="Progreso visual con aportes directos desde tus cuentas."
          colors={colors}
          striped
          leading={
            <InkTile colors={colors} tone="income">
              <PiggyBank size={17} color={colors.income} />
            </InkTile>
          }
        />
        <LedgerRow
          title="Recurrentes y suscripciones"
          subtitle="Recordatorios el mismo día o 1 día antes del vencimiento."
          colors={colors}
          last
          leading={
            <InkTile colors={colors} tone="accent">
              <Repeat size={17} color={colors.accent} />
            </InkTile>
          }
        />
      </PaperCard>
    </ScrollView>
  );
}

export function AnalyticsPlaceholderScreen() {
  const { colors } = useApp();
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.kicker, { color: colors.accent }]}>PRÓXIMAMENTE</Text>
        <Text style={[styles.title, { color: colors.ink }]}>Análisis</Text>
        <DoubleRule colors={colors} style={styles.rule} />
      </View>

      <PaperCard colors={colors} accentTone="accent">
        <SectionHeader
          title="Pronto"
          subtitle="Esta sección aún no está disponible. Esto es una vista previa."
          colors={colors}
          accentTone="accent"
        />
        <LedgerRow
          title="Flujo de caja mensual"
          subtitle="Ingresos vs. gastos vs. balance neto mes a mes."
          colors={colors}
          leading={
            <InkTile colors={colors} tone="income">
              <BarChart3 size={17} color={colors.income} />
            </InkTile>
          }
        />
        <LedgerRow
          title="Desglose por categoría"
          subtitle="Donut y barras con % y comparativa frente al mes anterior."
          colors={colors}
          striped
          leading={
            <InkTile colors={colors} tone="brass">
              <Target size={17} color={colors.brass} />
            </InkTile>
          }
        />
        <LedgerRow
          title="Evolución del patrimonio y mapa de calor"
          subtitle="Curva 3M / 6M / 1A / Todo + calendario diario de gastos."
          colors={colors}
          last
          leading={
            <InkTile colors={colors} tone="expense">
              <Calendar size={17} color={colors.expense} />
            </InkTile>
          }
        />
      </PaperCard>
    </ScrollView>
  );
}

export function QuickSettingsModal({
  visible,
  onClose,
  onOpenCategories,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenCategories: () => void;
}) {
  const {
    colors,
    settings,
    setThemeMode,
    toggleDiscreet,
    selectBaseCurrency,
    exportBackup,
    importBackup,
  } = useApp();
  const insets = useSafeAreaInsets();
  const [backupBusy, setBackupBusy] = useState(false);

  const handleExport = async () => {
    try {
      setBackupBusy(true);
      const fileName = await exportBackup();
      Alert.alert(
        'Respaldo creado',
        `Se generó ${fileName}. Guárdalo en un lugar seguro: contiene todos tus datos financieros.`
      );
    } catch (err) {
      Alert.alert(
        'No se pudo exportar',
        err instanceof Error ? err.message : 'Ocurrió un error al crear el respaldo.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const runImport = async () => {
    try {
      setBackupBusy(true);
      const counts = await importBackup();
      if (counts) {
        Alert.alert(
          'Respaldo restaurado',
          `Se importaron ${counts.accounts} cuentas, ${counts.transactions} movimientos, ${counts.categories} categorías y ${counts.templates} plantillas.`
        );
      }
    } catch (err) {
      Alert.alert(
        'No se pudo importar',
        err instanceof Error ? err.message : 'El archivo no es un respaldo válido de Folio.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImport = () => {
    Alert.alert(
      'Restaurar respaldo',
      'Esto reemplazará TODOS los datos actuales (cuentas, movimientos, ajustes y tasas) por los del archivo elegido. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Continuar', style: 'destructive', onPress: () => void runImport() },
      ]
    );
  };

  const themes: Array<{ id: ThemeMode; label: string }> = [
    { id: 'light', label: 'Claro' },
    { id: 'dark', label: 'Oscuro' },
    { id: 'system', label: 'Sistema' },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.bg,
              borderColor: colors.borderStrong,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
          >
            <View>
              <Text style={[styles.kicker, { color: colors.brass }]}>PREFERENCIAS</Text>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>Ajustes rápidos</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { borderColor: colors.borderStrong, backgroundColor: colors.bg },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar ajustes"
            >
              <X size={18} color={colors.ink} />
            </TouchableOpacity>
          </View>

          <SheetScrollView
            visible={visible}
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <PaperCard colors={colors} accentTone="brass">
              <SectionHeader title="Apariencia" colors={colors} accentTone="brass" />
              <View style={styles.themeRow}>
                {themes.map((t) => (
                  <Chip
                    key={t.id}
                    label={t.label}
                    selected={settings.themeMode === t.id}
                    onPress={() => void setThemeMode(t.id)}
                    colors={colors}
                  />
                ))}
              </View>
            </PaperCard>

            <PaperCard colors={colors} accentTone="ink">
              <SectionHeader
                title="Privacidad"
                subtitle="Cómo se muestran tus saldos"
                colors={colors}
                accentTone="ink"
              />
              <View style={styles.privacyRow}>
                <View style={styles.privacyTextWrap}>
                  <Text style={[styles.privacyTitle, { color: colors.ink }]}>
                    Modo discreto
                  </Text>
                  <Text style={[styles.privacySub, { color: colors.muted }]}>
                    Oculta los montos en Inicio y Movimientos. También puedes activarlo con el
                    botón de ojo.
                  </Text>
                </View>
                <Switch
                  value={settings.discreetMode}
                  onValueChange={() => void toggleDiscreet()}
                  trackColor={{ false: colors.rule, true: colors.brass }}
                  thumbColor={settings.discreetMode ? colors.surface : colors.muted}
                  ios_backgroundColor={colors.rule}
                  accessibilityRole="switch"
                  accessibilityLabel="Modo discreto"
                  accessibilityState={{ checked: settings.discreetMode }}
                />
              </View>
            </PaperCard>

            <PaperCard colors={colors} accentTone="accent">
              <SectionHeader
                title="Moneda principal"
                subtitle="Moneda base para tus totales"
                colors={colors}
                accentTone="accent"
              />
              {CURRENCIES.map((cur, idx) => {
                const active = cur.code === settings.baseCurrency;
                return (
                  <LedgerRow
                    key={cur.code}
                    title={`${cur.code} — ${cur.name}`}
                    colors={colors}
                    striped={!active && idx % 2 === 1}
                    last={idx === CURRENCIES.length - 1}
                    onPress={() => void selectBaseCurrency(cur.code)}
                    accessibilityState={{ selected: active }}
                    right={
                      active ? (
                        <View
                          style={[
                            styles.checkBadge,
                            { backgroundColor: colors.inverseBg },
                          ]}
                        >
                          <Check size={14} color={colors.inverseInk} />
                        </View>
                      ) : undefined
                    }
                  />
                );
              })}
            </PaperCard>

            <PaperCard colors={colors} accentTone="income">
              <SectionHeader
                title="Categorías"
                subtitle="Crea, edita o elimina categorías"
                colors={colors}
                accentTone="income"
              />
              <View style={styles.backupButtons}>
                <InkButton
                  label="Administrar categorías"
                  onPress={onOpenCategories}
                  colors={colors}
                  variant="outline"
                />
              </View>
            </PaperCard>

            <PaperCard colors={colors} accentTone="brass">
              <SectionHeader
                title="Respaldo"
                subtitle="Copia de seguridad de tus datos"
                colors={colors}
                accentTone="brass"
              />
              <View style={styles.backupButtons}>
                <InkButton
                  label={backupBusy ? 'Trabajando…' : 'Exportar respaldo'}
                  onPress={() => void handleExport()}
                  disabled={backupBusy}
                  colors={colors}
                  variant="primary"
                />
                <InkButton
                  label="Importar respaldo"
                  onPress={handleImport}
                  disabled={backupBusy}
                  colors={colors}
                  variant="outline"
                />
                {backupBusy ? (
                  <ActivityIndicator color={colors.brass} style={styles.backupSpinner} />
                ) : null}
              </View>
            </PaperCard>
          </SheetScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 28,
    gap: 16,
  },
  header: {
    gap: 6,
  },
  kicker: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1.4,
    fontWeight: '700',
  },
  title: {
    fontFamily: TYPO.serif,
    fontSize: 30,
    fontWeight: '700',
  },
  rule: {
    marginTop: 6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '88%',
    borderTopWidth: 2,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: TYPO.serif,
    fontSize: 20,
    fontWeight: '700',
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
  modalScroll: {
    padding: 18,
    paddingBottom: 34,
    gap: 16,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  privacyTextWrap: {
    flex: 1,
    gap: 2,
  },
  privacyTitle: {
    fontFamily: TYPO.sans,
    fontSize: 15,
    fontWeight: '600',
  },
  privacySub: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    lineHeight: 17,
  },
  backupButtons: {
    gap: 10,
    padding: 14,
  },
  backupSpinner: {
    marginTop: 2,
  },
  checkBadge: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
