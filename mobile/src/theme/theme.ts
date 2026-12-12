export const COLORS = {
  primary: '#C83E6B',       // Rich Satin Berry Rose
  primaryDark: '#5B1D34',   // Deep Velvet Plum Espresso
  primaryLight: '#FBD8E4',  // Vibrant Petal Blush
  blushBg: '#F8C8D8',       // Rich Boutique Header Pink
  accentGold: '#D1982E',    // Lustrous Champagne Gold
  accentGoldBg: '#FDEFC7',
  roseAccent: '#EC8CA6',
  background: '#FFF1F5',    // Soft Rose-Tinted Canvas
  surface: '#FFFFFF',
  inputBg: '#FDF0F4',
  border: '#F2C6D4',
  text: '#3B1522',
  textSecondary: '#784356',
  textMuted: '#AA7A8B',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  info: '#1D4ED8',
  infoBg: '#DBEAFE',
  purple: '#7E22CE',
  purpleBg: '#F3E8FF',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
};

export const CARD_SHADOW = {
  shadowColor: '#B33B66',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.12,
  shadowRadius: 14,
  elevation: 4,
};

export const ORDER_STATUS_LIST = [
  'Order Placed',
  'Order Confirmed',
  'Preparing / Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export const ACTIVE_TRACKING_STEPS = [
  'Order Placed',
  'Order Confirmed',
  'Preparing / Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
] as const;

export const PRODUCT_CATEGORIES = [
  'All',
  'Flower Bouquets',
  'Cards',
  'Photo Frames',
  'Personalized Gifts',
  'Gift Hampers',
] as const;

export function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toFixed(2)}`;
}

export function getStatusStyle(status: string): { bg: string; fg: string } {
  switch (status) {
    case 'Order Placed':
      return { bg: COLORS.infoBg, fg: COLORS.info };
    case 'Order Confirmed':
      return { bg: COLORS.purpleBg, fg: COLORS.purple };
    case 'Preparing / Processing':
      return { bg: COLORS.warningBg, fg: COLORS.warning };
    case 'Ready for Delivery':
      return { bg: '#E0F2FE', fg: '#0369A1' };
    case 'Out for Delivery':
      return { bg: '#FEF9C3', fg: '#A16207' };
    case 'Delivered':
      return { bg: COLORS.successBg, fg: COLORS.success };
    case 'Cancelled':
      return { bg: COLORS.dangerBg, fg: COLORS.danger };
    default:
      return { bg: COLORS.inputBg, fg: COLORS.textSecondary };
  }
}
