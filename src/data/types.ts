export type Role = 'guest' | 'customer' | 'vendor' | 'admin';

export interface Session {
  role: Role;
  /** Only set when role === 'vendor'. Every vendor-scoped read/write is keyed off this. */
  vendorId?: string;
}

export type Category = 'Dress' | 'Mechanical / Skeleton' | 'Diver / GMT' | 'Heritage' | 'Jewelry';
export const CATEGORIES: Category[] = ['Dress', 'Mechanical / Skeleton', 'Diver / GMT', 'Heritage', 'Jewelry'];

export type Movement = 'Automatic' | 'Hand-wound' | 'Quartz';
export const MOVEMENTS: Movement[] = ['Automatic', 'Hand-wound', 'Quartz'];

/** Drives the procedural dial artwork. */
export type Complication = 'None' | 'Date' | 'Small seconds' | 'GMT' | 'Chronograph' | 'Skeleton' | 'Tourbillon' | 'Dive bezel';
export const COMPLICATIONS: Complication[] = ['None', 'Date', 'Small seconds', 'GMT', 'Chronograph', 'Skeleton', 'Tourbillon', 'Dive bezel'];

export interface Swatch {
  id: string;
  label: string;
  color: string;
}

export interface Vendor {
  id: string;
  name: string;
  city: string;
  founded: number;
  tagline: string;
  /** Accent used for the vendor badge. */
  accent: string;
  status: 'active' | 'paused';
  dispatchNote: string;
  dispatchDays: number;
  commissionPct: number;
}

export interface Watch {
  id: string;
  vendorId: string;
  title: string;
  category: Category;
  caseMm: number;
  lugToLugMm: number;
  thicknessMm: number;
  movement: Movement;
  caliber: string;
  powerReserveH: number;
  waterResistanceM: number;
  caseMaterial: string;
  crystal: string;
  complication: Complication;
  straps: Swatch[];
  dials: Swatch[];
  priceINR: number;
  stock: number;
  /** Manual override from the back-office. A watch is purchasable only if !soldOut && stock > 0. */
  soldOut: boolean;
  drop?: string;
  description: string;
  /** Optional photo (URL or data URL). Falls back to procedural artwork when absent or broken. */
  image?: string;
  createdAt: number;
}

export interface BagLine {
  key: string;
  watchId: string;
  strapId: string;
  dialId: string;
  qty: number;
}

export type SubOrderStatus = 'Placed' | 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';
export const SUB_ORDER_STATUSES: SubOrderStatus[] = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export interface OrderLine {
  watchId: string;
  title: string;
  strap: string;
  dial: string;
  caseMm: number;
  qty: number;
  unitPriceINR: number;
}

export interface SubOrder {
  vendorId: string;
  vendorName: string;
  status: SubOrderStatus;
  lines: OrderLine[];
  subtotalINR: number;
  shippingINR: number;
  updatedAt: number;
}

export type PaymentMethod = 'Demo UPI' | 'Demo Card' | 'Demo NetBanking' | 'Demo COD';
export const PAYMENT_METHODS: PaymentMethod[] = ['Demo UPI', 'Demo Card', 'Demo NetBanking', 'Demo COD'];

export interface Order {
  id: string;
  createdAt: number;
  customerId: 'demo-customer' | 'guest';
  customerName: string;
  city: string;
  payment: PaymentMethod;
  promoCode?: string;
  subOrders: SubOrder[];
  totals: Totals;
}

export interface Totals {
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
}

export type Theme = 'day' | 'night';
