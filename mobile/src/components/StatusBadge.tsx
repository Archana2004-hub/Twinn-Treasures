import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getStatusStyle } from '../theme/theme';

export function StatusBadge({ status }: { status: string }) {
  const { bg, fg } = getStatusStyle(status);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
