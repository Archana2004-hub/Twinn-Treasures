import { Alert, Linking } from 'react-native';
import { apiClient } from './apiClient';
import { StoreSettings } from '../types';

export const SHOP_WHATSAPP_NUMBER = '919788389197';
export const SHOP_PHONE_DISPLAY = '9788389197';

// Twinn Treasures Instagram handle & URL
export const SHOP_INSTAGRAM_HANDLE = 'twinn_treasures';
export const SHOP_INSTAGRAM_URL =
  'https://www.instagram.com/twinn_treasures?bqrl=MWoweWRiaWFreXdmbg==';

let cachedSettings: StoreSettings = {
  whatsappEnabled: true,
  whatsappNumber: SHOP_WHATSAPP_NUMBER,
  whatsappDisplay: SHOP_PHONE_DISPLAY,
};

export async function fetchStoreWhatsAppSettings(): Promise<StoreSettings> {
  try {
    const res = await apiClient.get<{ settings: StoreSettings }>('/settings');
    if (res.data?.settings) {
      cachedSettings = res.data.settings;
    }
  } catch {
    // Keep latest cached settings on transient network failure
  }
  return cachedSettings;
}

export async function openWhatsAppChat(customMessage?: string): Promise<void> {
  const latest = await fetchStoreWhatsAppSettings();

  if (!latest.whatsappEnabled || !latest.whatsappNumber?.trim()) {
    Alert.alert(
      'WhatsApp Unavailable',
      'Twinn Treasures WhatsApp support is currently unavailable. Please try again later.'
    );
    return;
  }

  const message =
    customMessage ||
    'Hello Twinn Treasures, I have a question about a custom gift / order.';
  const encoded = encodeURIComponent(message);
  const waUrl = `https://wa.me/${latest.whatsappNumber}?text=${encoded}`;

  try {
    await Linking.openURL(waUrl);
  } catch {
    Alert.alert(
      'WhatsApp Unavailable',
      `Could not open WhatsApp. You can contact us at ${latest.whatsappDisplay || latest.whatsappNumber}.`
    );
  }
}

export async function openInstagramProfile(): Promise<void> {
  try {
    await Linking.openURL(SHOP_INSTAGRAM_URL);
  } catch {
    Alert.alert(
      'Instagram',
      `Follow us on Instagram: @${SHOP_INSTAGRAM_HANDLE}`
    );
  }
}
