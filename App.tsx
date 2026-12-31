import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const PAPER_LIGHT = {
  bg: '#F8F5EE',
  surface: '#FAF9F6',
  ink: '#1F1F1F',
  muted: '#6B665D',
  rule: '#DED7C9',
  income: '#2E5A44',
  expense: '#8C3B32',
};

const PAPER_DARK = {
  bg: '#181818',
  surface: '#1F1F1E',
  ink: '#EAE6DC',
  muted: '#9A958B',
  rule: '#2E2E2B',
  income: '#6FA88B',
  expense: '#D48076',
};

const PREVIEW_ROWS = [
  { id: '1', label: 'Cuenta principal · BOB', note: 'Saldo inicial', amount: 'Bs 4.250,00', positive: true },
  { id: '2', label: 'Supermercado', note: 'Hoy · Alimentación', amount: '- Bs 184,50', positive: false },
  { id: '3', label: 'Internet fibra', note: 'Recurrente · Día 5', amount: '- Bs 240,00', positive: false },
];

function FolioPreview() {
  const systemScheme = useColorScheme();
  const [dark, setDark] = useState(systemScheme === 'dark');
  const [hidden, setHidden] = useState(false);

  const c = dark ? PAPER_DARK : PAPER_LIGHT;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]}>
      <StatusBar style={dark ? 'light' : 'dark'} backgroundColor={c.bg} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.header, { borderBottomColor: c.rule }]}>
          <View>
            <Text style={[styles.kicker, { color: c.muted }]}>LIBRO CONTABLE PERSONAL</Text>
            <Text style={[styles.brand, { color: c.ink }]}>Folio</Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.pill, { borderColor: c.rule, backgroundColor: c.surface }]}
              onPress={() => setHidden((v) => !v)}
            >
              <Text style={[styles.pillText, { color: c.ink }]}>{hidden ? 'Mostrar' : 'Ocultar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pill, { borderColor: c.rule, backgroundColor: c.surface }]}
              onPress={() => setDark((v) => !v)}
            >
              <Text style={[styles.pillText, { color: c.ink }]}>{dark ? 'Papel' : 'Carbón'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.balanceCard, { backgroundColor: c.surface, borderColor: c.rule }]}>
          <Text style={[styles.label, { color: c.muted }]}>PATRIMONIO NETO (VISTA BASE · BLOQUE 1)</Text>
          <Text style={[styles.balance, { color: c.ink }]}>
            {hidden ? '••••••••' : 'Bs 3.825,50'}
          </Text>
          <View style={[styles.thinRule, { backgroundColor: c.rule }]} />
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: c.muted }]}>Moneda base</Text>
            <Text style={[styles.summaryValue, { color: c.ink }]}>BOB · Offline</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: c.muted }]}>Almacenamiento</Text>
            <Text style={[styles.summaryValue, { color: c.income }]}>100% local</Text>
          </View>
        </View>

        <View style={[styles.ledger, { backgroundColor: c.surface, borderColor: c.rule }]}>
          <Text style={[styles.sectionTitle, { color: c.muted, borderBottomColor: c.rule }]}>
            HOJA DE EJEMPLO
          </Text>
          {PREVIEW_ROWS.map((row, index) => (
            <View
              key={row.id}
              style={[
                styles.ledgerRow,
                index < PREVIEW_ROWS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.rule },
              ]}
            >
              <View style={styles.ledgerLeft}>
                <Text style={[styles.rowLabel, { color: c.ink }]}>{row.label}</Text>
                <Text style={[styles.rowNote, { color: c.muted }]}>{row.note}</Text>
              </View>
              <Text
                style={[
                  styles.amount,
                  { color: row.positive ? c.income : c.expense },
                ]}
              >
                {hidden ? '•••••' : row.amount}
              </Text>
            </View>
          ))}
        </View>

        <Text style={[styles.footer, { color: c.muted }]}>
          Folio v1.0.0 · Bloque 1 compilado en la nube con GitHub Actions
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <FolioPreview />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  kicker: {
    fontSize: 10,
    letterSpacing: 1.8,
    fontWeight: '600',
    marginBottom: 4,
  },
  brand: {
    fontFamily: 'serif',
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 12,
    letterSpacing: 0.4,
    fontWeight: '500',
  },
  balanceCard: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 20,
  },
  label: {
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: '600',
    marginBottom: 8,
  },
  balance: {
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    fontSize: 32,
    fontWeight: '600',
    marginBottom: 16,
  },
  thinRule: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryValue: {
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    fontSize: 13,
    fontWeight: '500',
  },
  ledger: {
    borderWidth: 1,
    borderRadius: 6,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 10,
    letterSpacing: 1.6,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  ledgerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
  },
  rowNote: {
    fontSize: 12,
  },
  amount: {
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  footer: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
