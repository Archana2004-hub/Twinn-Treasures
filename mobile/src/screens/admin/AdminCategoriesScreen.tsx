import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Switch,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { CARD_SHADOW, COLORS } from '../../theme/theme';
import { Category } from '../../types';

const ICON_OPTIONS: (keyof typeof Ionicons.glyphMap)[] = [
  'gift',
  'rose',
  'mail-open',
  'image',
  'heart',
  'sparkles',
  'flower',
  'ribbon',
  'camera',
  'diamond',
  'star',
  'happy',
  'cafe',
  'bag-handle',
];

export function AdminCategoriesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [icon, setIcon] = useState<string>('gift');
  const [isActive, setIsActive] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiClient.get<{ categories: Category[] }>('/categories', {
        params: { includeInactive: 'true' },
      });
      setCategories(res.data.categories || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories])
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setShortLabel('');
    setIcon('gift');
    setIsActive(true);
  };

  const handleSave = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Validation Error', 'Category name must be at least 2 characters.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        shortLabel: shortLabel.trim() || name.trim().slice(0, 14),
        icon,
        sortOrder: editingId ? undefined : categories.length + 1,
        isActive,
      };

      if (editingId) {
        const res = await apiClient.put<{ category: Category }>(
          `/categories/${editingId}`,
          payload
        );
        setCategories((prev) =>
          prev.map((c) => (c._id === editingId ? res.data.category : c))
        );
        Alert.alert('Updated', 'Category updated successfully.');
      } else {
        const res = await apiClient.post<{ category: Category }>('/categories', payload);
        setCategories((prev) => [...prev, res.data.category]);
        Alert.alert('Added', 'New category added to your store.');
      }
      resetForm();
    } catch (err) {
      Alert.alert('Save Failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat._id);
    setName(cat.name);
    setShortLabel(cat.shortLabel || '');
    setIcon(cat.icon || 'gift');
    setIsActive(cat.isActive !== false);
  };

  const toggleActive = async (cat: Category, nextVal: boolean) => {
    try {
      const res = await apiClient.put<{ category: Category }>(`/categories/${cat._id}`, {
        isActive: nextVal,
      });
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? res.data.category : c))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const confirmDelete = (cat: Category) => {
    Alert.alert('Delete Category', `Delete "${cat.name}" category?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/categories/${cat._id}`);
            setCategories((prev) => prev.filter((c) => c._id !== cat._id));
            if (editingId === cat._id) resetForm();
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={categories}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>
              {editingId ? 'Edit Category' : 'Add New Category'}
            </Text>

            <Text style={styles.label}>Category Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Chocolate Boxes, Neon Lamps, Return Gifts"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Short Tab Label (Optional)</Text>
            <TextInput
              style={styles.input}
              value={shortLabel}
              onChangeText={setShortLabel}
              placeholder="e.g. Chocs / Lamps"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Choose Icon</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.iconRow}
            >
              {ICON_OPTIONS.map((ic) => {
                const active = icon === ic;
                return (
                  <TouchableOpacity
                    key={ic}
                    style={[styles.iconChip, active && styles.iconChipActive]}
                    onPress={() => setIcon(ic)}
                  >
                    <Ionicons
                      name={ic}
                      size={20}
                      color={active ? '#FFFFFF' : COLORS.primaryDark}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Show in Shop</Text>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
                thumbColor={isActive ? COLORS.primary : '#64748B'}
              />
            </View>

            <View style={styles.btnRow}>
              {editingId ? (
                <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={styles.saveBtn}
                disabled={saving}
                onPress={handleSave}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>
                    {editingId ? 'Update Category' : 'Add Category'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.listHeading}>
              Store Categories ({categories.length})
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.catCard}>
            <View style={styles.catIconCircle}>
              <Ionicons
                name={(item.icon as keyof typeof Ionicons.glyphMap) || 'gift'}
                size={20}
                color={COLORS.primaryDark}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.catName}>{item.name}</Text>
              <Text style={styles.catSub}>
                Tab: {item.shortLabel || item.name} •{' '}
                {item.isActive ? 'Visible' : 'Hidden'}
              </Text>
            </View>
            <Switch
              value={item.isActive}
              onValueChange={(val) => toggleActive(item, val)}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={item.isActive ? COLORS.primary : '#64748B'}
            />
            <TouchableOpacity style={styles.iconAction} onPress={() => startEdit(item)}>
              <Ionicons name="create-outline" size={19} color={COLORS.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconAction}
              onPress={() => confirmDelete(item)}
            >
              <Ionicons name="trash-outline" size={19} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
    marginBottom: 8,
    ...CARD_SHADOW,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
  },
  iconRow: { gap: 8, paddingVertical: 4 },
  iconChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontWeight: '700', color: COLORS.textSecondary },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  listHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 10,
  },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  catIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  catSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  iconAction: { padding: 6 },
});
