import type { Order, Vendor, Watch } from '../data/types';

export interface VendorMetrics {
  revenue: number;
  subOrders: number;
  units: number;
  open: number;
}

/** Revenue counts sub-order subtotals (before GST and promo), excluding cancelled parcels. */
export function vendorMetrics(orders: Order[], vendorId: string): VendorMetrics {
  let revenue = 0,
    subOrders = 0,
    units = 0,
    open = 0;
  for (const o of orders)
    for (const so of o.subOrders) {
      if (so.vendorId !== vendorId) continue;
      subOrders++;
      if (so.status === 'Cancelled') continue;
      revenue += so.subtotalINR;
      units += so.lines.reduce((a, l) => a + l.qty, 0);
      if (so.status !== 'Delivered') open++;
    }
  return { revenue, subOrders, units, open };
}

export function platformMetrics(orders: Order[], watches: Watch[], vendors: Vendor[]) {
  const per = vendors.map((v) => ({ vendor: v, ...vendorMetrics(orders, v.id), skus: watches.filter((w) => w.vendorId === v.id).length }));
  const gmv = per.reduce((a, p) => a + p.revenue, 0);
  const commission = per.reduce((a, p) => a + (p.revenue * p.vendor.commissionPct) / 100, 0);
  return {
    per,
    gmv,
    commission,
    orders: orders.length,
    units: per.reduce((a, p) => a + p.units, 0),
    openSubOrders: per.reduce((a, p) => a + p.open, 0),
    activeVendors: vendors.filter((v) => v.status === 'active').length,
    liveSkus: watches.filter((w) => !w.soldOut && w.stock > 0).length,
    soldOut: watches.filter((w) => w.soldOut || w.stock === 0).length,
    lowStock: watches.filter((w) => !w.soldOut && w.stock > 0 && w.stock <= 3),
  };
}
