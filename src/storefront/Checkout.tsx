import { useState } from 'react';
import { Icon, VendorBadge } from '../components/common';
import { PAYMENT_METHODS, type Order, type PaymentMethod } from '../data/types';
import { cx, formatINR } from '../lib/format';
import { computeTotals, groupBag, isPurchasable } from '../lib/pricing';
import { navigate } from '../lib/router';
import { actions, useStore } from '../store/store';
import { TotalsTable } from './BagDrawer';

const PAYMENT_HINT: Record<PaymentMethod, string> = {
  'Demo UPI': 'Simulated collect request to demo@horaeupi',
  'Demo Card': 'Test card 4242 4242 4242 4242, any future expiry',
  'Demo NetBanking': 'Simulated redirect to a demo bank',
  'Demo COD': 'Pay the courier on delivery. Each atelier confirms your order first.',
};

export function Checkout() {
  const session = useStore((s) => s.session);
  const bag = useStore((s) => s.bag);
  const watches = useStore((s) => s.watches);
  const vendors = useStore((s) => s.vendors);
  const promoOn = useStore((s) => s.promoOn);
  const [payment, setPayment] = useState<PaymentMethod>('Demo UPI');
  const [name, setName] = useState(session.role === 'customer' ? 'Demo Customer' : '');
  const [city, setCity] = useState(session.role === 'customer' ? 'Bengaluru' : '');
  const [address, setAddress] = useState(session.role === 'customer' ? '12 Residency Road' : '');
  const [phone, setPhone] = useState(session.role === 'customer' ? '98450 00000' : '');
  const [bank, setBank] = useState('Demo Bank of India');
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const live = bag.filter((l) => {
    const w = watches.find((x) => x.id === l.watchId);
    return w && isPurchasable(w);
  });
  const groups = groupBag(live, watches, vendors);
  const totals = computeTotals(groups, promoOn);

  if (placed) return <Confirmation order={placed} isCustomer={session.role === 'customer'} />;

  if (groups.length === 0) {
    return (
      <div className="container checkout-empty">
        <p className="display-sm">There’s nothing to check out yet.</p>
        <button type="button" className="btn btn--primary" onClick={() => navigate('/')}>
          Browse the collection
        </button>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Enter a name for the delivery';
    if (!address.trim()) errs.address = 'Enter a delivery address';
    if (!city.trim()) errs.city = 'Enter a city';
    if (!/^[0-9 +]{8,}$/.test(phone.trim())) errs.phone = 'Enter a phone number with at least 8 digits';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`co-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setProcessing(true);
    window.setTimeout(() => {
      const order = actions.placeOrder({ name: name.trim(), city: city.trim(), payment });
      setProcessing(false);
      if (order) {
        setPlaced(order);
        window.scrollTo({ top: 0 });
      }
    }, 1100);
  };

  return (
    <div className="container checkout">
      <a href="#/" className="back-link" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
        <Icon name="back" size={18} /> Continue shopping
      </a>
      <h1 className="display-md">Checkout</h1>
      <p className="muted">This is a demo. No real payment is taken and nothing will ship.</p>

      <form className="checkout__grid" onSubmit={submit} noValidate>
        <div className="checkout__main">
          <fieldset className="panel">
            <legend>Delivery</legend>
            <div className="form-grid">
              <Field id="co-name" label="Full name" value={name} onChange={setName} error={errors.name} autoComplete="name" />
              <Field id="co-phone" label="Phone" value={phone} onChange={setPhone} error={errors.phone} autoComplete="tel" inputMode="tel" />
              <Field id="co-address" label="Address" value={address} onChange={setAddress} error={errors.address} autoComplete="street-address" wide />
              <Field id="co-city" label="City" value={city} onChange={setCity} error={errors.city} autoComplete="address-level2" />
            </div>
          </fieldset>

          <fieldset className="panel">
            <legend>Payment (simulated)</legend>
            <div className="pay-options">
              {PAYMENT_METHODS.map((m) => (
                <label key={m} className={cx('pay-option', payment === m && 'is-active')}>
                  <input type="radio" name="payment" value={m} checked={payment === m} onChange={() => setPayment(m)} />
                  <span className="pay-option__label">{m}</span>
                  <span className="pay-option__hint">{PAYMENT_HINT[m]}</span>
                </label>
              ))}
            </div>
            {payment === 'Demo NetBanking' && (
              <label className="field">
                <span>Bank</span>
                <select className="input" value={bank} onChange={(e) => setBank(e.target.value)}>
                  <option>Demo Bank of India</option>
                  <option>Sandbox Co-operative Bank</option>
                  <option>Prototype Federal Bank</option>
                </select>
              </label>
            )}
          </fieldset>
        </div>

        <aside className="panel checkout__summary" aria-label="Order summary">
          <h2 className="panel__title">Summary</h2>
          {groups.map((g) => (
            <div key={g.vendor.id} className="summary-group">
              <VendorBadge vendor={g.vendor} small />
              <ul>
                {g.lines.map((l) => (
                  <li key={l.key}>
                    <span>
                      {l.watch.title} <span className="muted num">× {l.qty}</span>
                    </span>
                    <span className="num">{formatINR(l.watch.priceINR * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <p className="muted summary-group__note">Ships in about {g.vendor.dispatchDays} days</p>
            </div>
          ))}
          <TotalsTable totals={totals} />
          <button type="submit" className="btn btn--primary btn--lg btn--block glass-sheen" disabled={processing} aria-busy={processing}>
            {processing ? (
              <>
                <span className="spinner" aria-hidden="true" /> Processing {payment}…
              </>
            ) : (
              <>
                Pay <span className="num">{formatINR(totals.total)}</span> with {payment}
              </>
            )}
          </button>
        </aside>
      </form>
    </div>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  wide?: boolean;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  return (
    <label className={cx('field', props.wide && 'field--wide')} htmlFor={props.id}>
      <span>{props.label}</span>
      <input
        id={props.id}
        className={cx('input', props.error && 'is-invalid')}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={!!props.error}
        aria-describedby={props.error ? `${props.id}-err` : undefined}
        autoComplete={props.autoComplete}
        inputMode={props.inputMode}
      />
      {props.error && (
        <span id={`${props.id}-err`} className="field__error">
          {props.error}
        </span>
      )}
    </label>
  );
}

function Confirmation({ order, isCustomer }: { order: Order; isCustomer: boolean }) {
  const vendors = useStore((s) => s.vendors);
  return (
    <div className="container confirm" role="status">
      <div className="confirm__badge" aria-hidden="true">
        <Icon name="check" size={32} />
      </div>
      <p className="eyebrow">Demo order placed</p>
      <h1 className="display-md">
        Thank you. Your order is <span className="num">{order.id}</span>
      </h1>
      <p className="muted">
        Paid with {order.payment}. It has been split into {order.subOrders.length} atelier parcel{order.subOrders.length > 1 ? 's' : ''}.
      </p>
      <div className="confirm__groups">
        {order.subOrders.map((so) => (
          <div key={so.vendorId} className="panel">
            <VendorBadge vendor={vendors.find((v) => v.id === so.vendorId)} small />
            <ul className="confirm__lines">
              {so.lines.map((l) => (
                <li key={l.watchId + l.strap + l.dial}>
                  <span>
                    {l.title} · <span className="num">{l.caseMm} mm</span> · {l.dial} · {l.strap} <span className="muted num">× {l.qty}</span>
                  </span>
                  <span className="num">{formatINR(l.unitPriceINR * l.qty)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="confirm__total num">Total paid: {formatINR(order.totals.total)}</p>
      <div className="confirm__ctas">
        {isCustomer ? (
          <button type="button" className="btn btn--primary" onClick={() => navigate('/orders')}>
            Track in order history
          </button>
        ) : (
          <p className="muted">Sign in as Demo Customer from the top-right menu to keep a persistent order history.</p>
        )}
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/')}>
          Keep browsing
        </button>
      </div>
    </div>
  );
}
