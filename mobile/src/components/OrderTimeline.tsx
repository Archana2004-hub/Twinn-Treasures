import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ACTIVE_TRACKING_STEPS, COLORS } from '../theme/theme';
import { OrderStatus, StatusHistoryEntry } from '../types';

interface OrderTimelineProps {
  currentStatus: OrderStatus;
  statusHistory: StatusHistoryEntry[];
}

export function OrderTimeline({ currentStatus, statusHistory }: OrderTimelineProps) {
  if (currentStatus === 'Cancelled') {
    const cancelledEntry = [...statusHistory]
      .reverse()
      .find((entry) => entry.status === 'Cancelled');
    return (
      <View style={styles.cancelledBox}>
        <Ionicons name="close-circle" size={22} color={COLORS.danger} />
        <View style={{ flex: 1 }}>
          <Text style={styles.cancelledTitle}>Order Cancelled</Text>
          <Text style={styles.cancelledSub}>
            {cancelledEntry?.note || 'This order has been cancelled.'}
          </Text>
        </View>
      </View>
    );
  }

  const currentIdx = ACTIVE_TRACKING_STEPS.indexOf(
    currentStatus as (typeof ACTIVE_TRACKING_STEPS)[number]
  );

  return (
    <View style={styles.container}>
      {ACTIVE_TRACKING_STEPS.map((step, index) => {
        const completed = index <= currentIdx;
        const isCurrent = index === currentIdx;
        const entry = [...statusHistory].reverse().find((h) => h.status === step);
        const isLast = index === ACTIVE_TRACKING_STEPS.length - 1;

        return (
          <View key={step} style={styles.stepRow}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  completed ? styles.dotCompleted : styles.dotPending,
                  isCurrent && styles.dotCurrent,
                ]}
              >
                {completed ? (
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                ) : null}
              </View>
              {!isLast ? (
                <View
                  style={[
                    styles.line,
                    index < currentIdx ? styles.lineCompleted : styles.linePending,
                  ]}
                />
              ) : null}
            </View>

            <View style={styles.stepContent}>
              <Text
                style={[
                  styles.stepTitle,
                  completed ? styles.stepTitleActive : styles.stepTitlePending,
                ]}
              >
                {step}
              </Text>
              {entry ? (
                <Text style={styles.stepMeta}>
                  {entry.note} • {new Date(entry.timestamp).toLocaleString()}
                </Text>
              ) : (
                <Text style={styles.stepMetaPending}>Pending</Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 6,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rail: {
    width: 28,
    alignItems: 'center',
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    backgroundColor: COLORS.primary,
  },
  dotCurrent: {
    borderWidth: 3,
    borderColor: COLORS.primaryLight,
  },
  dotPending: {
    backgroundColor: COLORS.border,
  },
  line: {
    width: 2,
    height: 30,
  },
  lineCompleted: {
    backgroundColor: COLORS.primary,
  },
  linePending: {
    backgroundColor: COLORS.border,
  },
  stepContent: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 14,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  stepTitleActive: {
    color: COLORS.text,
  },
  stepTitlePending: {
    color: COLORS.textMuted,
  },
  stepMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  stepMetaPending: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 12,
    padding: 12,
  },
  cancelledTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.danger,
  },
  cancelledSub: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 2,
  },
});
