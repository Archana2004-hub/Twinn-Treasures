import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Switch,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { getSocket } from '../../services/socket';
import { showLocalNotification } from '../../services/notifications';
import { BrandLogo } from '../../components/BrandLogo';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS } from '../../theme/theme';
import { AdminStats, Order, StoreSettings } from '../../types';

export function AdminDashboardScreen() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [waEnabled, setWaEnabled] = useState(true);
  const [waDisplay, setWaDisplay] = useState('9788389197');
  const [togglingWa, setTogglingWa] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [ordRes, setRes] = await Promise.all([
        apiClient.get<{ orders: Order[]; stats: AdminStats }>('/admin/orders'),
        apiClient.get<{ settings: StoreSettings }>('/settings'),
      ]);
      setStats(ordRes.data.stats);
      setRecentOrders((ordRes.data.orders || []).slice(0, 6));
      if (setRes.data?.settings) {
        setWaEnabled(setRes.data.settings.whatsappEnabled);
        setWaDisplay(setRes.data.settings.whatsappDisplay || '9788389197');
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleToggleWhatsApp = async (nextVal: boolean) => {
    try {
      setTogglingWa(true);
      setWaEnabled(nextVal);
      const res = await apiClient.put<{ settings: StoreSettings }>(
        '/settings/whatsapp',
        { whatsappEnabled: nextVal }
      );
      setWaEnabled(res.data.settings.whatsappEnabled);
    } catch (err) {
      setWaEnabled(!nextVal);
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setTogglingWa(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onCreated = (payload: { order: Order }) => {
      if (!payload?.order) return;
      showLocalNotification(
        'New Twinn Treasures Order!',
        `${payload.order.orderNumber} • ₹${payload.order.totalAmount.toFixed(2)} (COD)`
      );
      loadDashboard();
    };

    const onUpdated = () => {
      loadDashboard();
    };

    socket.on('order:created', onCreated);
    socket.on('order:updated', onUpdated);
    return () => {
      socket.off('order:created', onCreated);
      socket.off('order:updated', onUpdated);
    };
  }, [loadDashboard]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.header}>
          <BrandLogo size="sm" showTagline={false} />
          <View style={styles.adminPill}>
            <Ionicons name="shield-checkmark" size={14} color={COLORS.primaryDark} />
            <Text style={styles.adminPillText}>Admin</Text>
          </View>
        </View>

        <Text style={styles.title}>Store Overview</Text>

        <View style={styles.waCard}>
          <View style={styles.waLeft}>
            <Ionicons name="logo-whatsapp" size={22} color="#16A34A" />
            <View style={{ flex: 1 }}>
              <Text style={styles.waTitle}>
                WhatsApp ({waDisplay})
              </Text>
              <Text style={styles.waSub}>
                {waEnabled
                  ? 'Available — Customers can chat'
                  : 'Off — WhatsApp blocked for customers'}
              </Text>
            </View>
          </View>
          <Switch
            value={waEnabled}
            disabled={togglingWa}
            onValueChange={handleToggleWhatsApp}
            trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
            thumbColor={waEnabled ? '#16A34A' : '#64748B'}
          />
        </View>

        {loading && !stats ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <>
            <View style={styles.grid}>
              <StatCard
                label="Active Orders"
                value={String(stats?.activeOrders ?? 0)}
                icon="time-outline"
                color={COLORS.info}
              />
              <StatCard
                label="Total Revenue"
                value={`₹${(stats?.totalRevenue ?? 0).toFixed(0)}`}
                icon="cash-outline"
                color={COLORS.success}
              />
              <StatCard
                label="Total Orders"
                value={String(stats?.totalOrders ?? 0)}
                icon="receipt-outline"
                color={COLORS.primary}
              />
              <StatCard
                label="Catalog Items"
                value={String(stats?.totalProducts ?? 0)}
                icon="gift-outline"
                color={COLORS.primaryDark}
              />
              <StatCard
                label="Low Stock"
                value={String(stats?.lowStockProducts ?? 0)}
                icon="alert-circle-outline"
                color={COLORS.warning}
              />
              <StatCard
                label="Out of Stock"
                value={String(stats?.outOfStockProducts ?? 0)}
                icon="close-circle-outline"
                color={COLORS.danger}
              />
            </View>

            <Text style={styles.sectionTitle}>Recent Orders</Text>
            {recentOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No customer orders received yet.</Text>
              </View>
            ) : (
              recentOrders.map((order) => (
                <View key={order._id} style={styles.orderCard}>
                  <View style={styles.orderTop}>
                    <Text style={styles.orderNum}>{order.orderNumber}</Text>
                    <StatusBadge status={order.status} />
                  </View>
                  <Text style={styles.orderCustomer}>
                    {order.shippingAddress.fullName} • {order.shippingAddress.phone}
                  </Text>
                  <Text style={styles.orderTotal}>
                    ₹{order.totalAmount.toFixed(2)} (COD) • {order.items.length} item(s)
                    {order.requestedDeliveryDate
                      ? ` • Need: ${order.requestedDeliveryDate}`
                      : ''}
                  </Text>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  adminPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  waCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    gap: 10,
  },
  waLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  waTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  waSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  center: {
    paddingTop: 60,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    gap: 4,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  orderCustomer: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  orderTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
});
