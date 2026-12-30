import { StatusBadge, VendorBadge } from '../components/common';
import { formatINR, formatNum, plural } from '../lib/format';
import { navigate } from '../lib/router';
import { selectScopedOrders, selectScopedWatches, useStore } from '../store/store';
import { platformMetrics, vendorMetrics } from './metrics';

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="kpi">
      <p className="kpi__label">{label}</p>
      <p className="kpi__value num">{value}</p>
      {note && <p className="kpi__note">{note}</p>}
    </div>
  );
}

export function Overview() {
  const session = useStore((s) => s.session);
  const vendors = useStore((s) => s.vendors);
  const watches = useStore(selectScopedWatches);
  const orders = useStore(selectScopedOrders);

  if (session.role === 'admin') {
    const m = platformMetrics(orders, watches, vendors);
    const max = Math.max(1, ...m.per.map((p) => p.revenue));
    return (
      <div className="office-section">
        <SectionHead title="Platform overview" sub="All ateliers, all orders. Figures exclude GST and cancelled parcels." />
        <div className="kpis">
          <Kpi label="GMV" value={formatINR(m.gmv)} note={`${plural(m.units, 'unit')} sold`} />
          <Kpi label="Platform commission" value={formatINR(m.commission)} note="At each atelier’s rate" />
          <Kpi label="Orders" value={formatNum(m.orders)} note={`${m.openSubOrders} sub-orders open`} />
          <Kpi label="Active ateliers" value={`${m.activeVendors} / ${vendors.length}`} />
          <Kpi label="Live SKUs" value={formatNum(m.liveSkus)} note={`${m.soldOut} sold out`} />
          <Kpi label="Low stock" value={formatNum(m.lowStock.length)} note="3 or fewer left" />
        </div>

        <div className="office-cols">
          <section className="panel" aria-labelledby="rev-by-vendor">
            <h2 id="rev-by-vendor" className="panel__title">
              Revenue by atelier
            </h2>
            <ul className="bars">
              {m.per
                .slice()
                .sort((a, b) => b.revenue - a.revenue)
                .map((p) => (
                  <li key={p.vendor.id}>
                    <div className="bars__label">
                      <VendorBadge vendor={p.vendor} small />
                      <span className="num">{formatINR(p.revenue)}</span>
                    </div>
                    <div className="bars__track" aria-hidden="true">
                      <span style={{ width: `${(p.revenue / max) * 100}%`, background: p.vendor.accent }} />
                    </div>
                    <p className="muted bars__meta num">
                      {plural(p.subOrders, 'sub-order')} · {plural(p.units, 'unit')} · {plural(p.skus, 'SKU')} · {p.vendor.commissionPct}% commission
                      {p.vendor.status === 'paused' && ' · paused'}
                    </p>
                  </li>
                ))}
            </ul>
          </section>
          <LowStock list={m.lowStock} vendorsShown />
        </div>
        <RecentSubOrders orders={orders} />
      </div>
    );
  }

  const vendor = vendors.find((v) => v.id === session.vendorId);
  const vm = vendorMetrics(orders, session.vendorId!);
  const payout = vm.revenue * (1 - (vendor?.commissionPct ?? 0) / 100);
  const low = watches.filter((w) => !w.soldOut && w.stock > 0 && w.stock <= 3);
  return (
    <div className="office-section">
      <SectionHead title={`${vendor?.name} overview`} sub="Only your atelier’s SKUs and sub-orders are visible in this workspace." />
      <div className="kpis">
        <Kpi label="Revenue" value={formatINR(vm.revenue)} note={plural(vm.units, 'unit')} />
        <Kpi label="Estimated payout" value={formatINR(payout)} note={`After ${vendor?.commissionPct}% platform commission`} />
        <Kpi label="Sub-orders" value={formatNum(vm.subOrders)} note={`${vm.open} open`} />
        <Kpi label="Avg. parcel value" value={formatINR(vm.subOrders ? vm.revenue / vm.subOrders : 0)} />
        <Kpi label="Live SKUs" value={`${watches.filter((w) => !w.soldOut && w.stock > 0).length} / ${watches.length}`} />
        <Kpi label="Low stock" value={formatNum(low.length)} note="3 or fewer left" />
      </div>
      <div className="office-cols">
        <LowStock list={low} />
        <section className="panel">
          <h2 className="panel__title">Dispatch promise</h2>
          <p>{vendor?.dispatchNote}</p>
          <p className="muted">Shown to customers in the bag and on every product page.</p>
        </section>
      </div>
      <RecentSubOrders orders={orders} />
    </div>
  );
}

export function SectionHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <header className="section-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {actions && <div className="section-head__actions">{actions}</div>}
    </header>
  );
}

function LowStock({ list, vendorsShown }: { list: ReturnType<typeof platformMetrics>['lowStock']; vendorsShown?: boolean }) {
  const vendors = useStore((s) => s.vendors);
  return (
    <section className="panel" aria-labelledby="low-stock">
      <h2 id="low-stock" className="panel__title">
        Low stock
      </h2>
      {list.length === 0 ? (
        <p className="muted">Nothing is running low.</p>
      ) : (
        <ul className="simple-list">
          {list.map((w) => (
            <li key={w.id}>
              <span>
                {w.title}
                {vendorsShown && <span className="muted"> · {vendors.find((v) => v.id === w.vendorId)?.name}</span>}
              </span>
              <span className="num stock-pill">{w.stock} left</span>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="link-btn" onClick={() => navigate('/office/watches', { transition: false })}>
        Manage watches →
      </button>
    </section>
  );
}

function RecentSubOrders({ orders }: { orders: ReturnType<typeof selectScopedOrders> }) {
  const rows = orders.flatMap((o) => o.subOrders.map((so) => ({ o, so }))).slice(0, 6);
  return (
    <section className="panel" aria-labelledby="recent">
      <h2 id="recent" className="panel__title">
        Recent sub-orders
      </h2>
      {rows.length === 0 ? (
        <p className="muted">No orders yet.</p>
      ) : (
        <ul className="simple-list">
          {rows.map(({ o, so }) => (
            <li key={o.id + so.vendorId}>
              <span>
                <span className="num">{o.id}</span> <span className="muted">· {so.vendorName}</span>
              </span>
              <span className="row-gap">
                <span className="num">{formatINR(so.subtotalINR)}</span>
                <StatusBadge status={so.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="link-btn" onClick={() => navigate('/office/orders', { transition: false })}>
        Open order queue →
      </button>
    </section>
  );
}
