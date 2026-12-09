import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { CARD_SHADOW, COLORS } from '../../theme/theme';
import { Order } from '../../types';
import { CartStackParamList } from './CartScreen';

type Props = NativeStackScreenProps<CartStackParamList, 'Checkout'>;

interface DateOption {
  label: string;
  subLabel: string;
  value: string;
}

function buildUpcomingDates(days = 10): DateOption[] {
  const result: DateOption[] = [];
  const base = new Date();
  for (let i = 0; i < days; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);

    const dayNum = String(d.getDate()).padStart(2, '0');
    const monthShort = d.toLocaleString('en-US', { month: 'short' });
    const weekdayShort = d.toLocaleString('en-US', { weekday: 'short' });
    const fullVal = `${dayNum} ${monthShort} ${d.getFullYear()}`;

    let label = weekdayShort;
    if (i === 0) label = 'Today';
    else if (i === 1) label = 'Tomorrow';

    result.push({
      label,
      subLabel: `${dayNum} ${monthShort}`,
      value: fullVal,
    });
  }
  return result;
}

export function CheckoutScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();

  const upcomingDates = useMemo(() => buildUpcomingDates(10), []);

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState(user?.address?.street || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [stateVal, setStateVal] = useState(user?.address?.state || '');
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '');
  const [notes, setNotes] = useState(user?.address?.landmark || '');
  const [giftMessage, setGiftMessage] = useState('');

  const [selectedPresetDate, setSelectedPresetDate] = useState<string>(
    upcomingDates[1]?.value || upcomingDates[0]?.value || ''
  );
  const [isCustomDate, setIsCustomDate] = useState(false);
  const [customDateText, setCustomDateText] = useState('');
  const [placing, setPlacing] = useState(false);

  const effectiveDeliveryDate = isCustomDate
    ? customDateText.trim()
    : selectedPresetDate;

  const handlePlaceOrder = async () => {
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !street.trim() ||
      !city.trim() ||
      !stateVal.trim() ||
      !postalCode.trim()
    ) {
      Alert.alert('Missing Details', 'Please complete all required delivery address fields.');
      return;
    }

    if (!effectiveDeliveryDate) {
      Alert.alert(
        'Delivery Date Needed',
        'Please select or enter the date you want your gift delivered.'
      );
      return;
    }

    try {
      setPlacing(true);
      const res = await apiClient.post<{ order: Order }>('/orders', {
        paymentMethod: 'COD',
        giftMessage: giftMessage.trim(),
        requestedDeliveryDate: effectiveDeliveryDate,
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateVal.trim(),
          postalCode: postalCode.trim(),
          notes: notes.trim(),
        },
      });

      await refreshCart();
      Alert.alert(
        'Order Placed!',
        `Order ${res.data.order.orderNumber} placed for ${effectiveDeliveryDate} (Cash on Delivery). Track it in the Orders tab.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.popToTop(),
          },
        ]
      );
    } catch (err) {
      Alert.alert('Checkout Failed', extractErrorMessage(err, 'Could not place order'));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>When Do You Need Delivery? *</Text>
        <View style={styles.card}>
          <Text style={styles.dateHelper}>
            Tap a date below or choose "Other Date" for a future occasion
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateRow}
          >
            {upcomingDates.map((d) => {
              const active = !isCustomDate && selectedPresetDate === d.value;
              return (
                <TouchableOpacity
                  key={d.value}
                  style={[styles.dateChip, active && styles.dateChipActive]}
                  onPress={() => {
                    setIsCustomDate(false);
                    setSelectedPresetDate(d.value);
                  }}
                >
                  <Text
                    style={[
                      styles.dateChipLabel,
                      active && styles.dateChipLabelActive,
                    ]}
                  >
                    {d.label}
                  </Text>
                  <Text
                    style={[
                      styles.dateChipSub,
                      active && styles.dateChipSubActive,
                    ]}
                  >
                    {d.subLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[styles.dateChip, isCustomDate && styles.dateChipActive]}
              onPress={() => setIsCustomDate(true)}
            >
              <Ionicons
                name="calendar-outline"
                size={16}
                color={isCustomDate ? '#FFFFFF' : COLORS.primaryDark}
              />
              <Text
                style={[
                  styles.dateChipSub,
                  isCustomDate && styles.dateChipSubActive,
                ]}
              >
                Other Date
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {isCustomDate ? (
            <TextInput
              style={styles.input}
              value={customDateText}
              onChangeText={setCustomDateText}
              placeholder="Enter preferred date (e.g. 25 Dec 2026 or 25/12/2026)"
              placeholderTextColor={COLORS.textMuted}
            />
          ) : (
            <View style={styles.selectedDatePill}>
              <Ionicons name="calendar" size={16} color={COLORS.primaryDark} />
              <Text style={styles.selectedDateText}>
                Requested Delivery: {selectedPresetDate}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>Delivery Address</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Recipient Full Name *</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Recipient name"
          />

          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="9876543210"
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Street Address *</Text>
          <TextInput
            style={styles.input}
            value={street}
            onChangeText={setStreet}
            placeholder="Door no., Street name"
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>City *</Text>
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="City"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>State *</Text>
              <TextInput
                style={styles.input}
                value={stateVal}
                onChangeText={setStateVal}
                placeholder="State"
              />
            </View>
          </View>

          <Text style={styles.label}>Postal Code *</Text>
          <TextInput
            style={styles.input}
            value={postalCode}
            onChangeText={setPostalCode}
            placeholder="PIN Code"
          />

          <Text style={styles.label}>Delivery Notes (Optional)</Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Landmark, preferred delivery time, etc."
          />
        </View>

        <Text style={styles.sectionTitle}>Gift Card Message (Optional)</Text>
        <View style={styles.card}>
          <TextInput
            style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
            value={giftMessage}
            onChangeText={setGiftMessage}
            placeholder="Write a greeting message to include with your gift..."
            multiline
          />
        </View>

        <Text style={styles.sectionTitle}>Payment Method</Text>
        <View style={styles.codCard}>
          <View style={styles.codHeader}>
            <View style={styles.radioSelected}>
              <View style={styles.radioDot} />
            </View>
            <Ionicons name="cash" size={22} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.codTitle}>Cash on Delivery (COD)</Text>
              <Text style={styles.codSub}>Pay cash when your Twinn Treasures gift arrives</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Order Summary</Text>
        <View style={styles.card}>
          {cart.items.map((item) => {
            const label = [
              item.selectedOption,
              item.selectedSize && item.selectedSize !== 'Standard' ? item.selectedSize : '',
            ]
              .filter(Boolean)
              .join(' • ');
            return (
              <View key={item._id} style={styles.summaryItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryName}>
                    {item.quantity} x {item.product.name}
                  </Text>
                  {label ? <Text style={styles.summaryVar}>{label}</Text> : null}
                </View>
                <Text style={styles.summaryAmt}>₹{item.lineTotal.toFixed(2)}</Text>
              </View>
            );
          })}
          <View style={styles.divider} />
          <View style={styles.summaryItem}>
            <Text style={styles.totalLabel}>Total Payable (COD)</Text>
            <Text style={styles.totalAmt}>₹{cart.subtotal.toFixed(2)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.placeBtn}
          onPress={handlePlaceOrder}
          disabled={placing || cart.items.length === 0}
        >
          {placing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.placeBtnText}>
              Place COD Order (₹{cart.subtotal.toFixed(2)})
            </Text>
          )}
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
  scroll: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
    ...CARD_SHADOW,
  },
  dateHelper: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  dateRow: {
    gap: 8,
    paddingVertical: 4,
  },
  dateChip: {
    minWidth: 74,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dateChipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  dateChipLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  dateChipLabelActive: {
    color: '#FFFFFF',
  },
  dateChipSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dateChipSubActive: {
    color: '#FDECEF',
  },
  selectedDatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  selectedDateText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  codCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    padding: 14,
  },
  codHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radioSelected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  codTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  codSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  summaryName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryVar: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
  },
  summaryAmt: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  totalAmt: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  placeBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  placeBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
