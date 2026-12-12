import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { COLORS } from '../../theme/theme';
import { Product } from '../../types';

export type AdminProductsStackParamList = {
  AdminProductsList: undefined;
  AdminProductForm: { product?: Product } | undefined;
  AdminBanners: undefined;
  AdminCategories: undefined;
};

type Props = NativeStackScreenProps<AdminProductsStackParamList, 'AdminProductsList'>;

export function AdminProductsScreen({ navigation }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await apiClient.get<{ products: Product[] }>('/products', {
        params: {
          includeUnavailable: 'true',
          q: search.trim() || undefined,
          limit: 100,
        },
      });
      setProducts(res.data.products || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  const toggleAvailability = async (product: Product, nextVal: boolean) => {
    try {
      const res = await apiClient.patch<{ product: Product }>(
        `/products/${product._id}/availability`,
        { isAvailable: nextVal }
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.data.product : p))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  // Toggle all variants sharing an option (e.g. Red Rose, White Rose, Yellow Rose)
  const toggleOptionGroup = async (
    product: Product,
    optionName: string,
    nextAvailable: boolean
  ) => {
    try {
      const nextVariants = product.variants.map((v) =>
        (v.option || '').trim() === optionName
          ? { ...v, isAvailable: nextAvailable }
          : v
      );
      const res = await apiClient.put<{ product: Product }>(
        `/products/${product._id}`,
        {
          hasVariants: true,
          variants: nextVariants,
        }
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.data.product : p))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const adjustStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      const res = await apiClient.patch<{ product: Product }>(
        `/products/${product._id}/availability`,
        { stock: nextStock }
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.data.product : p))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const confirmDelete = (product: Product) => {
    Alert.alert('Delete Item', `Permanently delete "${product.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/products/${product._id}`);
            setProducts((prev) => prev.filter((p) => p._id !== product._id));
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Product }) => {
    const uniqueOptions = item.hasVariants
      ? Array.from(
          new Set(
            (item.variants || [])
              .map((v) => (v.option || '').trim())
              .filter(Boolean)
          )
        )
      : [];

    const isBouquet = Boolean(item.bouquetConfig?.enabled);
    const isHamper = Boolean(item.hamperConfig?.enabled);
    const isConfigurable = item.hasVariants || isBouquet || isHamper;

    const showQuickOptionToggles =
      uniqueOptions.length > 1 ||
      (uniqueOptions.length === 1 && uniqueOptions[0] !== 'Standard Frame');

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
          <View style={{ flex: 1 }}>
            <Text style={styles.catLabel}>{item.category}</Text>
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={styles.price}>
              {isConfigurable ? `From ₹${item.price.toFixed(2)}` : `₹${item.price.toFixed(2)}`}
            </Text>
          </View>
          <View style={styles.switchWrap}>
            <Text style={styles.availLabel}>
              {item.isAvailable ? 'Available' : 'Hidden'}
            </Text>
            <Switch
              value={item.isAvailable}
              onValueChange={(val) => toggleAvailability(item, val)}
              trackColor={{ false: '#CBD5E1', true: '#F9A8D4' }}
              thumbColor={item.isAvailable ? COLORS.primary : '#64748B'}
            />
          </View>
        </View>

        {isBouquet && item.bouquetConfig ? (
          <View style={styles.optionToggleWrap}>
            <Text style={styles.optionHeader}>
              Bouquet Config: {item.bouquetConfig.types.map((t) => `${t.name} ₹${t.perRosePrice}/rose`).join(' • ')}
            </Text>
          </View>
        ) : null}

        {isHamper && item.hamperConfig ? (
          <View style={styles.optionToggleWrap}>
            <Text style={styles.optionHeader}>
              Hamper Checklist: {item.hamperConfig.groups.map((g) => `${g.name} (${g.items.length} items)`).join(' • ')}
            </Text>
          </View>
        ) : null}

        {showQuickOptionToggles ? (
          <View style={styles.optionToggleWrap}>
            <Text style={styles.optionHeader}>Option Availability:</Text>
            <View style={styles.optionPillRow}>
              {uniqueOptions.map((opt) => {
                const isOptOn = item.variants.some(
                  (v) => (v.option || '').trim() === opt && v.isAvailable !== false
                );
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.optPill,
                      isOptOn ? styles.optPillOn : styles.optPillOff,
                    ]}
                    onPress={() => toggleOptionGroup(item, opt, !isOptOn)}
                  >
                    <Ionicons
                      name={isOptOn ? 'checkmark-circle' : 'close-circle'}
                      size={14}
                      color={isOptOn ? COLORS.success : COLORS.danger}
                    />
                    <Text
                      style={[
                        styles.optPillText,
                        { color: isOptOn ? COLORS.success : COLORS.danger },
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.bottomRow}>
          <View style={styles.stockCtrl}>
            <Text style={styles.stockLabel}>Stock:</Text>
            <TouchableOpacity
              style={styles.stockBtn}
              onPress={() => adjustStock(item, -1)}
            >
              <Ionicons name="remove" size={15} color={COLORS.text} />
            </TouchableOpacity>
            <Text
              style={[
                styles.stockVal,
                item.stock <= 5 && { color: COLORS.danger },
              ]}
            >
              {item.stock}
            </Text>
            <TouchableOpacity
              style={styles.stockBtn}
              onPress={() => adjustStock(item, 1)}
            >
              <Ionicons name="add" size={15} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.actionBtns}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => navigation.navigate('AdminProductForm', { product: item })}
            >
              <Ionicons name="create-outline" size={16} color={COLORS.primaryDark} />
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => confirmDelete(item)}
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Gift Catalog</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AdminProductForm')}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add Item</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickToolbar}>
        <TouchableOpacity
          style={[styles.slidesBtn, { flex: 1, justifyContent: 'center' }]}
          onPress={() => navigation.navigate('AdminCategories')}
        >
          <Ionicons name="pricetags-outline" size={16} color={COLORS.primaryDark} />
          <Text style={styles.slidesBtnText}>Categories</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.slidesBtn, { flex: 1, justifyContent: 'center' }]}
          onPress={() => navigation.navigate('AdminBanners')}
        >
          <Ionicons name="images-outline" size={16} color={COLORS.primaryDark} />
          <Text style={styles.slidesBtnText}>Home Slides</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search bouquets, cards, frames..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadProducts();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No items found. Tap "Add Item" to add one.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  slidesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  slidesBtnText: {
    color: COLORS.primaryDark,
    fontWeight: '800',
    fontSize: 13,
  },
  quickToolbar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumb: {
    width: 62,
    height: 62,
    borderRadius: 12,
    backgroundColor: COLORS.inputBg,
  },
  catLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  price: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  switchWrap: {
    alignItems: 'center',
  },
  availLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  optionToggleWrap: {
    borderTopWidth: 1,
    borderTopColor: COLORS.inputBg,
    paddingTop: 8,
    gap: 6,
  },
  optionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  optionPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  optPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  optPillOn: {
    backgroundColor: COLORS.successBg,
  },
  optPillOff: {
    backgroundColor: COLORS.dangerBg,
  },
  optPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.inputBg,
    paddingTop: 8,
  },
  stockCtrl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stockLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stockBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockVal: {
    minWidth: 24,
    textAlign: 'center',
    fontWeight: '800',
    color: COLORS.text,
  },
  actionBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  editText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  deleteBtn: {
    backgroundColor: COLORS.dangerBg,
    padding: 7,
    borderRadius: 8,
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
});
