import { useState } from 'react';
import { StatusBadge, VendorBadge } from '../components/common';
import { SUB_ORDER_STATUSES, type SubOrderStatus } from '../data/types';
import { formatDate, formatINR } from '../lib/format';
import { actions, selectScopedOrders, useStore } from '../store/store';
import { SectionHead } from './Overview';

export function OrdersQueue() {
  const session = useStore((s) => s.session);
  const vendors = useStore((s) => s.vendors);
  const orders = useStore(selectScopedOrders);
  const isAdmin = session.role === 'admin';
  const [status, setStatus] = useState<'all' | SubOrderStatus>('all');
  const [vendorFilter, setVendorFilter] = useState('all');

  const visible = orders
    .map((o) => ({
      ...o,
      subOrders: o.subOrders.filter((so) => (status === 'all' || so.status === status) && (vendorFilter === 'all' || so.vendorId === vendorFilter)),
    }))
    .filter((o) => o.subOrders.length > 0);

  return (
    <div className="office-section">
      <SectionHead
        title={isAdmin ? 'Order queue' : 'My sub-orders'}
        sub={
          isAdmin
            ? 'Every order is split into one sub-order per atelier. You can update any of them.'
            : 'Only the parcels that contain your watches. Lines from other ateliers are hidden.'
        }
      />
      <div className="table-tools">
        <label className="field field--inline">
          <span>Status</span>
          <select className="input input--sm" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">All statuses</option>
            {SUB_ORDER_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {isAdmin && (
          <label className="field field--inline">
            <span>Atelier</span>
            <select className="input input--sm" value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
              <option value="all">All ateliers</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="muted num table-tools__count" aria-live="polite">
          {visible.length} order{visible.length === 1 ? '' : 's'}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="panel muted">No sub-orders match.</p>
      ) : (
        <ul className="queue">
          {visible.map((o) => (
            <li key={o.id} className="panel queue__order">
              <header className="queue__head">
                <div>
                  <p className="order__id num">{o.id}</p>
                  <p className="muted num">
                    {formatDate(o.createdAt)} · {o.customerName}, {o.city} · {o.payment}
                  </p>
                </div>
                {isAdmin && (
                  <div className="ta-r">
                    <p className="num queue__total">{formatINR(o.totals.total)}</p>
                    <p className="muted small">order total incl. GST</p>
                  </div>
                )}
              </header>
              {o.subOrders.map((so) => (
                <div key={so.vendorId} className="queue__sub">
                  <div className="queue__sub-head">
                    <VendorBadge vendor={vendors.find((v) => v.id === so.vendorId)} small />
                    <StatusBadge status={so.status} />
                  </div>
                  <ul className="simple-list">
                    {so.lines.map((l) => (
                      <li key={l.watchId + l.strap + l.dial}>
                        <span>
                          {l.title} <span className="muted">· <span className="num">{l.caseMm} mm</span> · {l.dial} · {l.strap}</span>
                        </span>
                        <span className="num">
                          {l.qty} × {formatINR(l.unitPriceINR)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="queue__controls">
                    <span className="num">Parcel subtotal {formatINR(so.subtotalINR)}</span>
                    <label className="field field--inline">
                      <span>Update status</span>
                      <select
                        className="input input--sm"
                        value={so.status}
                        onChange={(e) => actions.setSubOrderStatus(o.id, so.vendorId, e.target.value as SubOrderStatus)}
                        aria-label={`Status for ${so.vendorName} parcel in ${o.id}`}
                      >
                        {SUB_ORDER_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
