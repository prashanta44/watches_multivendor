import { useMemo, useState } from 'react';
import { ConfirmDialog, Icon, VendorBadge } from '../components/common';
import { WatchMedia } from '../components/WatchArt';
import type { Watch } from '../data/types';
import { cx, formatINR } from '../lib/format';
import { actions, selectScopedWatches, useStore } from '../store/store';
import { SectionHead } from './Overview';
import { WatchForm } from './WatchForm';

export function WatchesTable() {
  const session = useStore((s) => s.session);
  const vendors = useStore((s) => s.vendors);
  const watches = useStore(selectScopedWatches);
  const isAdmin = session.role === 'admin';
  const [vendorFilter, setVendorFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Watch | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Watch | null>(null);

  const rows = useMemo(
    () =>
      watches.filter(
        (w) =>
          (vendorFilter === 'all' || w.vendorId === vendorFilter) &&
          (query.trim() === '' || `${w.title} ${w.category} ${w.movement}`.toLowerCase().includes(query.trim().toLowerCase())),
      ),
    [watches, vendorFilter, query],
  );

  return (
    <div className="office-section">
      <SectionHead
        title={isAdmin ? 'All watches' : 'My watches'}
        sub={isAdmin ? 'Every SKU across every atelier.' : 'You can add, edit and remove your own atelier’s SKUs only.'}
        actions={
          <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>
            <Icon name="plus" size={18} /> Add watch
          </button>
        }
      />

      <div className="table-tools">
        <label className="search">
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search watches</span>
          <input className="input" type="search" placeholder="Search by name, category or movement" value={query} onChange={(e) => setQuery(e.target.value)} />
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
          {rows.length} SKU{rows.length === 1 ? '' : 's'}
        </p>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Watch</th>
              {isAdmin && <th scope="col">Atelier</th>}
              <th scope="col">Category</th>
              <th scope="col" className="ta-r">
                Case
              </th>
              <th scope="col">Movement</th>
              <th scope="col" className="ta-r">
                Price
              </th>
              <th scope="col" className="ta-r">
                Stock
              </th>
              <th scope="col">Sold out</th>
              <th scope="col" className="ta-r">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => {
              const vendor = vendors.find((v) => v.id === w.vendorId);
              return (
                <tr key={w.id} className={cx(w.soldOut && 'is-muted')}>
                  <td data-label="Watch">
                    <div className="cell-watch">
                      <span className="cell-watch__thumb">
                        <WatchMedia watch={w} image={w.image} dial={w.dials[0]?.color ?? '#ddd'} strap={w.straps[0]?.color ?? '#333'} alt="" />
                      </span>
                      <span>
                        <strong>{w.title}</strong>
                        {w.drop && <span className="tag">{w.drop}</span>}
                      </span>
                    </div>
                  </td>
                  {isAdmin && (
                    <td data-label="Atelier">
                      <VendorBadge vendor={vendor} small />
                    </td>
                  )}
                  <td data-label="Category">{w.category}</td>
                  <td data-label="Case" className="ta-r num">
                    {w.caseMm} mm
                  </td>
                  <td data-label="Movement">{w.movement}</td>
                  <td data-label="Price" className="ta-r num">
                    {formatINR(w.priceINR)}
                  </td>
                  <td data-label="Stock" className={cx('ta-r num', w.stock <= 3 && 'is-warn')}>
                    {w.stock}
                  </td>
                  <td data-label="Sold out">
                    <label className="switch switch--sm">
                      <input
                        type="checkbox"
                        checked={w.soldOut}
                        onChange={(e) => actions.setSoldOut(w.id, e.target.checked)}
                        aria-label={`Mark ${w.title} as sold out`}
                      />
                      <span className="switch__track" aria-hidden="true" />
                      <span className="visually-hidden">{w.soldOut ? 'Sold out' : 'Available'}</span>
                    </label>
                  </td>
                  <td className="ta-r cell-actions">
                    <button type="button" className="icon-btn ghost" aria-label={`Edit ${w.title}`} onClick={() => setEditing(w)}>
                      <Icon name="edit" size={18} />
                    </button>
                    <button type="button" className="icon-btn ghost is-danger" aria-label={`Delete ${w.title}`} onClick={() => setDeleting(w)}>
                      <Icon name="trash" size={18} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 9 : 8} className="empty-cell">
                  No watches match. Try another search or add a new one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && <WatchForm initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!deleting}
        title="Delete this watch?"
        message={
          <>
            <strong>{deleting?.title}</strong> will be removed from the storefront and from any open bags. Existing orders keep their records.
          </>
        }
        confirmLabel="Delete watch"
        danger
        onConfirm={() => deleting && actions.deleteWatch(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
