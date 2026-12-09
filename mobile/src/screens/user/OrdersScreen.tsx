import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient } from '../../services/apiClient';
import { getSocket } from '../../services/socket';
import { showLocalNotification } from '../../services/notifications';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS } from '../../theme/theme';
import { Order } from '../../types';

export type OrdersStackParamList = {
  OrdersHome: undefined;
  OrderTracking: { order: Order };
};

type Props = NativeStackScreenProps<OrdersStackParamList, 'OrdersHome'>;

export function OrdersScreen({ navigation }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const res = await apiClient.get<{ orders: Order[] }>('/orders/my');
      setOrders(res.data.orders || []);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleUpdated = (payload: { order: Order }) => {
      if (!payload?.order) return;
      setOrders((prev) =>
        prev.map((o) => (o._id === payload.order._id ? payload.order : o))
      );
      showLocalNotification(
        `Order ${payload.order.orderNumber}`,
        `Status updated to: ${payload.order.status}`
      );
    };

    socket.on('order:updated', handleUpdated);
    return () => {
      socket.off('order:updated', handleUpdated);
    };
  }, []);

  const renderOrder = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('OrderTracking', { order: item })}
    >
      <View style={styles.topRow}>
        <Text style={styles.orderNum}>{item.orderNumber}</Text>
        <StatusBadge status={item.status} />
      </View>

      <Text style={styles.meta}>
        {item.items.length} item(s) • Placed {new Date(item.createdAt).toLocaleDateString()}
      </Text>
      {item.requestedDeliveryDate ? (
        <View style={styles.reqDateBadge}>
          <Ionicons name="calendar-outline" size={13} color={COLORS.primaryDark} />
          <Text style={styles.reqDateText}>
            Delivery Date: {item.requestedDeliveryDate}
          </Text>
        </View>
      ) : null}

      <View style={styles.bottomRow}>
        <Text style={styles.total}>₹{item.totalAmount.toFixed(2)} (COD)</Text>
        <View style={styles.trackLink}>
          <Text style={styles.trackText}>Track Order</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Gift Orders</Text>
        <Text style={styles.retentionHint}>
          Delivered orders are kept in history for 7 days
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          renderItem={renderOrder}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadOrders();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="receipt-outline" size={52} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No orders yet</Text>
              <Text style={styles.emptySub}>
                Your Cash on Delivery gift orders will appear here.
              </Text>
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
  retentionHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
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
    padding: 14,
    marginBottom: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reqDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accentGoldBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  reqDateText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  total: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  trackLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  trackText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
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
  },
});
