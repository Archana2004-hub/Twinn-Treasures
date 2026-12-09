import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS } from '../theme/theme';
import {
  fetchStoreWhatsAppSettings,
  openInstagramProfile,
  openWhatsAppChat,
  SHOP_INSTAGRAM_HANDLE,
} from '../services/support';

interface SupportCardProps {
  title?: string;
  subtitle?: string;
  whatsappMessage?: string;
}

export function SupportCard({
  title = 'Connect with Twinn Treasures',
  subtitle = 'Message us on WhatsApp or check our latest handmade creations on Instagram',
  whatsappMessage,
}: SupportCardProps) {
  const [waEnabled, setWaEnabled] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchStoreWhatsAppSettings().then((s) => {
        if (active) setWaEnabled(s.whatsappEnabled);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <View style={styles.card}>
      <View style={styles.textWrap}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>{subtitle}</Text>
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.waBtn, !waEnabled && styles.waBtnDisabled]}
          disabled={!waEnabled}
          onPress={() => openWhatsAppChat(whatsappMessage)}
        >
          <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          <Text style={styles.btnText}>
            {waEnabled ? 'WhatsApp' : 'WhatsApp Offline'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.igBtn}
          onPress={openInstagramProfile}
        >
          <Ionicons name="logo-instagram" size={18} color="#FFFFFF" />
          <Text style={styles.btnText}>@{SHOP_INSTAGRAM_HANDLE}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function SupportFloatingButtons({
  whatsappMessage,
}: {
  whatsappMessage?: string;
}) {
  const [waEnabled, setWaEnabled] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchStoreWhatsAppSettings().then((s) => {
        if (active) setWaEnabled(s.whatsappEnabled);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  if (!waEnabled) {
    return null;
  }

  return (
    <TouchableOpacity
      style={styles.fab}
      activeOpacity={0.85}
      onPress={() => openWhatsAppChat(whatsappMessage)}
    >
      <Ionicons name="logo-whatsapp" size={24} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginTop: 14,
    gap: 10,
  },
  textWrap: {
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  sub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
    borderRadius: 10,
    paddingVertical: 10,
  },
  waBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  igBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#C13584',
    borderRadius: 10,
    paddingVertical: 10,
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 18,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
});
