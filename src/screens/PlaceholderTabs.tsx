import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BarChart3, Bell, Check, PiggyBank, Repeat, Target, X } from 'lucide-react-native';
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
  StampBadge,
} from '../components/InkPrimitives';

export function PlanPlaceholderScreen() {
  const { colors } = useApp();
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.kicker, { color: colors.brass }]}>PRÓXIMAMENTE · BLOQUE 4</Text>
        <Text style={[styles.title, { color: colors.ink }]}>Planificación</Text>
        <DoubleRule colors={colors} style={styles.rule} />
      </View>

      <PaperCard colors={colors} accentTone="brass">
        <SectionHeader
          title="Módulos en camino"
          subtitle="Se integrarán sobre tu base SQLite actual"
          colors={colors}
          accentTone="brass"
        />
        <LedgerRow
          title="Presupuestos mensuales"
          subtitle="Límites por categoría con alertas locales al 80% y 100%."
          colors={colors}
          leading={
            <InkTile colors={colors} tone="expense">
              <Target size={17} color={colors.expense} />
            </InkTile>
          }
          metaBadge={<StampBadge label="BLOQUE 4" colors={colors} tone="brass" />}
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
        <Text style={[styles.kicker, { color: colors.accent }]}>PRÓXIMAMENTE · BLOQUE 5</Text>
        <Text style={[styles.title, { color: colors.ink }]}>Análisis</Text>
        <DoubleRule colors={colors} style={styles.rule} />
      </View>

      <PaperCard colors={colors} accentTone="accent">
        <SectionHeader
          title="Gráficos editoriales SVG"
          subtitle="Todos tus apuntes de hoy alimentarán estas vistas"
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
          metaBadge={<StampBadge label="BLOQUE 5" colors={colors} tone="accent" />}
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
              <Bell size={17} color={colors.expense} />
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
  const { colors, settings, setThemeMode, selectBaseCurrency, exportBackup, importBackup } =
    useApp();
  const insets = useSafeAreaInsets();
  const [backupBusy, setBackupBusy] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const [openCount, setOpenCount] = useState(0);

  // Cada vez que se abre la hoja, remontamos el scroll para que empiece arriba.
  useEffect(() => {
    if (visible) setOpenCount((n) => n + 1);
  }, [visible]);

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
    { id: 'light', label: 'Papel' },
    { id: 'dark', label: 'Carbón' },
    { id: 'system', label: 'Sistema' },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onShow={() => scrollRef.current?.scrollTo({ y: 0, animated: false })}
    >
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
            >
              <X size={18} color={colors.ink} />
            </TouchableOpacity>
          </View>

          <ScrollView
            key={openCount}
            ref={scrollRef}
            style={styles.sheetScroll}
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <PaperCard colors={colors} accentTone="brass">
              <SectionHeader title="Apariencia del papel" colors={colors} accentTone="brass" />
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

            <PaperCard colors={colors} accentTone="accent">
              <SectionHeader
                title="Moneda principal"
                subtitle="Re-ancla el consolidado y las tasas"
                colors={colors}
                accentTone="accent"
              />
              {CURRENCIES.map((cur, idx) => {
                const active = cur.code === settings.baseCurrency;
                return (
                  <LedgerRow
                    key={cur.code}
                    title={`${cur.code} — ${cur.name}`}
                    subtitle={`${cur.region} · Símbolo ${cur.symbol}`}
                    colors={colors}
                    striped={!active && idx % 2 === 1}
                    last={idx === CURRENCIES.length - 1}
                    onPress={() => void selectBaseCurrency(cur.code)}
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
                subtitle="Crea, edita el título e icono, o elimina categorías"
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
                subtitle="Copia completa de tus datos en JSON"
                colors={colors}
                accentTone="brass"
              />
              <View style={styles.backupButtons}>
                <InkButton
                  label={backupBusy ? 'Trabajando…' : 'Exportar respaldo JSON'}
                  onPress={() => void handleExport()}
                  disabled={backupBusy}
                  colors={colors}
                  variant="primary"
                />
                <InkButton
                  label="Importar respaldo JSON"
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

            <Text style={[styles.footerNote, { color: colors.muted }]}>
              El bloqueo biométrico/PIN y la exportación CSV llegarán en el Bloque 6.
            </Text>
          </ScrollView>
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
    fontSize: 9.5,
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
  sheetScroll: {
    flexShrink: 1,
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
    width: 38,
    height: 38,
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
  footerNote: {
    fontFamily: TYPO.serif,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
