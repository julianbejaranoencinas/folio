import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCurrencyMeta } from '../constants/currencies';
import { useApp } from '../context/AppContext';
import { monoNum, RADIUS, TYPO } from '../theme/paper';
import { formatRate, parseDecimalInput } from '../utils/format';
import { InkButton, LedgerRow, PaperCard, StampBadge } from './InkPrimitives';

export function RatesBoardModal({
  visible,
  onClose,
  onSelectRateToEdit,
}: {
  visible: boolean;
  onClose: () => void;
  onSelectRateToEdit: (code: string, currentValue: number) => void;
}) {
  const { colors, settings, rates } = useApp();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [openCount, setOpenCount] = useState(0);

  useEffect(() => {
    if (visible) setOpenCount((n) => n + 1);
  }, [visible]);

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
              styles.header,
              { borderBottomColor: colors.borderStrong, backgroundColor: colors.surface },
            ]}
          >
            <View>
              <Text style={[styles.kicker, { color: colors.accent }]}>PIZARRA COMPLETA</Text>
              <Text style={[styles.title, { color: colors.ink }]}>
                1 {settings.baseCurrency} en otras monedas
              </Text>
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
            contentContainerStyle={styles.listScroll}
          >
            <PaperCard colors={colors} accentTone="accent">
              {rates
                .filter((r) => r.code !== settings.baseCurrency)
                .map((rate, idx, arr) => {
                  const meta = getCurrencyMeta(rate.code);
                  return (
                    <LedgerRow
                      key={rate.code}
                      title={`${rate.code} — ${meta.name}`}
                      subtitle="Toca para editar tasa manual"
                      colors={colors}
                      striped={idx % 2 === 1}
                      last={idx === arr.length - 1}
                      metaBadge={
                        <StampBadge
                          label={rate.isManual ? 'MANUAL' : 'AUTO'}
                          colors={colors}
                          tone={rate.isManual ? 'brass' : 'accent'}
                        />
                      }
                      onPress={() => {
                        onClose();
                        onSelectRateToEdit(rate.code, rate.rateFromBase);
                      }}
                      right={
                        <Text
                          style={[
                            styles.rateValue,
                            { color: rate.isManual ? colors.brass : colors.ink },
                          ]}
                        >
                          {formatRate(rate.rateFromBase)}
                        </Text>
                      }
                    />
                  );
                })}
            </PaperCard>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function EditRateModal({
  editingRate,
  onClose,
}: {
  editingRate: { code: string; value: number } | null;
  onClose: () => void;
}) {
  const { colors, settings, saveManualRate, resetManualRate } = useApp();
  const [input, setInput] = useState('');

  useEffect(() => {
    if (editingRate) {
      setInput(String(Number(editingRate.value.toFixed(4))));
    }
  }, [editingRate]);

  const handleSave = async () => {
    if (!editingRate) return;
    const val = parseDecimalInput(input);
    if (!Number.isFinite(val) || val <= 0) {
      Alert.alert('Tasa inválida', 'Ingresa un número mayor que cero.');
      return;
    }
    await saveManualRate(editingRate.code, val);
    onClose();
  };

  return (
    <Modal visible={editingRate !== null} animationType="fade" transparent>
      <View style={styles.centerBackdrop}>
        <PaperCard colors={colors} accentTone="brass">
          <View style={styles.dialogInner}>
            <View style={styles.dialogHeader}>
              <Text style={[styles.title, { color: colors.ink }]}>
                Tasa fija · {editingRate?.code}
              </Text>
              <StampBadge label="MANUAL" colors={colors} tone="brass" />
            </View>
            <Text style={[styles.dialogSub, { color: colors.inkSoft }]}>
              ¿Cuántos {editingRate?.code} equivalen a 1 {settings.baseCurrency}? Las tasas fijadas manualmente se protegen cuando sincronizas.
            </Text>
            <TextInput
              value={input}
              onChangeText={setInput}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.bg },
              ]}
            />
            <View style={styles.dialogActions}>
              <InkButton
                label="Automática"
                variant="outline"
                colors={colors}
                onPress={async () => {
                  if (editingRate) await resetManualRate(editingRate.code);
                  onClose();
                }}
                style={styles.flex}
              />
              <InkButton
                label="Fijar tasa"
                variant="accent"
                colors={colors}
                onPress={() => void handleSave()}
                style={styles.flex}
              />
            </View>
            <TouchableOpacity style={styles.cancelLink} onPress={onClose}>
              <Text style={[styles.cancelLinkText, { color: colors.muted }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </PaperCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.55)',
    justifyContent: 'flex-end',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    maxHeight: '86%',
    flexShrink: 1,
    overflow: 'hidden',
    borderTopWidth: 2,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  sheetScroll: {
    flexShrink: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  kicker: {
    fontFamily: TYPO.mono,
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: '700',
    marginBottom: 2,
  },
  title: {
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
  listScroll: {
    padding: 18,
    paddingBottom: 34,
  },
  rateValue: {
    ...monoNum,
    fontSize: 14,
    fontWeight: '700',
  },
  dialogInner: {
    padding: 18,
    gap: 12,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dialogSub: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    lineHeight: 19,
  },
  input: {
    ...monoNum,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'right',
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  cancelLinkText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    fontWeight: '500',
  },
});
