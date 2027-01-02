import React, { useEffect, useMemo, useState } from 'react';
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
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Delete,
  Trash2,
  X,
} from 'lucide-react-native';
import { getCurrencyMeta } from '../constants/currencies';
import { useApp } from '../context/AppContext';
import { getFrequentCategoryIds } from '../db/repository';
import { convertAmount } from '../services/exchangeRates';
import { monoNum, RADIUS, TYPO } from '../theme/paper';
import { TemplateItem, Transaction, TransactionType } from '../types/finance';
import {
  evaluateExpression,
  formatExpressionDisplay,
  hasPendingOperator,
  isOperatorChar,
} from '../utils/calculator';
import {
  formatMoney,
  formatShortDate,
  parseDecimalInput,
  shiftIsoDate,
  todayIso,
} from '../utils/format';
import { CategoryGlyph } from './CategoryIcon';
import { InkButton, PaperCard, StampBadge } from './InkPrimitives';
import { SheetScrollView } from './SheetScrollView';

const CALC_ROWS: string[][] = [
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '-'],
  [',', '0', '⌫', '+'],
];

function tapFeedback() {
  try {
    void Haptics.selectionAsync();
  } catch {
    // Ignore on devices without haptics
  }
}

export function QuickEntryModal({
  visible,
  editingTx,
  initialAccountId,
  onClose,
}: {
  visible: boolean;
  editingTx: Transaction | null;
  initialAccountId?: string | null;
  onClose: () => void;
}) {
  const {
    colors,
    settings,
    accounts,
    categories,
    rates,
    templates,
    addTransaction,
    editTransaction,
    removeTransaction,
    saveTemplate,
    markTemplateUsed,
    removeTemplate,
  } = useApp();
  const insets = useSafeAreaInsets();

  const [txType, setTxType] = useState<TransactionType>('expense');
  const [expr, setExpr] = useState('0');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [customToAmount, setCustomToAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templateTitle, setTemplateTitle] = useState('');
  const [frequentIds, setFrequentIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [usedTemplateId, setUsedTemplateId] = useState<string | null>(null);
  const [amountTouched, setAmountTouched] = useState(false);

  // Initialize form whenever modal opens
  useEffect(() => {
    if (!visible) return;
    const defaultAccId = initialAccountId || accounts[0]?.id || '';
    const secondAccId = accounts.find((a) => a.id !== defaultAccId)?.id || '';

    if (editingTx) {
      setTxType(editingTx.type);
      setExpr(String(editingTx.amount).replace('.', ','));
      setAccountId(editingTx.accountId);
      setToAccountId(editingTx.toAccountId || secondAccId);
      setCustomToAmount(
        editingTx.toAmount !== null && editingTx.toAmount !== undefined
          ? String(editingTx.toAmount).replace('.', ',')
          : ''
      );
      setCategoryId(editingTx.categoryId ?? null);
      setDate(editingTx.date);
      setNote(editingTx.note);
      setTags(editingTx.tags);
      setSaveAsTemplate(false);
      setTemplateTitle('');
      setUsedTemplateId(null);
      setAmountTouched(false);
    } else {
      setTxType('expense');
      setExpr('0');
      setAccountId(defaultAccId);
      setToAccountId(secondAccId);
      setCustomToAmount('');
      setCategoryId(categories.find((c) => c.type === 'expense')?.id ?? null);
      setDate(todayIso());
      setNote('');
      setTags('');
      setSaveAsTemplate(false);
      setTemplateTitle('');
      setUsedTemplateId(null);
      setAmountTouched(false);
    }
  }, [visible, editingTx, initialAccountId, accounts, categories]);

  // Load frequent category IDs for current type
  useEffect(() => {
    if (!visible || txType === 'transfer') return;
    let active = true;
    void getFrequentCategoryIds(txType, 4)
      .then((ids) => {
        if (active) setFrequentIds(ids);
      })
      .catch(() => {
        if (active) setFrequentIds([]);
      });
    return () => {
      active = false;
    };
  }, [visible, txType]);

  const srcAccount = useMemo(
    () => accounts.find((a) => a.id === accountId) ?? accounts[0],
    [accounts, accountId]
  );
  const dstAccount = useMemo(
    () => accounts.find((a) => a.id === toAccountId && a.id !== srcAccount?.id),
    [accounts, toAccountId, srcAccount?.id]
  );

  const orderedCategories = useMemo(() => {
    if (txType === 'transfer') return [];
    const list = categories.filter((c) => c.type === txType);
    const freqRank = new Map(frequentIds.map((id, idx) => [id, idx]));
    return [...list].sort((a, b) => {
      const ra = freqRank.get(a.id);
      const rb = freqRank.get(b.id);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [categories, txType, frequentIds]);

  const evaluatedAmount = useMemo(() => evaluateExpression(expr), [expr]);
  const showExprLine = hasPendingOperator(expr);

  const isMultiCurrencyTransfer =
    txType === 'transfer' &&
    Boolean(srcAccount && dstAccount && srcAccount.currency !== dstAccount.currency);

  const autoConvertedToAmount = useMemo(() => {
    if (!isMultiCurrencyTransfer || !srcAccount || !dstAccount || !evaluatedAmount) return 0;
    return convertAmount(
      evaluatedAmount,
      srcAccount.currency,
      dstAccount.currency,
      rates,
      settings.baseCurrency
    );
  }, [isMultiCurrencyTransfer, srcAccount, dstAccount, evaluatedAmount, rates, settings.baseCurrency]);

  const cleanCustomToAmount = customToAmount.trim();
  const parsedCustomToAmount =
    cleanCustomToAmount === '' ? null : parseDecimalInput(cleanCustomToAmount);
  const customToAmountValid =
    parsedCustomToAmount === null ||
    (Number.isFinite(parsedCustomToAmount) && parsedCustomToAmount > 0);
  const amountValid =
    evaluatedAmount !== null && Number.isFinite(evaluatedAmount) && evaluatedAmount > 0;
  const destinationValid = txType !== 'transfer' || Boolean(dstAccount);
  const canSave =
    Boolean(srcAccount) && amountValid && destinationValid && customToAmountValid;

  const amountError =
    amountTouched && !amountValid
      ? evaluatedAmount === null
        ? 'Completa la operación para obtener un monto.'
        : 'Ingresa un monto mayor a cero.'
      : null;

  const handleSelectType = (next: TransactionType) => {
    tapFeedback();
    setTxType(next);
    if (next !== 'transfer') {
      const firstMatch = categories.find((c) => c.type === next);
      if (firstMatch) setCategoryId(firstMatch.id);
    } else {
      const other = accounts.find((a) => a.id !== accountId);
      if (other) setToAccountId(other.id);
    }
  };

  const handleApplyTemplate = (tpl: TemplateItem) => {
    tapFeedback();
    setTxType(tpl.type);
    setAccountId(tpl.accountId);
    setCategoryId(tpl.categoryId ?? null);
    setNote(tpl.note || tpl.title);
    if (tpl.amount && tpl.amount > 0) {
      setExpr(String(tpl.amount).replace('.', ','));
    }
    setUsedTemplateId(tpl.id);
  };

  const handleDeleteTemplatePrompt = (tpl: TemplateItem) => {
    Alert.alert('Eliminar plantilla', `¿Quitar la plantilla "${tpl.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => void removeTemplate(tpl.id),
      },
    ]);
  };

  const handleKeyPress = (key: string) => {
    tapFeedback();
    setAmountTouched(true);

    if (key === 'C') {
      setExpr('0');
      return;
    }

    if (key === '=') {
      const val = evaluateExpression(expr);
      if (val !== null && val >= 0) {
        setExpr(String(val).replace('.', ','));
      }
      return;
    }

    if (key === '⌫') {
      setExpr((prev) => {
        if (prev.length <= 1) return '0';
        return prev.slice(0, -1);
      });
      return;
    }

    if (isOperatorChar(key)) {
      setExpr((prev) => {
        const last = prev[prev.length - 1];
        if (isOperatorChar(last)) {
          return prev.slice(0, -1) + key;
        }
        return prev + key;
      });
      return;
    }

    if (key === ',') {
      setExpr((prev) => {
        // Check current number segment after last operator
        let lastOpIdx = -1;
        for (let i = prev.length - 1; i >= 0; i -= 1) {
          if (isOperatorChar(prev[i])) {
            lastOpIdx = i;
            break;
          }
        }
        const segment = prev.slice(lastOpIdx + 1);
        if (segment.includes(',') || segment.includes('.')) return prev;
        if (segment === '') return prev + '0,';
        return prev + ',';
      });
      return;
    }

    // Digit 0-9
    setExpr((prev) => {
      if (prev === '0') return key;
      if (prev.length >= 24) return prev;
      return prev + key;
    });
  };

  const handleSave = async () => {
    if (!canSave || !srcAccount || evaluatedAmount === null) return;
    const finalAmount = evaluatedAmount;

    let resolvedToAmount: number | null = null;
    if (txType === 'transfer') {
      if (!dstAccount) return;
      if (isMultiCurrencyTransfer && cleanCustomToAmount !== '' && parsedCustomToAmount !== null) {
        resolvedToAmount = parsedCustomToAmount;
      } else if (isMultiCurrencyTransfer) {
        resolvedToAmount = Math.round(autoConvertedToAmount * 100) / 100;
      } else {
        resolvedToAmount = finalAmount;
      }
    }

    setSaving(true);
    try {
      const payload = {
        type: txType,
        amount: finalAmount,
        accountId: srcAccount.id,
        toAccountId: txType === 'transfer' ? dstAccount?.id ?? null : null,
        toAmount: txType === 'transfer' ? resolvedToAmount : null,
        categoryId: txType === 'transfer' ? null : categoryId,
        note,
        tags,
        date,
      };

      if (editingTx) {
        await editTransaction(editingTx.id, payload);
      } else {
        await addTransaction(payload);
      }

      if (usedTemplateId) {
        await markTemplateUsed(usedTemplateId);
      }

      if (!editingTx && saveAsTemplate) {
        const title =
          templateTitle.trim() ||
          note.trim() ||
          categories.find((c) => c.id === categoryId)?.name ||
          'Movimiento rápido';
        await saveTemplate({
          title,
          type: txType,
          amount: finalAmount,
          currency: srcAccount.currency,
          accountId: srcAccount.id,
          categoryId: txType === 'transfer' ? null : categoryId,
          note: note.trim(),
        });
      }

      onClose();
    } catch (err) {
      Alert.alert(
        'No se pudo guardar',
        err instanceof Error ? err.message : 'Error al registrar el movimiento.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!editingTx) return;
    Alert.alert(
      'Eliminar movimiento',
      '¿Eliminar este movimiento y revertir su impacto en los saldos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await removeTransaction(editingTx.id);
              onClose();
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const typeTone =
    txType === 'income' ? colors.income : txType === 'transfer' ? colors.accent : colors.expense;
  const currencyMeta = getCurrencyMeta(srcAccount?.currency || settings.baseCurrency);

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
          {/* Sheet Header */}
          <View
            style={[
              styles.header,
              { backgroundColor: colors.surface, borderBottomColor: colors.borderStrong },
            ]}
          >
            <View>
              <Text style={[styles.kicker, { color: typeTone }]}>
                {editingTx ? 'EDITAR MOVIMIENTO' : 'NUEVO MOVIMIENTO'}
              </Text>
              <Text style={[styles.title, { color: colors.ink }]}>
                {txType === 'expense'
                  ? 'Registrar gasto'
                  : txType === 'income'
                    ? 'Registrar ingreso'
                    : 'Transferir entre cuentas'}
              </Text>
            </View>
            <View style={styles.headerRight}>
              {editingTx ? (
                <TouchableOpacity
                  style={[
                    styles.iconBtn,
                    { borderColor: colors.expense, backgroundColor: colors.expenseBg },
                  ]}
                  onPress={handleDelete}
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar movimiento"
                >
                  <Trash2 size={16} color={colors.expense} />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  { borderColor: colors.borderStrong, backgroundColor: colors.bg },
                ]}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Cerrar movimiento"
              >
                <X size={18} color={colors.ink} />
              </TouchableOpacity>
            </View>
          </View>

          <SheetScrollView
            visible={visible}
            contentContainerStyle={styles.scrollBody}
            keyboardShouldPersistTaps="handled"
          >
            {/* Segmented Type Selector */}
            <View style={[styles.typeBar, { borderColor: colors.borderStrong, backgroundColor: colors.surfaceAlt }]}>
              {(
                [
                  { id: 'expense', label: 'GASTO', fg: colors.expense },
                  { id: 'income', label: 'INGRESO', fg: colors.income },
                  { id: 'transfer', label: 'TRANSFERENCIA', fg: colors.accent },
                ] as const
              ).map((item) => {
                const active = txType === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.75}
                    onPress={() => handleSelectType(item.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.typeBtn,
                      active && { backgroundColor: item.fg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeBtnText,
                        { color: active ? '#FCFBF7' : colors.inkSoft },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Quick Templates Strip */}
            {!editingTx && templates.length > 0 ? (
              <View style={styles.sectionBlock}>
                <Text style={[styles.microLabel, { color: colors.muted }]}>
                  PLANTILLAS RÁPIDAS
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                  {templates.map((tpl) => (
                    <TouchableOpacity
                      key={tpl.id}
                      onPress={() => handleApplyTemplate(tpl)}
                      onLongPress={() => handleDeleteTemplatePrompt(tpl)}
                      accessibilityRole="button"
                      accessibilityHint="Mantén pulsado para quitar la plantilla"
                      style={[
                        styles.tplChip,
                        {
                          backgroundColor: colors.surface,
                          borderColor: usedTemplateId === tpl.id ? colors.brass : colors.borderStrong,
                        },
                      ]}
                    >
                      <Bookmark size={12} color={colors.brass} />
                      <Text style={[styles.tplTitle, { color: colors.ink }]}>{tpl.title}</Text>
                      {tpl.amount ? (
                        <Text style={[styles.tplAmt, { color: colors.muted }]}>
                          {formatMoney(tpl.amount, tpl.currency)}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Ledger Amount Display */}
            <PaperCard
              colors={colors}
              accentTone={txType === 'income' ? 'income' : txType === 'transfer' ? 'accent' : 'expense'}
            >
              <View style={styles.displayBox}>
                <View style={styles.displayTopRow}>
                  <StampBadge
                    label={`${srcAccount?.name ?? 'CUENTA'} · ${currencyMeta.code}`}
                    colors={colors}
                    tone={txType === 'income' ? 'income' : txType === 'transfer' ? 'accent' : 'expense'}
                  />
                  {showExprLine ? (
                    <Text style={[styles.exprLine, { color: colors.muted }]} numberOfLines={1}>
                      {formatExpressionDisplay(expr)}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.amountRow}>
                  <Text style={[styles.currencyPrefix, { color: colors.muted }]}>
                    {currencyMeta.symbol}
                  </Text>
                  <Text
                    style={[styles.displayNumber, { color: typeTone }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {showExprLine
                      ? evaluatedAmount !== null
                        ? evaluatedAmount.toFixed(currencyMeta.decimals).replace('.', ',')
                        : 'Error'
                      : formatExpressionDisplay(expr)}
                  </Text>
                </View>
                {amountError ? (
                  <Text
                    style={[styles.fieldError, { color: colors.expense }]}
                    accessibilityLiveRegion="polite"
                  >
                    {amountError}
                  </Text>
                ) : null}
              </View>

              {/* Built-in Numeric Keypad + Basic Calculator */}
              <View style={[styles.keypadWrap, { borderTopColor: colors.rule, backgroundColor: colors.surfaceAlt }]}>
                {CALC_ROWS.map((row, rIdx) => (
                  <View key={rIdx} style={styles.keyRow}>
                    {row.map((k) => {
                      const isOp = isOperatorChar(k);
                      const isBackspace = k === '⌫';
                      return (
                        <TouchableOpacity
                          key={k}
                          activeOpacity={0.65}
                          onPress={() => handleKeyPress(k)}
                          accessibilityRole="button"
                          accessibilityLabel={
                            isBackspace
                              ? 'Borrar'
                              : k === '×'
                                ? 'Multiplicar'
                                : k === '÷'
                                  ? 'Dividir'
                                  : k === '+'
                                    ? 'Sumar'
                                    : k === '-'
                                      ? 'Restar'
                                      : k === '.'
                                        ? 'Coma decimal'
                                        : k
                          }
                          style={[
                            styles.keyBtn,
                            {
                              backgroundColor: isOp ? colors.brassBg : colors.surface,
                              borderColor: isOp ? colors.brass : colors.rule,
                            },
                          ]}
                        >
                          {isBackspace ? (
                            <Delete size={18} color={colors.expense} />
                          ) : (
                            <Text
                              style={[
                                styles.keyText,
                                { color: isOp ? colors.brass : colors.ink },
                              ]}
                            >
                              {k}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
                <View style={styles.keyRow}>
                  <TouchableOpacity
                    activeOpacity={0.65}
                    onPress={() => handleKeyPress('C')}
                    accessibilityRole="button"
                    accessibilityLabel="Limpiar"
                    style={[styles.keyBtn, { backgroundColor: colors.expenseBg, borderColor: colors.expense }]}
                  >
                    <Text style={[styles.keyTextSmall, { color: colors.expense }]}>LIMPIAR</Text>
                  </TouchableOpacity>

                  <View style={[styles.dateStepper, { backgroundColor: colors.surface, borderColor: colors.rule }]}>
                    <TouchableOpacity
                      onPress={() => {
                        tapFeedback();
                        setDate((d) => shiftIsoDate(d, -1));
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Día anterior"
                      style={styles.dateArrow}
                    >
                      <ChevronLeft size={16} color={colors.ink} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        tapFeedback();
                        setDate(todayIso());
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Fecha ${formatShortDate(date)}`}
                      accessibilityHint="Toca para volver a hoy"
                      style={styles.dateCenter}
                    >
                      <Text style={[styles.dateLabel, { color: colors.ink }]}>
                        {formatShortDate(date)}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        tapFeedback();
                        setDate((d) => shiftIsoDate(d, 1));
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Día siguiente"
                      style={styles.dateArrow}
                    >
                      <ChevronRight size={16} color={colors.ink} />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.65}
                    onPress={() => handleKeyPress('=')}
                    accessibilityRole="button"
                    accessibilityLabel="Igual"
                    style={[styles.keyBtn, { backgroundColor: colors.inverseBg, borderColor: colors.borderStrong }]}
                  >
                    <Text style={[styles.keyText, { color: colors.inverseInk }]}>=</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </PaperCard>

            {/* Account Selector */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.microLabel, { color: colors.muted }]}>
                {txType === 'transfer' ? 'CUENTA DE ORIGEN' : 'CUENTA'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                {accounts.map((acc) => {
                  const selected = acc.id === srcAccount?.id;
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      onPress={() => {
                        tapFeedback();
                        setAccountId(acc.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${acc.name}, ${acc.currency}`}
                      accessibilityState={{ selected }}
                      style={[
                        styles.selChip,
                        {
                          backgroundColor: selected ? colors.inverseBg : colors.surface,
                          borderColor: selected ? colors.borderStrong : colors.rule,
                        },
                      ]}
                    >
                      <Text style={[styles.selChipText, { color: selected ? colors.inverseInk : colors.ink }]}>
                        {acc.name} · {acc.currency}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              {!srcAccount ? (
                <Text
                  style={[styles.fieldError, { color: colors.expense }]}
                  accessibilityLiveRegion="polite"
                >
                  No hay cuentas activas. Crea una cuenta para registrar movimientos.
                </Text>
              ) : null}
            </View>

            {/* Destination Account for Transfers */}
            {txType === 'transfer' ? (
              <View style={styles.sectionBlock}>
                <Text style={[styles.microLabel, { color: colors.muted }]}>
                  CUENTA DE DESTINO
                </Text>
                {accounts.length < 2 ? (
                  <Text
                    style={[styles.fieldError, { color: colors.expense }]}
                    accessibilityLiveRegion="polite"
                  >
                    Crea al menos una segunda cuenta para hacer transferencias.
                  </Text>
                ) : (
                  <>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                      {accounts
                        .filter((a) => a.id !== srcAccount?.id)
                        .map((acc) => {
                          const selected = acc.id === dstAccount?.id;
                          return (
                            <TouchableOpacity
                              key={acc.id}
                              onPress={() => {
                                tapFeedback();
                                setToAccountId(acc.id);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${acc.name}, ${acc.currency}`}
                              accessibilityState={{ selected }}
                              style={[
                                styles.selChip,
                                {
                                  backgroundColor: selected ? colors.accent : colors.surface,
                                  borderColor: selected ? colors.accent : colors.rule,
                                },
                              ]}
                            >
                              <Text style={[styles.selChipText, { color: selected ? '#FCFBF7' : colors.ink }]}>
                                {acc.name} · {acc.currency}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                    </ScrollView>
                    {!dstAccount ? (
                      <Text
                        style={[styles.fieldError, { color: colors.expense }]}
                        accessibilityLiveRegion="polite"
                      >
                        Elige una cuenta de destino distinta a la de origen.
                      </Text>
                    ) : null}

                    {isMultiCurrencyTransfer && dstAccount ? (
                      <View
                        style={[
                          styles.fxTransferBox,
                          { backgroundColor: colors.accentBg, borderColor: colors.accent },
                        ]}
                      >
                        <Text style={[styles.fxTransferLabel, { color: colors.accent }]}>
                          RECIBIRÁ EN {dstAccount.currency} ·{' '}
                          {formatMoney(autoConvertedToAmount, dstAccount.currency)}
                        </Text>
                        <TextInput
                          value={customToAmount}
                          onChangeText={setCustomToAmount}
                          placeholder={autoConvertedToAmount.toFixed(2).replace('.', ',')}
                          placeholderTextColor={colors.muted}
                          keyboardType="decimal-pad"
                          style={[
                            styles.fxInput,
                            {
                              color: colors.ink,
                              borderColor: customToAmountValid ? colors.accent : colors.expense,
                              backgroundColor: colors.surface,
                            },
                          ]}
                        />
                        {!customToAmountValid ? (
                          <Text
                            style={[styles.fieldError, { color: colors.expense }]}
                            accessibilityLiveRegion="polite"
                          >
                            Escribe un monto de destino válido mayor a cero.
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </>
                )}
              </View>
            ) : (
              /* Category Selector with frequent categories first */
              <View style={styles.sectionBlock}>
                <Text style={[styles.microLabel, { color: colors.muted }]}>
                  CATEGORÍA
                </Text>
                <View style={styles.catGrid}>
                  {orderedCategories.map((cat) => {
                    const selected = cat.id === categoryId;
                    const isFreq = frequentIds.includes(cat.id);
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        activeOpacity={0.7}
                        onPress={() => {
                          tapFeedback();
                          setCategoryId(cat.id);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={cat.name}
                        accessibilityState={{ selected }}
                        style={[
                          styles.catPill,
                          {
                            backgroundColor: selected ? colors.inverseBg : colors.surface,
                            borderColor: selected
                              ? colors.borderStrong
                              : isFreq
                                ? colors.brass
                                : colors.rule,
                          },
                        ]}
                      >
                        <CategoryGlyph
                          name={cat.icon}
                          size={14}
                          color={selected ? colors.inverseInk : typeTone}
                        />
                        <Text
                          style={[
                            styles.catText,
                            { color: selected ? colors.inverseInk : colors.ink },
                          ]}
                          numberOfLines={1}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Note & Tags */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.microLabel, { color: colors.muted }]}>NOTA Y ETIQUETAS</Text>
              <View style={styles.noteRow}>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Concepto (ej. Almuerzo, Mercado...)"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Concepto"
                  style={[
                    styles.textInput,
                    styles.noteInput,
                    { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.surface },
                  ]}
                />
                <TextInput
                  value={tags}
                  onChangeText={setTags}
                  placeholder="#etiqueta"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Etiquetas"
                  style={[
                    styles.textInput,
                    styles.tagInput,
                    { color: colors.ink, borderColor: colors.rule, backgroundColor: colors.surface },
                  ]}
                />
              </View>
            </View>

            {/* Save as Template toggle */}
            {!editingTx ? (
              <View style={styles.templateSaveWrap}>
                <TouchableOpacity
                  style={styles.checkRow}
                  onPress={() => setSaveAsTemplate((v) => !v)}
                  accessibilityRole="checkbox"
                  accessibilityLabel="Guardar como plantilla"
                  accessibilityState={{ checked: saveAsTemplate }}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: colors.borderStrong,
                        backgroundColor: saveAsTemplate ? colors.brass : colors.surface,
                      },
                    ]}
                  />
                  <Text style={[styles.checkLabel, { color: colors.inkSoft }]}>
                    Guardar como plantilla
                  </Text>
                </TouchableOpacity>
                {saveAsTemplate ? (
                  <TextInput
                    value={templateTitle}
                    onChangeText={setTemplateTitle}
                    placeholder="Nombre de plantilla (ej. Café mañana)"
                    placeholderTextColor={colors.muted}
                    accessibilityLabel="Nombre de la plantilla"
                    style={[
                      styles.textInput,
                      { color: colors.ink, borderColor: colors.brass, backgroundColor: colors.surface },
                    ]}
                  />
                ) : null}
              </View>
            ) : null}
          </SheetScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: colors.surface, borderTopColor: colors.borderStrong },
            ]}
          >
            <InkButton
              label={
                saving
                  ? 'Guardando...'
                  : editingTx
                    ? 'Actualizar movimiento'
                    : 'Guardar movimiento'
              }
              onPress={() => void handleSave()}
              colors={colors}
              disabled={saving || !canSave}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,14,12,0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '94%',
    flexShrink: 1,
    borderTopWidth: 2,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  kicker: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1.3,
    fontWeight: '700',
    marginBottom: 1,
  },
  title: {
    fontFamily: TYPO.serif,
    fontSize: 20,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  typeBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 3,
    gap: 4,
  },
  typeBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 2,
    alignItems: 'center',
  },
  typeBtnText: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.9,
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 7,
  },
  microLabel: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: '700',
  },
  strip: {
    gap: 8,
  },
  tplChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
  },
  tplTitle: {
    fontFamily: TYPO.sans,
    fontSize: 12.5,
    fontWeight: '600',
  },
  tplAmt: {
    ...monoNum,
    fontSize: 11.5,
  },
  displayBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  displayTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  exprLine: {
    ...monoNum,
    fontSize: 12,
    flexShrink: 1,
    textAlign: 'right',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
  },
  currencyPrefix: {
    ...monoNum,
    fontSize: 18,
    fontWeight: '700',
  },
  displayNumber: {
    ...monoNum,
    fontSize: 32,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  keypadWrap: {
    borderTopWidth: 1,
    padding: 8,
    gap: 6,
  },
  keyRow: {
    flexDirection: 'row',
    gap: 6,
  },
  keyBtn: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    ...monoNum,
    fontSize: 18,
    fontWeight: '700',
  },
  keyTextSmall: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  dateStepper: {
    flex: 2,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
  },
  dateArrow: {
    width: 48,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCenter: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: {
    fontFamily: TYPO.mono,
    fontSize: 12,
    fontWeight: '700',
  },
  selChip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
  },
  selChipText: {
    fontFamily: TYPO.sans,
    fontSize: 12.5,
    fontWeight: '600',
  },
  warnText: {
    fontFamily: TYPO.sans,
    fontSize: 12.5,
  },
  fieldError: {
    fontFamily: TYPO.sans,
    fontSize: 12,
    lineHeight: 17,
  },
  fxTransferBox: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 10,
    gap: 6,
    marginTop: 4,
  },
  fxTransferLabel: {
    fontFamily: TYPO.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  fxInput: {
    ...monoNum,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'right',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
  },
  catText: {
    fontFamily: TYPO.sans,
    fontSize: 12.5,
    fontWeight: '600',
  },
  noteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  textInput: {
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 10,
    fontFamily: TYPO.sans,
    fontSize: 14,
  },
  noteInput: {
    flex: 2,
  },
  tagInput: {
    flex: 1,
  },
  templateSaveWrap: {
    gap: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 48,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderRadius: 3,
  },
  checkLabel: {
    fontFamily: TYPO.sans,
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1.5,
  },
});
