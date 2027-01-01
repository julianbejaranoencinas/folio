import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_ICON_NAMES } from '../constants/categories';
import { useApp } from '../context/AppContext';
import { getCategoryUsage } from '../db/repository';
import { RADIUS, TYPO } from '../theme/paper';
import { Category } from '../types/finance';
import { CategoryGlyph } from './CategoryIcon';
import { Chip, InkButton, InkTile, LedgerRow, PaperCard, SectionHeader } from './InkPrimitives';

type CategoryType = 'expense' | 'income';

export function CategoryManagerModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors, categories, addCategory, editCategory, removeCategory } = useApp();
  const insets = useSafeAreaInsets();

  const [activeType, setActiveType] = useState<CategoryType>('expense');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('FileText');
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const [openCount, setOpenCount] = useState(0);

  useEffect(() => {
    if (visible) setOpenCount((n) => n + 1);
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setFormOpen(false);
      setEditing(null);
      setActiveType('expense');
      setSaving(false);
    }
  }, [visible]);

  const formType: CategoryType = editing ? editing.type : activeType;
  const tone = formOpen
    ? formType === 'income'
      ? colors.income
      : colors.expense
    : activeType === 'income'
      ? colors.income
      : colors.expense;
  const toneBg = formOpen
    ? formType === 'income'
      ? colors.incomeBg
      : colors.expenseBg
    : activeType === 'income'
      ? colors.incomeBg
      : colors.expenseBg;
  const accentTone = (formOpen ? formType : activeType) === 'income' ? 'income' : 'expense';

  const counts = useMemo(
    () => ({
      expense: categories.filter((c) => c.type === 'expense').length,
      income: categories.filter((c) => c.type === 'income').length,
    }),
    [categories]
  );

  const filtered = useMemo(
    () =>
      categories
        .filter((c) => c.type === activeType)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [categories, activeType]
  );

  const startCreate = () => {
    setEditing(null);
    setName('');
    setIcon(activeType === 'income' ? 'Briefcase' : 'FileText');
    setFormOpen(true);
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const handleSave = async () => {
    const clean = name.trim();
    if (!clean) {
      Alert.alert('Título requerido', 'Escribe un título para la categoría.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await editCategory(editing.id, { name: clean, icon });
      } else {
        await addCategory({ name: clean, type: activeType, icon });
      }
      closeForm();
    } catch (err) {
      Alert.alert(
        'No se pudo guardar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.'
      );
    } finally {
      setSaving(false);
    }
  };

  const runDelete = async (cat: Category) => {
    setSaving(true);
    try {
      await removeCategory(cat.id);
      closeForm();
    } catch (err) {
      Alert.alert(
        'No se pudo eliminar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = async () => {
    if (!editing) return;
    const cat = editing;
    try {
      const usage = await getCategoryUsage(cat.id);
      const parts: string[] = [];
      if (usage.transactions > 0) {
        parts.push(
          `${usage.transactions} ${usage.transactions === 1 ? 'movimiento' : 'movimientos'}`
        );
      }
      if (usage.templates > 0) {
        parts.push(`${usage.templates} ${usage.templates === 1 ? 'plantilla' : 'plantillas'}`);
      }
      const detail =
        parts.length > 0
          ? `Esta categoría se usa en ${parts.join(' y ')}. Se conservarán, pero quedarán como «Sin categoría». Los montos y saldos no cambian.`
          : 'Ningún movimiento ni plantilla la usa.';
      Alert.alert(`Eliminar "${cat.name}"`, detail, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void runDelete(cat);
          },
        },
      ]);
    } catch (err) {
      Alert.alert(
        'No se pudo eliminar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.'
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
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
            <View style={styles.headerText}>
              <Text style={[styles.kicker, { color: colors.brass }]}>CATÁLOGO</Text>
              <Text style={[styles.title, { color: colors.ink }]}>Categorías</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { borderColor: colors.borderStrong, backgroundColor: colors.bg },
              ]}
              onPress={onClose}
              accessibilityLabel="Cerrar categorías"
            >
              <X size={18} color={colors.ink} />
            </TouchableOpacity>
          </View>

          <ScrollView
            key={openCount}
            ref={scrollRef}
            style={styles.sheetScroll}
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            {!formOpen ? (
              <>
                <View style={styles.tabsRow}>
                  <Chip
                    label={`Gastos (${counts.expense})`}
                    selected={activeType === 'expense'}
                    onPress={() => setActiveType('expense')}
                    colors={colors}
                  />
                  <Chip
                    label={`Ingresos (${counts.income})`}
                    selected={activeType === 'income'}
                    onPress={() => setActiveType('income')}
                    colors={colors}
                  />
                </View>

                <PaperCard colors={colors} accentTone={accentTone}>
                  <SectionHeader
                    title={
                      activeType === 'income'
                        ? 'Categorías de ingreso'
                        : 'Categorías de gasto'
                    }
                    subtitle="Toca una categoría para editar su título o icono"
                    colors={colors}
                    accentTone={accentTone}
                  />
                  {filtered.length === 0 ? (
                    <Text style={[styles.emptyText, { color: colors.muted }]}>
                      Aún no hay categorías de {activeType === 'income' ? 'ingreso' : 'gasto'}.
                      Crea la primera con el botón de abajo.
                    </Text>
                  ) : (
                    filtered.map((cat, idx) => (
                      <LedgerRow
                        key={cat.id}
                        title={cat.name}
                        subtitle="Toca para editar"
                        colors={colors}
                        striped={idx % 2 === 1}
                        last={idx === filtered.length - 1}
                        leading={
                          <InkTile colors={colors} tone={accentTone} size={34}>
                            <CategoryGlyph name={cat.icon} color={tone} size={16} />
                          </InkTile>
                        }
                        right={<ChevronRight size={16} color={colors.muted} />}
                        onPress={() => startEdit(cat)}
                      />
                    ))
                  )}
                </PaperCard>

                <InkButton
                  label={`Nueva categoría de ${activeType === 'income' ? 'ingreso' : 'gasto'}`}
                  onPress={startCreate}
                  colors={colors}
                  variant="primary"
                />
              </>
            ) : (
              <>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={closeForm}
                  style={styles.backRow}
                >
                  <ChevronLeft size={16} color={colors.ink} />
                  <Text style={[styles.backText, { color: colors.ink }]}>
                    Volver a la lista
                  </Text>
                </TouchableOpacity>

                <PaperCard colors={colors} accentTone={accentTone}>
                  <SectionHeader
                    title={editing ? 'Editar categoría' : 'Nueva categoría'}
                    subtitle={
                      formType === 'income'
                        ? 'Ingreso · el tipo no se cambia al editar'
                        : 'Gasto · el tipo no se cambia al editar'
                    }
                    colors={colors}
                    accentTone={accentTone}
                  />

                  <View style={styles.formInner}>
                    <Text style={[styles.fieldLabel, { color: colors.muted }]}>TÍTULO</Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Ej. Mascotas, Freelance..."
                      placeholderTextColor={colors.muted}
                      maxLength={40}
                      style={[
                        styles.input,
                        {
                          color: colors.ink,
                          borderColor: colors.borderStrong,
                          backgroundColor: colors.bg,
                        },
                      ]}
                    />

                    <View style={styles.iconHeaderRow}>
                      <Text style={[styles.fieldLabel, { color: colors.muted }]}>ICONO</Text>
                      <View style={styles.previewRow}>
                        <Text style={[styles.previewLabel, { color: colors.muted }]}>
                          Vista previa
                        </Text>
                        <InkTile colors={colors} tone={accentTone} size={44}>
                          <CategoryGlyph name={icon} color={tone} size={22} />
                        </InkTile>
                      </View>
                    </View>

                    <View style={styles.iconGrid}>
                      {CATEGORY_ICON_NAMES.map((iconName) => {
                        const selected = icon === iconName;
                        return (
                          <TouchableOpacity
                            key={iconName}
                            activeOpacity={0.7}
                            onPress={() => setIcon(iconName)}
                            accessibilityLabel={`Icono ${iconName}`}
                            style={[
                              styles.iconCell,
                              {
                                backgroundColor: selected ? toneBg : colors.bg,
                                borderColor: selected ? tone : colors.rule,
                                borderBottomWidth: selected ? 2.5 : 1,
                              },
                            ]}
                          >
                            <CategoryGlyph
                              name={iconName}
                              color={selected ? tone : colors.inkSoft}
                              size={19}
                            />
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <InkButton
                      label={
                        saving
                          ? 'Guardando…'
                          : editing
                            ? 'Guardar cambios'
                            : 'Crear categoría'
                      }
                      onPress={() => {
                        void handleSave();
                      }}
                      colors={colors}
                      disabled={saving || !name.trim()}
                      style={styles.saveBtn}
                    />

                    {editing ? (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        disabled={saving}
                        onPress={() => {
                          void handleDeletePress();
                        }}
                        style={[
                          styles.deleteBtn,
                          {
                            borderColor: colors.expense,
                            backgroundColor: colors.expenseBg,
                            opacity: saving ? 0.45 : 1,
                          },
                        ]}
                      >
                        <Trash2 size={15} color={colors.expense} />
                        <Text style={[styles.deleteText, { color: colors.expense }]}>
                          ELIMINAR CATEGORÍA
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </PaperCard>
              </>
            )}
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
    maxHeight: '90%',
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
  headerText: {
    flex: 1,
    paddingRight: 12,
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
  scroll: {
    padding: 18,
    paddingBottom: 34,
    gap: 16,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  emptyText: {
    fontFamily: TYPO.serif,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 19,
    padding: 16,
    textAlign: 'center',
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  backText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    fontWeight: '600',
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
  input: {
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontFamily: TYPO.sans,
    fontSize: 15,
  },
  iconHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 8,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: -4,
  },
  previewLabel: {
    fontFamily: TYPO.serif,
    fontSize: 12,
    fontStyle: 'italic',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconCell: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    marginTop: 22,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderRadius: RADIUS.sm,
  },
  deleteText: {
    fontFamily: TYPO.sans,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
});
