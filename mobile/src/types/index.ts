export type UserRole = 'user' | 'admin';

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  landmark?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: Address;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
}

export interface ProductVariant {
  _id?: string;
  option: string;
  size: string;
  price: number;
  stock: number;
  isAvailable: boolean;
}

export interface BouquetTypeConfig {
  _id?: string;
  name: string;
  perRosePrice: number;
  photoExtraPrice: number;
  chocolateExtraPrice: number;
  customBasePrice: number;
  minRoses: number;
  maxRoses: number;
  isAvailable: boolean;
}

export interface BouquetColorConfig {
  _id?: string;
  name: string;
  isAvailable: boolean;
}

export interface CustomAddonItem {
  _id?: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export interface BouquetConfig {
  enabled: boolean;
  types: BouquetTypeConfig[];
  colors: BouquetColorConfig[];
  customItems: CustomAddonItem[];
}

export interface HamperGroupConfig {
  _id?: string;
  name: string;
  basePrice: number;
  customExtraPrice: number;
  isAvailable: boolean;
  items: CustomAddonItem[];
}

export interface HamperConfig {
  enabled: boolean;
  allowCustomOption: boolean;
  groups: HamperGroupConfig[];
}

export interface BuilderAddonSnapshot {
  name: string;
  price: number;
  quantity?: number;
}

export interface BuilderConfigSelection {
  mode: 'bouquet' | 'hamper';
  bouquetType?: string;
  bouquetStyle?: string;
  roseColor?: string;
  roseCount?: number;
  colorQuantities?: { name: string; quantity: number }[];
  hamperGroup?: string;
  isCustomized?: boolean;
  selectedAddons?: BuilderAddonSnapshot[];
}

export interface Category {
  _id: string;
  name: string;
  shortLabel: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductGalleryImage {
  _id?: string;
  url: string;
  publicId?: string;
  optionTag?: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  packInfo: string;
  isCustomizable: boolean;
  hasVariants: boolean;
  variants: ProductVariant[];
  bouquetConfig?: BouquetConfig;
  hamperConfig?: HamperConfig;
  imageUrl: string;
  imagePublicId?: string;
  images?: ProductGalleryImage[];
  stock: number;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  _id: string;
  product: Product;
  variantId?: string | null;
  selectedOption?: string;
  selectedSize?: string;
  customNote?: string;
  builderConfig?: BuilderConfigSelection;
  unitPrice: number;
  availableStock: number;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
  totalItems: number;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Preparing / Processing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItemSnapshot {
  product: string;
  name: string;
  variantId?: string | null;
  selectedOption?: string;
  selectedSize?: string;
  customNote?: string;
  builderConfig?: BuilderConfigSelection;
  price: number;
  imageUrl: string;
  quantity: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  note: string;
  updatedBy?: string;
  timestamp: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  notes?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  user: string | { _id: string; name: string; email: string; phone?: string };
  items: OrderItemSnapshot[];
  totalAmount: number;
  giftMessage?: string;
  requestedDeliveryDate?: string;
  paymentMethod: 'COD';
  paymentStatus: 'Pending' | 'Collected' | 'Cancelled';
  shippingAddress: ShippingAddress;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminStats {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
}

export interface Banner {
  _id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imagePublicId?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  _id: string;
  user: string;
  userName: string;
  product?: string | null;
  productName?: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
}

export interface StoreSettings {
  whatsappEnabled: boolean;
  whatsappNumber: string;
  whatsappDisplay: string;
}
