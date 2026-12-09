import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCart } from '../../context/CartContext';
import { COLORS } from '../../theme/theme';
import { CartItem } from '../../types';

export type CartStackParamList = {
  CartHome: undefined;
  Checkout: undefined;
};

type Props = NativeStackScreenProps<CartStackParamList, 'CartHome'>;

export function CartScreen({ navigation }: Props) {
  const { cart, loading, refreshCart, updateQuantity, removeFromCart } = useCart();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleQtyChange = async (item: CartItem, nextQty: number) => {
    try {
      setBusyId(item._id);
      await updateQuantity(item._id, nextQty);
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = (item: CartItem) => {
    Alert.alert('Remove Item', `Remove ${item.product.name} from cart?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            setBusyId(item._id);
            await removeFromCart(item._id);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Unable to remove');
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: CartItem }) => {
    const busy = busyId === item._id;
    const variantLabel = [
      item.selectedOption,
      item.selectedSize && item.selectedSize !== 'Standard' ? item.selectedSize : '',
    ]
      .filter(Boolean)
      .join(' • ');

    return (
      <View style={styles.card}>
        <Image source={{ uri: item.product.imageUrl }} style={styles.thumb} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>
            {item.product.name}
          </Text>
          {variantLabel ? (
            <Text style={styles.variantText}>{variantLabel}</Text>
          ) : null}
          {item.customNote ? (
            <Text style={styles.noteText} numberOfLines={2}>
              Note: {item.customNote}
            </Text>
          ) : null}
          <Text style={styles.unitPrice}>₹{item.unitPrice.toFixed(2)} each</Text>

          <View style={styles.controlsRow}>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                disabled={busy}
                onPress={() => handleQtyChange(item, item.quantity - 1)}
              >
                <Ionicons name="remove" size={16} color={COLORS.text} />
              </TouchableOpacity>
              {busy ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.qty}>{item.quantity}</Text>
              )}
              <TouchableOpacity
                style={styles.stepBtn}
                disabled={busy}
                onPress={() => handleQtyChange(item, item.quantity + 1)}
              >
                <Ionicons name="add" size={16} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.lineTotal}>₹{item.lineTotal.toFixed(2)}</Text>

            <TouchableOpacity onPress={() => handleRemove(item)} disabled={busy}>
              <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Gift Bag</Text>
        <View style={styles.countPill}>
          <Text style={styles.count}>{cart.totalItems} item(s)</Text>
        </View>
      </View>

      {loading && cart.items.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={cart.items}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onRefresh={refreshCart}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="cart-outline" size={56} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Your gift cart is empty</Text>
              <Text style={styles.emptySub}>
                Explore bouquets, custom cards, and photo frames in the Shop tab.
              </Text>
            </View>
          }
        />
      )}

      {cart.items.length > 0 ? (
        <View style={styles.summaryBar}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>₹{cart.subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Payment</Text>
            <Text style={styles.codTag}>Cash on Delivery (COD)</Text>
          </View>
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={() => navigation.navigate('Checkout')}
          >
            <Text style={styles.checkoutText}>
              Proceed to COD Checkout (₹{cart.subtotal.toFixed(2)})
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}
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
    paddingVertical: 14,
    backgroundColor: COLORS.blushBg,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  countPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  count: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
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
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: COLORS.inputBg,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  variantText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  noteText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  unitPrice: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  qty: {
    minWidth: 24,
    textAlign: 'center',
    fontWeight: '800',
    color: COLORS.text,
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 80,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  summaryBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 16,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  codTag: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryDark,
    borderRadius: 999,
    paddingVertical: 14,
    marginTop: 4,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
