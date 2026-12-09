import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { getSocket } from '../../services/socket';
import { OrderTimeline } from '../../components/OrderTimeline';
import { StatusBadge } from '../../components/StatusBadge';
import { SupportCard } from '../../components/SupportBar';
import { COLORS } from '../../theme/theme';
import { Order } from '../../types';
import { OrdersStackParamList } from './OrdersScreen';

type Props = NativeStackScreenProps<OrdersStackParamList, 'OrderTracking'>;

export function OrderTrackingScreen({ route }: Props) {
  const [order, setOrder] = useState<Order>(route.params.order);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onUpdate = (payload: { order: Order }) => {
      if (payload?.order?._id === order._id) {
        setOrder(payload.order);
      }
    };

    socket.on('order:updated', onUpdate);
    return () => {
      socket.off('order:updated', onUpdate);
    };
  }, [order._id]);

  const canCancel = ['Order Placed', 'Order Confirmed'].includes(order.status);

  const handleCancel = () => {
    Alert.alert('Cancel Order', 'Cancel this gift order?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            setCancelling(true);
            const res = await apiClient.patch<{ order: Order }>(
              `/orders/${order._id}/cancel`,
              { reason: 'Cancelled by customer from app' }
            );
            setOrder(res.data.order);
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err, 'Could not cancel order'));
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.orderNum}>{order.orderNumber}</Text>
            <StatusBadge status={order.status} />
          </View>
          <Text style={styles.total}>₹{order.totalAmount.toFixed(2)} • Cash on Delivery</Text>
          <Text style={styles.meta}>
            Placed on {new Date(order.createdAt).toLocaleString()}
          </Text>
          {order.requestedDeliveryDate ? (
            <View style={styles.reqDatePill}>
              <Text style={styles.reqDateText}>
                Requested Delivery Date: {order.requestedDeliveryDate}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Live Delivery Status</Text>
          <OrderTimeline
            currentStatus={order.status}
            statusHistory={order.statusHistory}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Gift Items</Text>
          {order.items.map((item, idx) => {
            const varLabel = [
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
                  {varLabel ? <Text style={styles.varLabel}>{varLabel}</Text> : null}
                  {item.customNote ? (
                    <Text style={styles.customNote}>Note: {item.customNote}</Text>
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
            <View style={styles.giftMsgBox}>
              <Text style={styles.giftMsgLabel}>Gift Card Message:</Text>
              <Text style={styles.giftMsgText}>{order.giftMessage}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <Text style={styles.addrText}>
            {order.shippingAddress.fullName} ({order.shippingAddress.phone})
          </Text>
          <Text style={styles.addrSub}>
            {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
            {order.shippingAddress.state} - {order.shippingAddress.postalCode}
          </Text>
        </View>

        {canCancel ? (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancel}
            disabled={cancelling}
          >
            {cancelling ? (
              <ActivityIndicator color={COLORS.danger} />
            ) : (
              <Text style={styles.cancelText}>Cancel Order</Text>
            )}
          </TouchableOpacity>
        ) : null}

        <SupportCard
          whatsappMessage={`Hello Twinn Treasures, I am checking on my order ${order.orderNumber} (${order.status}).`}
        />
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
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reqDatePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accentGoldBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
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
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inputBg,
  },
  thumb: {
    width: 52,
    height: 52,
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
  giftMsgBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    padding: 10,
    marginTop: 4,
  },
  giftMsgLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  giftMsgText: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: 2,
  },
  addrText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  addrSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  cancelBtn: {
    borderWidth: 1.5,
    borderColor: COLORS.danger,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.danger,
    fontWeight: '800',
    fontSize: 14,
  },
});
