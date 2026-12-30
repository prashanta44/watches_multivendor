import type { BagLine, Totals, Vendor, Watch } from '../data/types';

export const GST_RATE = 0.18;
export const FREE_SHIPPING_THRESHOLD = 50000;
export const SHIPPING_PER_VENDOR = 499;
export const PROMO = { code: 'HORAE10', pct: 10, label: '10% off: Collective welcome' };

export interface VendorGroup {
  vendor: Vendor;
  lines: Array<BagLine & { watch: Watch }>;
  subtotal: number;
  shipping: number;
}

/** Group bag lines by atelier. Every atelier ships its own parcel, so shipping is charged per vendor. */
export function groupBag(bag: BagLine[], watches: Watch[], vendors: Vendor[]): VendorGroup[] {
  const byId = new Map(watches.map((w) => [w.id, w]));
  const groups = new Map<string, VendorGroup>();
  for (const line of bag) {
    const watch = byId.get(line.watchId);
    if (!watch) continue;
    const vendor = vendors.find((v) => v.id === watch.vendorId);
    if (!vendor) continue;
    let g = groups.get(vendor.id);
    if (!g) {
      g = { vendor, lines: [], subtotal: 0, shipping: 0 };
      groups.set(vendor.id, g);
    }
    g.lines.push({ ...line, watch });
    g.subtotal += watch.priceINR * line.qty;
  }
  for (const g of groups.values()) g.shipping = g.subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_PER_VENDOR;
  return [...groups.values()];
}

export function computeTotals(groups: VendorGroup[], promoOn: boolean): Totals {
  const subtotal = groups.reduce((a, g) => a + g.subtotal, 0);
  const shipping = groups.reduce((a, g) => a + g.shipping, 0);
  const discount = promoOn ? Math.round((subtotal * PROMO.pct) / 100) : 0;
  const tax = Math.round((subtotal - discount) * GST_RATE);
  return { subtotal, discount, tax, shipping, total: subtotal - discount + tax + shipping };
}

export const isPurchasable = (w: Watch) => !w.soldOut && w.stock > 0;
