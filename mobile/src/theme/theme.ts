export const COLORS = {
  primary: '#C85A6E',       // Satin Rose
  primaryDark: '#5A2D14',   // Warm Espresso (matches Twinn Treasures splash & logo)
  primaryLight: '#FDECEF',  // Soft Petal Blush
  blushBg: '#F9E3E0',       // Header Blush
  accentGold: '#C9A063',    // Champagne Gold
  accentGoldBg: '#FDF3E1',
  roseAccent: '#E8A7B3',
  background: '#FFF9F4',    // Warm Parchment Ivory
  surface: '#FFFFFF',
  inputBg: '#FCF5F2',
  border: '#F2E0D9',
  text: '#3F1F10',
  textSecondary: '#7B5445',
  textMuted: '#AC8B7E',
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
  shadowColor: '#8B4A32',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.08,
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
