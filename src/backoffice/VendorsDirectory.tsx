import { useState } from 'react';
import { ConfirmDialog } from '../components/common';
import type { Vendor } from '../data/types';
import { formatINR } from '../lib/format';
import { actions, useStore } from '../store/store';
import { vendorMetrics } from './metrics';
import { SectionHead } from './Overview';

export function VendorsDirectory() {
  const vendors = useStore((s) => s.vendors);
  const watches = useStore((s) => s.watches);
  const orders = useStore((s) => s.orders);
  const [pausing, setPausing] = useState<Vendor | null>(null);

  return (
    <div className="office-section">
      <SectionHead title="Vendors" sub="Pausing an atelier hides its watches from the storefront straight away. Its orders stay in the queue." />
      <ul className="vendor-grid">
        {vendors.map((v) => {
          const m = vendorMetrics(orders, v.id);
          const skus = watches.filter((w) => w.vendorId === v.id);
          return (
            <li key={v.id} className="panel vendor-card" style={{ ['--vendor' as string]: v.accent }}>
              <header>
                <span className="vendor-card__mark" aria-hidden="true">
                  {v.name.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <h2>{v.name}</h2>
                  <p className="muted">
                    {v.city} · Est. {v.founded}
                  </p>
                </div>
                <span className={`status status--${v.status === 'active' ? 'delivered' : 'cancelled'}`}>{v.status === 'active' ? 'Active' : 'Paused'}</span>
              </header>
              <p>{v.tagline}</p>
              <dl className="vendor-card__stats num">
                <div>
                  <dt>SKUs</dt>
                  <dd>{skus.length}</dd>
                </div>
                <div>
                  <dt>Revenue</dt>
                  <dd>{formatINR(m.revenue)}</dd>
                </div>
                <div>
                  <dt>Commission</dt>
                  <dd>{v.commissionPct}%</dd>
                </div>
                <div>
                  <dt>Dispatch</dt>
                  <dd>{v.dispatchDays} days</dd>
                </div>
              </dl>
              <div className="vendor-card__actions">
                {v.status === 'active' ? (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPausing(v)}>
                    Pause atelier
                  </button>
                ) : (
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => actions.setVendorStatus(v.id, 'active')}>
                    Reactivate
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    actions.setSession({ role: 'vendor', vendorId: v.id });
                  }}
                >
                  View as this vendor
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={!!pausing}
        title={`Pause ${pausing?.name}?`}
        message="Their watches will be hidden from the storefront until you reactivate the atelier."
        confirmLabel="Pause atelier"
        danger
        onConfirm={() => pausing && actions.setVendorStatus(pausing.id, 'paused')}
        onClose={() => setPausing(null)}
      />
    </div>
  );
}
