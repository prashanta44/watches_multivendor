import { StatusBadge, VendorBadge } from '../components/common';
import { SUB_ORDER_STATUSES } from '../data/types';
import { cx, formatDate, formatINR } from '../lib/format';
import { useStore } from '../store/store';

const FLOW = SUB_ORDER_STATUSES.filter((s) => s !== 'Cancelled');

export function OrderHistory() {
  const orders = useStore((s) => s.orders.filter((o) => o.customerId === 'demo-customer'));
  const vendors = useStore((s) => s.vendors);

  return (
    <div className="container orders">
      <p className="eyebrow">Demo Customer</p>
      <h1 className="display-md">Order history</h1>
      <p className="muted">Each atelier updates its own parcel. Statuses change here as soon as an atelier or the platform admin updates them.</p>

      {orders.length === 0 ? (
        <p className="empty">No orders yet.</p>
      ) : (
        <ol className="order-list">
          {orders.map((o) => (
            <li key={o.id} className="panel order">
              <header className="order__head">
                <div>
                  <p className="order__id num">{o.id}</p>
                  <p className="muted num">
                    {formatDate(o.createdAt)} · {o.payment}
                    {o.promoCode && ` · ${o.promoCode}`}
                  </p>
                </div>
                <p className="order__total num">{formatINR(o.totals.total)}</p>
              </header>
              {o.subOrders.map((so) => {
                const step = FLOW.indexOf(so.status as (typeof FLOW)[number]);
                return (
                  <section key={so.vendorId} className="suborder" aria-label={`${so.vendorName} parcel`}>
                    <div className="suborder__head">
                      <VendorBadge vendor={vendors.find((v) => v.id === so.vendorId)} small />
                      <StatusBadge status={so.status} />
                    </div>
                    <ol className={cx('track', so.status === 'Cancelled' && 'is-cancelled')} aria-label="Parcel progress">
                      {FLOW.map((s, i) => (
                        <li key={s} className={cx(i <= step && 'is-done', i === step && 'is-current')} aria-current={i === step ? 'step' : undefined}>
                          <span className="visually-hidden">{i <= step ? 'Done: ' : 'Upcoming: '}</span>
                          {s}
                        </li>
                      ))}
                    </ol>
                    <ul className="suborder__lines">
                      {so.lines.map((l) => (
                        <li key={l.watchId + l.strap + l.dial}>
                          <span>
                            <strong>{l.title}</strong> <span className="muted">· <span className="num">{l.caseMm} mm</span> case · {l.dial} dial · {l.strap}</span>
                          </span>
                          <span className="num">
                            {l.qty} × {formatINR(l.unitPriceINR)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
