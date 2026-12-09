import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { StatusBadge } from '../../components/StatusBadge';
import { OrderTimeline } from '../../components/OrderTimeline';
import { COLORS, ORDER_STATUS_LIST } from '../../theme/theme';
import { Order, OrderStatus } from '../../types';
import { AdminOrdersStackParamList } from './AdminOrdersScreen';

type Props = NativeStackScreenProps<AdminOrdersStackParamList, 'AdminOrderDetail'>;

export function AdminOrderDetailScreen({ route }: Props) {
  const [order, setOrder] = useState<Order>(route.params.order);
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const isFinalized = ['Delivered', 'Cancelled'].includes(order.status);

  const applyStatus = async (nextStatus: OrderStatus, defaultNote?: string) => {
    try {
      setUpdating(true);
      const res = await apiClient.patch<{ order: Order }>(
        `/admin/orders/${order._id}/status`,
        {
          status: nextStatus,
          note: note.trim() || defaultNote || `Order marked as ${nextStatus}.`,
        }
      );
      setOrder(res.data.order);
      setNote('');
      Alert.alert('Updated', `Order status is now "${res.data.order.status}".`);
    } catch (err) {
      Alert.alert('Update Failed', extractErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.orderNum}>{order.orderNumber}</Text>
            <StatusBadge status={order.status} />
          </View>
          <Text style={styles.total}>
            ₹{order.totalAmount.toFixed(2)} • Cash on Delivery ({order.paymentStatus})
          </Text>
          <Text style={styles.meta}>
            Customer: {order.shippingAddress.fullName} ({order.shippingAddress.phone})
          </Text>
          <Text style={styles.meta}>
            Address: {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
            {order.shippingAddress.state} - {order.shippingAddress.postalCode}
          </Text>
          {order.requestedDeliveryDate ? (
            <View style={styles.reqDatePill}>
              <Text style={styles.reqDateText}>
                Customer Requested Delivery Date: {order.requestedDeliveryDate}
              </Text>
            </View>
          ) : null}
        </View>

        {!isFinalized ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Quick Order Actions</Text>
            <View style={styles.quickRow}>
              {order.status === 'Order Placed' ? (
                <TouchableOpacity
                  style={[styles.quickBtn, { backgroundColor: COLORS.purple }]}
                  disabled={updating}
                  onPress={() =>
                    applyStatus('Order Confirmed', 'Order accepted by Twinn Treasures.')
                  }
                >
                  <Text style={styles.quickBtnText}>Accept Order</Text>
                </TouchableOpacity>
              ) : null}

              {order.status !== 'Ready for Delivery' &&
              order.status !== 'Out for Delivery' ? (
                <TouchableOpacity
                  style={[styles.quickBtn, { backgroundColor: '#0369A1' }]}
                  disabled={updating}
                  onPress={() =>
                    applyStatus('Ready for Delivery', 'Gift packed and ready for delivery.')
                  }
                >
                  <Text style={styles.quickBtnText}>Ready for Delivery</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[styles.quickBtn, { backgroundColor: COLORS.success }]}
                disabled={updating}
                onPress={() =>
                  applyStatus('Delivered', 'Delivered & COD payment collected.')
                }
              >
                <Text style={styles.quickBtnText}>Mark Delivered</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Status Update Note (Optional)</Text>
            <TextInput
              style={styles.input}
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Bouquet freshly tied and packed..."
            />

            <Text style={styles.label}>All Statuses</Text>
            <View style={styles.statusGrid}>
              {ORDER_STATUS_LIST.map((statusOption) => {
                const current = order.status === statusOption;
                return (
                  <TouchableOpacity
                    key={statusOption}
                    style={[
                      styles.statusChip,
                      current && styles.statusChipCurrent,
                    ]}
                    disabled={updating || current}
                    onPress={() => applyStatus(statusOption)}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        current && styles.statusChipTextCurrent,
                      ]}
                    >
                      {statusOption}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {updating ? <ActivityIndicator color={COLORS.primary} /> : null}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items Ordered</Text>
          {order.items.map((item, idx) => {
            const label = [
              item.selectedOption,
              item.selectedSize && item.selectedSize !== 'Standard' ? item.selectedSize : '',
            ]
              .filter(Boolean)
              .join(' • ');
            return (
              <View key={`${item.product}-${idx}`} style={styles.itemRow}>
                <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {label ? <Text style={styles.varLabel}>{label}</Text> : null}
                  {item.customNote ? (
                    <Text style={styles.customNote}>Custom Note: {item.customNote}</Text>
                  ) : null}
                  <Text style={styles.itemMeta}>
                    {item.quantity} x ₹{item.price.toFixed(2)}
                  </Text>
                </View>
                <Text style={styles.itemTotal}>
                  ₹{(item.price * item.quantity).toFixed(2)}
                </Text>
              </View>
            );
          })}
          {order.giftMessage ? (
            <View style={styles.giftBox}>
              <Text style={styles.giftLabel}>Gift Card Message:</Text>
              <Text style={styles.giftText}>{order.giftMessage}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Status History</Text>
          <OrderTimeline
            currentStatus={order.status}
            statusHistory={order.statusHistory}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  total: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  meta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  reqDatePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accentGoldBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 2,
  },
  reqDateText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  quickBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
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
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusChipCurrent: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  statusChipTextCurrent: {
    color: '#FFFFFF',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inputBg,
  },
  thumb: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  varLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  customNote: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  itemMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  giftBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    padding: 10,
  },
  giftLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  giftText: {
    fontSize: 13,
    color: COLORS.text,
  },
});
