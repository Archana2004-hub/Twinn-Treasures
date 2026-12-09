import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Switch,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { BrandLogo } from '../../components/BrandLogo';
import { CARD_SHADOW, COLORS } from '../../theme/theme';
import { StoreSettings } from '../../types';

export function AdminAccountScreen() {
  const { user, signOut } = useAuth();
  const [waEnabled, setWaEnabled] = useState(true);
  const [waNumber, setWaNumber] = useState('9788389197');
  const [savingWa, setSavingWa] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const res = await apiClient.get<{ settings: StoreSettings }>('/settings');
      if (res.data?.settings) {
        setWaEnabled(res.data.settings.whatsappEnabled);
        setWaNumber(res.data.settings.whatsappDisplay || '9788389197');
      }
    } catch {
      // keep defaults
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const toggleWhatsApp = async (nextVal: boolean) => {
    try {
      setSavingWa(true);
      setWaEnabled(nextVal);
      const res = await apiClient.put<{ settings: StoreSettings }>(
        '/settings/whatsapp',
        { whatsappEnabled: nextVal }
      );
      setWaEnabled(res.data.settings.whatsappEnabled);
    } catch (err) {
      setWaEnabled(!nextVal);
      Alert.alert('Update Failed', extractErrorMessage(err));
    } finally {
      setSavingWa(false);
    }
  };

  const saveNumber = async () => {
    if (!waNumber.trim()) {
      Alert.alert('Invalid Number', 'Enter a 10-digit WhatsApp number.');
      return;
    }
    try {
      setSavingWa(true);
      const res = await apiClient.put<{ settings: StoreSettings }>(
        '/settings/whatsapp',
        { whatsappNumber: waNumber.trim(), whatsappEnabled: waEnabled }
      );
      setWaNumber(res.data.settings.whatsappDisplay);
      Alert.alert('Saved', `WhatsApp number updated to ${res.data.settings.whatsappDisplay}.`);
    } catch (err) {
      Alert.alert('Save Failed', extractErrorMessage(err));
    } finally {
      setSavingWa(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.logoWrap}>
          <BrandLogo size="lg" />
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Ionicons name="shield-checkmark" size={20} color={COLORS.primaryDark} />
            <Text style={styles.roleText}>Restricted Store Administrator</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.waHeaderRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.row}>
                <Ionicons name="logo-whatsapp" size={20} color="#16A34A" />
                <Text style={styles.waTitle}>WhatsApp Support</Text>
              </View>
              <Text style={styles.waSub}>
                {waEnabled
                  ? 'Available — Customers can open WhatsApp chat'
                  : 'Not Available — WhatsApp will not open for customers'}
              </Text>
            </View>
            <Switch
              value={waEnabled}
              disabled={savingWa}
              onValueChange={toggleWhatsApp}
              trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
              thumbColor={waEnabled ? '#16A34A' : '#64748B'}
            />
          </View>

          <Text style={styles.label}>Store WhatsApp Number</Text>
          <View style={styles.numRow}>
            <TextInput
              style={styles.numInput}
              value={waNumber}
              onChangeText={setWaNumber}
              keyboardType="phone-pad"
              placeholder="9788389197"
            />
            <TouchableOpacity
              style={styles.saveNumBtn}
              onPress={saveNumber}
              disabled={savingWa}
            >
              {savingWa ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveNumText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out of Admin Portal</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    gap: 16,
  },
  logoWrap: {
    alignItems: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 8,
    ...CARD_SHADOW,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
  email: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  waHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  waTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  waSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  numRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  numInput: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  saveNumBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  saveNumText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: COLORS.danger,
    borderRadius: 999,
    paddingVertical: 14,
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: '800',
    fontSize: 14,
  },
});
