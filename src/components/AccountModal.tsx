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
import { Archive, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from '../constants/categories';
import { CURRENCIES } from '../constants/currencies';
import { useApp } from '../context/AppContext';
import { Account, AccountType } from '../types/finance';
import { monoNum, RADIUS, TYPO } from '../theme/paper';
import { parseDecimalInput } from '../utils/format';
import { Chip, InkButton, PaperCard } from './InkPrimitives';

export function AccountModal({
  visible,
  editingAccount,
  onClose,
}: {
  visible: boolean;
  editingAccount: Account | null;
  onClose: () => void;
}) {
  const { colors, settings, accounts, addAccount, editAccount } = useApp();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [openCount, setOpenCount] = useState(0);

  useEffect(() => {
    if (visible) setOpenCount((n) => n + 1);
  }, [visible]);

  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [currency, setCurrency] = useState(settings.baseCurrency);
  const [balance, setBalance] = useState('0');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (editingAccount) {
      setName(editingAccount.name);
      setType(editingAccount.type);
      setCurrency(editingAccount.currency);
      setBalance(String(editingAccount.currentBalance));
    } else {
      setName('');
      setType('bank');
      setCurrency(settings.baseCurrency);
      setBalance('0');
    }
  }, [visible, editingAccount, settings.baseCurrency]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Nombre requerido', 'Escribe un nombre para la cuenta.');
      return;
    }

    setSaving(true);
    try {
      if (editingAccount) {
        await editAccount(editingAccount.id, { name, type });
      } else {
        const bal = balance.trim() === '' ? 0 : parseDecimalInput(balance);
        if (!Number.isFinite(bal)) {
          Alert.alert('Saldo inválido', 'Verifica el saldo inicial.');
          setSaving(false);
          return;
        }
        await addAccount({
          name,
          type,
          currency,
          initialBalance: bal,
        });
      }
      onClose();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'No se pudo guardar la cuenta.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = () => {
    if (!editingAccount) return;
    if (accounts.length <= 1) {
      Alert.alert('Cuenta única', 'Debes mantener al menos una cuenta activa.');
      return;
    }
    Alert.alert(
      'Archivar cuenta',
      `¿Archivar "${editingAccount.name}"? Sus movimientos históricos se conservarán intactos.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Archivar',
          style: 'destructive',
          onPress: async () => {
            await editAccount(editingAccount.id, { archived: true });
            onClose();
          },
        },
      ]
    );
  };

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
              <Text style={[styles.kicker, { color: colors.income }]}>
                {editingAccount ? 'EDITAR LIBRETA' : 'NUEVA LIBRETA'}
              </Text>
              <Text style={[styles.title, { color: colors.ink }]}>
                {editingAccount ? editingAccount.name : 'Agregar cuenta'}
              </Text>
            </View>
            <View style={styles.headerActions}>
              {editingAccount ? (
                <TouchableOpacity
                  style={[
                    styles.iconBtn,
                    { borderColor: colors.expense, backgroundColor: colors.expenseBg },
                  ]}
                  onPress={handleArchive}
                  accessibilityLabel="Archivar cuenta"
                >
                  <Archive size={16} color={colors.expense} />
                </TouchableOpacity>
              ) : null}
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
          </View>

          <ScrollView
            key={openCount}
            ref={scrollRef}
            style={styles.sheetScroll}
            contentContainerStyle={styles.formScroll}
            keyboardShouldPersistTaps="handled"
          >
            <PaperCard colors={colors} accentTone="income">
              <View style={styles.formInner}>
                <Text style={[styles.fieldLabel, { color: colors.muted }]}>NOMBRE</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Ej. Banco Unión, Ahorros USD..."
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.bg },
                  ]}
                />

                <Text style={[styles.fieldLabel, styles.spacer, { color: colors.muted }]}>TIPO</Text>
                <View style={styles.chipWrap}>
                  {ACCOUNT_TYPES.map((t) => (
                    <Chip
                      key={t}
                      label={ACCOUNT_TYPE_LABELS[t]}
                      selected={type === t}
                      onPress={() => setType(t)}
                      colors={colors}
                    />
                  ))}
                </View>

                {!editingAccount ? (
                  <>
                    <Text style={[styles.fieldLabel, styles.spacer, { color: colors.muted }]}>
                      MONEDA
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.currencyStrip}
                    >
                      {CURRENCIES.map((c) => (
                        <Chip
                          key={c.code}
                          label={`${c.code} (${c.symbol})`}
                          selected={currency === c.code}
                          onPress={() => setCurrency(c.code)}
                          colors={colors}
                        />
                      ))}
                    </ScrollView>

                    <Text style={[styles.fieldLabel, styles.spacer, { color: colors.muted }]}>
                      SALDO INICIAL ({currency})
                    </Text>
                    <TextInput
                      value={balance}
                      onChangeText={setBalance}
                      keyboardType="decimal-pad"
                      style={[
                        styles.input,
                        styles.inputMono,
                        { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.bg },
                      ]}
                    />
                  </>
                ) : (
                  <Text style={[styles.editHint, { color: colors.muted }]}>
                    La moneda ({editingAccount.currency}) y el saldo actual se ajustan mediante movimientos para conservar la integridad contable.
                  </Text>
                )}

                <InkButton
                  label={saving ? 'Guardando...' : editingAccount ? 'Guardar cambios' : 'Guardar cuenta'}
                  onPress={() => void handleSave()}
                  colors={colors}
                  disabled={saving}
                  style={styles.saveBtn}
                />
              </View>
            </PaperCard>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.55)',
    justifyContent: 'flex-end',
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
  headerActions: {
    flexDirection: 'row',
    gap: 8,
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
  formScroll: {
    padding: 18,
    paddingBottom: 36,
  },
  formInner: {
    padding: 16,
  },
  fieldLabel: {
    fontFamily: TYPO.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '700',
    marginBottom: 7,
  },
  spacer: {
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: TYPO.sans,
    fontSize: 15,
  },
  inputMono: {
    ...monoNum,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'right',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyStrip: {
    gap: 8,
  },
  editHint: {
    fontFamily: TYPO.serif,
    fontSize: 12.5,
    fontStyle: 'italic',
    lineHeight: 18,
    marginTop: 16,
  },
  saveBtn: {
    marginTop: 22,
  },
});
