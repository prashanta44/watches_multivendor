import { useSyncExternalStore } from 'react';
import { SEED_ORDERS, SEED_VENDORS, SEED_WATCHES } from '../data/seed';
import type {
  BagLine,
  Order,
  PaymentMethod,
  Session,
  SubOrderStatus,
  Theme,
  Vendor,
  Watch,
} from '../data/types';
import { makeOrderId } from '../lib/format';
import { computeTotals, groupBag, isPurchasable, PROMO } from '../lib/pricing';
import { toast } from '../lib/toast';

/* ------------------------------------------------------------------ */
/* Shape & persistence                                                */
/* ------------------------------------------------------------------ */

export interface AppState {
  schema: 1;
  vendors: Vendor[];
  watches: Watch[];
  orders: Order[];
  bag: BagLine[];
  promoOn: boolean;
  session: Session;
  theme: Theme;
}

const STORAGE_KEY = 'horae:v1';

function seedState(theme: Theme, session: Session = { role: 'guest' }): AppState {
  return {
    schema: 1,
    vendors: structuredClone(SEED_VENDORS),
    watches: structuredClone(SEED_WATCHES),
    orders: structuredClone(SEED_ORDERS),
    bag: [],
    promoOn: false,
    session,
    theme,
  };
}

function initialTheme(): Theme {
  const attr = document.documentElement.dataset.theme;
  return attr === 'night' ? 'night' : 'day';
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed.schema === 1 && Array.isArray(parsed.watches) && Array.isArray(parsed.vendors)) {
        return { ...seedState(initialTheme()), ...parsed } as AppState;
      }
    }
  } catch {
    /* corrupted storage: fall through to seed */
  }
  return seedState(initialTheme());
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    toast('Storage is full. Try a smaller image or an image URL instead.', 'error');
    return false;
  }
}

function set(next: AppState) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

function update(fn: (s: AppState) => AppState) {
  set(fn(state));
}

/** Keep other tabs in sync: a sold-out toggle in a back-office tab shows up in a storefront tab right away. */
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY || !e.newValue) return;
  try {
    const parsed = JSON.parse(e.newValue) as AppState;
    // Session is per-tab intent, but we keep it shared so role switches stay coherent.
    state = parsed;
    listeners.forEach((l) => l());
  } catch {
    /* ignore */
  }
});

export function getState() {
  return state;
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

/**
 * Subscribe to the immutable state snapshot and derive in render. Selectors may
 * return fresh arrays (filters) safely, because the snapshot itself is stable.
 */
export function useStore<T>(selector: (s: AppState) => T): T {
  const snapshot = useSyncExternalStore(subscribe, getState);
  return selector(snapshot);
}

/* ------------------------------------------------------------------ */
/* RBAC guards (client-side mock of what the server must enforce)     */
/* ------------------------------------------------------------------ */

export function canManageWatch(session: Session, watch: Pick<Watch, 'vendorId'>) {
  if (session.role === 'admin') return true;
  return session.role === 'vendor' && !!session.vendorId && watch.vendorId === session.vendorId;
}

function deny(msg = 'You do not have permission for that action.') {
  toast(msg, 'error');
  return false;
}

/* ------------------------------------------------------------------ */
/* Selectors                                                          */
/* ------------------------------------------------------------------ */

/** Storefront only lists watches from active ateliers. */
export const selectStorefrontWatches = (s: AppState) => {
  const active = new Set(s.vendors.filter((v) => v.status === 'active').map((v) => v.id));
  return s.watches.filter((w) => active.has(w.vendorId));
};

/** Back-office SKU scope. A vendor session never receives another atelier's rows. */
export const selectScopedWatches = (s: AppState) =>
  s.session.role === 'admin'
    ? s.watches
    : s.session.role === 'vendor'
      ? s.watches.filter((w) => w.vendorId === s.session.vendorId)
      : [];

/** Back-office order scope. Vendors get only their own sub-orders, with other ateliers' lines removed. */
export const selectScopedOrders = (s: AppState): Order[] => {
  if (s.session.role === 'admin') return s.orders;
  if (s.session.role !== 'vendor') return [];
  const vid = s.session.vendorId;
  return s.orders
    .filter((o) => o.subOrders.some((so) => so.vendorId === vid))
    .map((o) => ({ ...o, subOrders: o.subOrders.filter((so) => so.vendorId === vid) }));
};

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

export const actions = {
  setSession(session: Session) {
    if (session.role === 'vendor' && !state.vendors.some((v) => v.id === session.vendorId)) return;
    update((s) => ({ ...s, session }));
  },

  setTheme(theme: Theme) {
    update((s) => ({ ...s, theme }));
  },

  /* Bag ------------------------------------------------------------ */

  addToBag(watchId: string, strapId: string, dialId: string): boolean {
    const watch = state.watches.find((w) => w.id === watchId);
    if (!watch || !isPurchasable(watch)) {
      toast('This watch is sold out.', 'error');
      return false;
    }
    const key = `${watchId}|${strapId}|${dialId}`;
    const inBag = state.bag.filter((l) => l.watchId === watchId).reduce((a, l) => a + l.qty, 0);
    if (inBag >= watch.stock) {
      toast(`Only ${watch.stock} in stock at the atelier.`, 'error');
      return false;
    }
    update((s) => {
      const existing = s.bag.find((l) => l.key === key);
      const bag = existing
        ? s.bag.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
        : [...s.bag, { key, watchId, strapId, dialId, qty: 1 }];
      return { ...s, bag };
    });
    return true;
  },

  setQty(key: string, qty: number) {
    const line = state.bag.find((l) => l.key === key);
    if (!line) return;
    const watch = state.watches.find((w) => w.id === line.watchId);
    const others = state.bag.filter((l) => l.watchId === line.watchId && l.key !== key).reduce((a, l) => a + l.qty, 0);
    const max = Math.max(0, (watch?.stock ?? 0) - others);
    const clamped = Math.min(Math.max(qty, 0), max);
    if (qty > max) toast(`Only ${watch?.stock ?? 0} in stock at the atelier.`, 'info');
    update((s) => ({
      ...s,
      bag: clamped === 0 ? s.bag.filter((l) => l.key !== key) : s.bag.map((l) => (l.key === key ? { ...l, qty: clamped } : l)),
    }));
  },

  removeLine(key: string) {
    update((s) => ({ ...s, bag: s.bag.filter((l) => l.key !== key) }));
  },

  togglePromo(on: boolean) {
    update((s) => ({ ...s, promoOn: on }));
  },

  placeOrder(input: { name: string; city: string; payment: PaymentMethod }): Order | null {
    const live = state.bag.filter((l) => {
      const w = state.watches.find((x) => x.id === l.watchId);
      return w && isPurchasable(w);
    });
    if (live.length === 0) {
      toast('Your bag has no purchasable watches.', 'error');
      return null;
    }
    const groups = groupBag(live, state.watches, state.vendors);
    const totals = computeTotals(groups, state.promoOn);
    const now = Date.now();
    const order: Order = {
      id: makeOrderId(),
      createdAt: now,
      customerId: state.session.role === 'customer' ? 'demo-customer' : 'guest',
      customerName: input.name || 'Demo Customer',
      city: input.city || '—',
      payment: input.payment,
      promoCode: state.promoOn ? PROMO.code : undefined,
      totals,
      subOrders: groups.map((g) => ({
        vendorId: g.vendor.id,
        vendorName: g.vendor.name,
        status: input.payment === 'Demo COD' ? 'Placed' : 'Confirmed',
        subtotalINR: g.subtotal,
        shippingINR: g.shipping,
        updatedAt: now,
        lines: g.lines.map((l) => ({
          watchId: l.watch.id,
          title: l.watch.title,
          strap: l.watch.straps.find((x) => x.id === l.strapId)?.label ?? '—',
          dial: l.watch.dials.find((x) => x.id === l.dialId)?.label ?? '—',
          caseMm: l.watch.caseMm,
          qty: l.qty,
          unitPriceINR: l.watch.priceINR,
        })),
      })),
    };
    const sold = new Map<string, number>();
    live.forEach((l) => sold.set(l.watchId, (sold.get(l.watchId) ?? 0) + l.qty));
    update((s) => ({
      ...s,
      orders: [order, ...s.orders],
      bag: [],
      promoOn: false,
      watches: s.watches.map((w) => {
        const q = sold.get(w.id);
        if (!q) return w;
        const stock = Math.max(0, w.stock - q);
        return { ...w, stock, soldOut: w.soldOut || stock === 0 };
      }),
    }));
    return order;
  },

  /* Back-office: SKUs ------------------------------------------------ */

  upsertWatch(input: Watch): boolean {
    const { session } = state;
    const existing = state.watches.find((w) => w.id === input.id);
    // Vendors can never move a SKU to another atelier, or touch one they do not own.
    const next: Watch = session.role === 'vendor' ? { ...input, vendorId: session.vendorId! } : input;
    if (existing && !canManageWatch(session, existing)) return deny();
    if (!canManageWatch(session, next)) return deny();
    if (!state.vendors.some((v) => v.id === next.vendorId)) return deny('Unknown atelier.');
    update((s) => ({
      ...s,
      watches: existing ? s.watches.map((w) => (w.id === next.id ? next : w)) : [next, ...s.watches],
    }));
    toast(existing ? `Saved “${next.title}”.` : `Added “${next.title}” to the storefront.`, 'success');
    return true;
  },

  deleteWatch(id: string): boolean {
    const w = state.watches.find((x) => x.id === id);
    if (!w || !canManageWatch(state.session, w)) return deny();
    update((s) => ({ ...s, watches: s.watches.filter((x) => x.id !== id), bag: s.bag.filter((l) => l.watchId !== id) }));
    toast(`Deleted “${w.title}”.`, 'success');
    return true;
  },

  setSoldOut(id: string, soldOut: boolean): boolean {
    const w = state.watches.find((x) => x.id === id);
    if (!w || !canManageWatch(state.session, w)) return deny();
    update((s) => ({ ...s, watches: s.watches.map((x) => (x.id === id ? { ...x, soldOut } : x)) }));
    return true;
  },

  /* Back-office: orders ---------------------------------------------- */

  setSubOrderStatus(orderId: string, vendorId: string, status: SubOrderStatus): boolean {
    const { session } = state;
    const allowed = session.role === 'admin' || (session.role === 'vendor' && session.vendorId === vendorId);
    if (!allowed) return deny();
    update((s) => ({
      ...s,
      orders: s.orders.map((o) =>
        o.id !== orderId
          ? o
          : { ...o, subOrders: o.subOrders.map((so) => (so.vendorId === vendorId ? { ...so, status, updatedAt: Date.now() } : so)) },
      ),
    }));
    return true;
  },

  /* Back-office: platform (admin only) ------------------------------- */

  setVendorStatus(vendorId: string, status: Vendor['status']): boolean {
    if (state.session.role !== 'admin') return deny();
    update((s) => ({ ...s, vendors: s.vendors.map((v) => (v.id === vendorId ? { ...v, status } : v)) }));
    return true;
  },

  resetDemo(): boolean {
    if (state.session.role !== 'admin') return deny();
    set(seedState(state.theme, state.session));
    toast('Demo data reset to the original seed.', 'success');
    return true;
  },
};
