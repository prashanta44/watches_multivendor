import { useRef } from 'react';
import { Icon, VendorBadge } from '../components/common';
import { WatchMedia } from '../components/WatchArt';
import { cx, formatINR } from '../lib/format';
import { useFocusTrap } from '../lib/motion';
import { computeTotals, FREE_SHIPPING_THRESHOLD, groupBag, PROMO } from '../lib/pricing';
import { navigate } from '../lib/router';
import { actions, useStore } from '../store/store';

export function BagDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const bag = useStore((s) => s.bag);
  const watches = useStore((s) => s.watches);
  const vendors = useStore((s) => s.vendors);
  const promoOn = useStore((s) => s.promoOn);
  useFocusTrap(open, ref, onClose);

  const groups = groupBag(bag, watches, vendors);
  const totals = computeTotals(groups, promoOn);
  const count = bag.reduce((a, l) => a + l.qty, 0);

  return (
    <div className={cx('drawer-root', open && 'is-open')} aria-hidden={!open} inert={!open}>
      <div className="drawer-scrim" onClick={onClose} />
      <div ref={ref} className="drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title" tabIndex={-1}>
        <header className="drawer__head">
          <h2 id="bag-title">
            Your bag <span className="muted num">({count})</span>
          </h2>
          <button type="button" className="icon-btn ghost" aria-label="Close bag" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>

        {groups.length === 0 ? (
          <div className="drawer__empty">
            <p className="display-sm">Your bag is empty.</p>
            <p className="muted">Each atelier ships its own parcel, so you can mix freely.</p>
            <button type="button" className="btn btn--primary" onClick={onClose}>
              Continue browsing
            </button>
          </div>
        ) : (
          <>
            <div className="drawer__body">
              {groups.map((g) => (
                <section key={g.vendor.id} className="bag-group" aria-label={`Items from ${g.vendor.name}`}>
                  <header className="bag-group__head">
                    <VendorBadge vendor={g.vendor} small />
                    <span className="muted num">{g.shipping === 0 ? 'Free shipping' : `Shipping ${formatINR(g.shipping)}`}</span>
                  </header>
                  <p className="bag-group__note">
                    <Icon name="box" size={16} /> {g.vendor.dispatchNote}
                  </p>
                  {g.subtotal < FREE_SHIPPING_THRESHOLD && (
                    <p className="bag-group__hint num">Add {formatINR(FREE_SHIPPING_THRESHOLD - g.subtotal)} from this atelier for free shipping.</p>
                  )}
                  <ul className="bag-lines">
                    {g.lines.map((l) => {
                      const strap = l.watch.straps.find((s) => s.id === l.strapId);
                      const dial = l.watch.dials.find((d) => d.id === l.dialId);
                      const out = l.watch.soldOut || l.watch.stock === 0;
                      return (
                        <li key={l.key} className={cx('bag-line', out && 'is-out')}>
                          <div className="bag-line__media">
                            <WatchMedia watch={l.watch} image={l.watch.image} dial={dial?.color ?? '#ccc'} strap={strap?.color ?? '#555'} alt="" />
                          </div>
                          <div className="bag-line__info">
                            <p className="bag-line__title">{l.watch.title}</p>
                            <p className="muted bag-line__opts num">
                              {l.watch.caseMm} mm · {dial?.label} · {strap?.label}
                            </p>
                            {out && <p className="bag-line__warn">Sold out since you added it. It won’t be charged.</p>}
                            <div className="bag-line__row">
                              <div className="stepper" role="group" aria-label={`Quantity for ${l.watch.title}`}>
                                <button type="button" aria-label="Decrease quantity" onClick={() => actions.setQty(l.key, l.qty - 1)}>
                                  <Icon name="minus" size={16} />
                                </button>
                                <span className="num" aria-live="polite">
                                  {l.qty}
                                </span>
                                <button type="button" aria-label="Increase quantity" onClick={() => actions.setQty(l.key, l.qty + 1)} disabled={out}>
                                  <Icon name="plus" size={16} />
                                </button>
                              </div>
                              <span className="num bag-line__price">{formatINR(l.watch.priceINR * l.qty)}</span>
                            </div>
                          </div>
                          <button type="button" className="icon-btn ghost icon-btn--sm" aria-label={`Remove ${l.watch.title}`} onClick={() => actions.removeLine(l.key)}>
                            <Icon name="trash" size={16} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
            <footer className="drawer__foot">
              <label className="switch">
                <input type="checkbox" checked={promoOn} onChange={(e) => actions.togglePromo(e.target.checked)} />
                <span className="switch__track" aria-hidden="true" />
                <span>
                  Apply <strong>{PROMO.code}</strong> <span className="muted">({PROMO.label})</span>
                </span>
              </label>
              <TotalsTable totals={totals} />
              <button
                type="button"
                className="btn btn--primary btn--lg btn--block glass-sheen"
                onClick={() => {
                  onClose();
                  navigate('/checkout');
                }}
              >
                Checkout · <span className="num">{formatINR(totals.total)}</span>
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

export function TotalsTable({ totals }: { totals: ReturnType<typeof computeTotals> }) {
  return (
    <dl className="totals num">
      <div>
        <dt>Subtotal</dt>
        <dd>{formatINR(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 && (
        <div className="totals__discount">
          <dt>Promo</dt>
          <dd>−{formatINR(totals.discount)}</dd>
        </div>
      )}
      <div>
        <dt>GST (18%)</dt>
        <dd>{formatINR(totals.tax)}</dd>
      </div>
      <div>
        <dt>Shipping</dt>
        <dd>{totals.shipping === 0 ? 'Free' : formatINR(totals.shipping)}</dd>
      </div>
      <div className="totals__total">
        <dt>Total</dt>
        <dd>{formatINR(totals.total)}</dd>
      </div>
    </dl>
  );
}
