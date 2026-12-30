import { useState } from 'react';
import { ConfirmDialog, Icon, RoleSwitcher, ThemeToggle } from '../components/common';
import { cx } from '../lib/format';
import { match, navigate, useRoute } from '../lib/router';
import { actions, useStore } from '../store/store';
import { OrdersQueue } from './OrdersQueue';
import { Overview } from './Overview';
import { VendorsDirectory } from './VendorsDirectory';
import { WatchesTable } from './WatchesTable';

type Section = 'overview' | 'watches' | 'orders' | 'vendors';

/**
 * Full-screen, storefront-free workspace. The same shell serves the Main Admin
 * and Vendor roles. Each section reads through scoped selectors, so a vendor
 * session never sees another atelier's SKUs or sub-orders.
 */
export function BackOffice() {
  const session = useStore((s) => s.session);
  const vendor = useStore((s) => s.vendors.find((v) => v.id === s.session.vendorId));
  const path = useRoute();
  const [confirmReset, setConfirmReset] = useState(false);
  const isAdmin = session.role === 'admin';

  const nav: { id: Section; label: string; icon: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'chart' },
    { id: 'watches', label: isAdmin ? 'All watches' : 'My watches', icon: 'grid' },
    { id: 'orders', label: isAdmin ? 'Order queue' : 'My sub-orders', icon: 'box' },
    ...(isAdmin ? [{ id: 'vendors' as Section, label: 'Vendors', icon: 'store' }] : []),
  ];
  const requested = (match('/office/:section', path)?.section ?? 'overview') as Section;
  const section: Section = nav.some((n) => n.id === requested) ? requested : 'overview';

  const exit = () => {
    actions.setSession({ role: 'guest' });
    navigate('/', { replace: true, transition: false });
  };

  return (
    <div className="office" data-role={session.role}>
      <a className="skip-link" href="#office-main" onClick={(e) => { e.preventDefault(); document.getElementById('office-main')?.focus(); }}>
        Skip to content
      </a>
      <header className="office-header">
        <div className="office-header__id">
          <span className="office-header__mark" style={{ background: isAdmin ? 'var(--accent)' : vendor?.accent }} aria-hidden="true">
            {isAdmin ? 'HC' : vendor?.name.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <p className="office-header__eyebrow">{isAdmin ? 'Main Admin · Platform owner' : 'Vendor back-office'}</p>
            <p className="office-header__title">{isAdmin ? 'Horae Collective' : vendor?.name}</p>
          </div>
        </div>
        <div className="office-header__actions">
          {isAdmin && (
            <button type="button" className="btn btn--ghost btn--sm" aria-label="Reset demo data" onClick={() => setConfirmReset(true)}>
              <Icon name="reset" size={16} /> <span className="hide-sm">Reset demo data</span>
            </button>
          )}
          <ThemeToggle />
          <RoleSwitcher variant="office" />
          <button type="button" className="btn btn--primary btn--sm" aria-label="Exit to storefront" title="Exit to storefront" onClick={exit}>
            <Icon name="exit" size={16} /> <span className="hide-sm">Exit to storefront</span>
          </button>
        </div>
      </header>

      <div className="office-body">
        <nav className="office-nav" aria-label="Back-office">
          {nav.map((n) => (
            <a
              key={n.id}
              href={`#/office/${n.id}`}
              className={cx('office-nav__item', section === n.id && 'is-active')}
              aria-current={section === n.id ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/office/${n.id}`, { transition: false });
              }}
            >
              <Icon name={n.icon} size={18} />
              <span>{n.label}</span>
            </a>
          ))}
          <p className="office-nav__scope">
            {isAdmin ? 'Scope: all ateliers' : `Scope: ${vendor?.name} only`}
          </p>
        </nav>
        <main id="office-main" className="office-main" tabIndex={-1}>
          {section === 'overview' && <Overview />}
          {section === 'watches' && <WatchesTable />}
          {section === 'orders' && <OrdersQueue />}
          {section === 'vendors' && isAdmin && <VendorsDirectory />}
        </main>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset demo data?"
        message="This restores the original ateliers, watches and orders, and clears every bag. Your theme and role stay as they are."
        confirmLabel="Reset data"
        danger
        onConfirm={() => actions.resetDemo()}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
