import { useEffect, useState } from 'react';
import { Icon, RoleSwitcher, ThemeToggle } from '../components/common';
import { cx } from '../lib/format';
import { navigate, useRoute } from '../lib/router';
import { useStore } from '../store/store';

export function Header({ onOpenBag }: { onOpenBag: () => void }) {
  const count = useStore((s) => s.bag.reduce((a, l) => a + l.qty, 0));
  const role = useStore((s) => s.session.role);
  const path = useRoute();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const go = (to: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(to);
  };

  const toCollection = (e: React.MouseEvent) => {
    e.preventDefault();
    const jump = () => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
    if (path !== '/') {
      navigate('/', { transition: false });
      requestAnimationFrame(() => requestAnimationFrame(jump));
    } else jump();
  };

  return (
    <header className={cx('store-header', scrolled && 'is-scrolled')}>
      <div className="store-header__inner">
        <a href="#/" className="wordmark" onClick={go('/')} aria-label="Horae Collective home">
          <span className="wordmark__mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="26" height="26">
              <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M16 16V7M16 16l6 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          <span className="wordmark__text">
            Horae <em>Collective</em>
          </span>
        </a>
        <nav className="store-nav" aria-label="Primary">
          <a href="#/" onClick={toCollection}>
            Collection
          </a>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              const jump = () => document.getElementById('ateliers')?.scrollIntoView({ behavior: 'smooth' });
              if (path !== '/') {
                navigate('/', { transition: false });
                requestAnimationFrame(() => requestAnimationFrame(jump));
              } else jump();
            }}
          >
            Ateliers
          </a>
          {role === 'customer' && (
            <a href="#/orders" onClick={go('/orders')} aria-current={path === '/orders' ? 'page' : undefined}>
              Orders
            </a>
          )}
        </nav>
        <div className="store-header__actions">
          <ThemeToggle />
          <RoleSwitcher />
          <button type="button" className="glass icon-btn bag-btn" data-bag-target onClick={onOpenBag} aria-label={`Open bag, ${count} item${count === 1 ? '' : 's'}`}>
            <Icon name="bag" />
            {count > 0 && (
              <span className="bag-btn__count" aria-hidden="true">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/** (g) Minimal editorial footer. */
export function Footer() {
  const vendors = useStore((s) => s.vendors.filter((v) => v.status === 'active'));
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    if (location.hash.replace('#', '') !== '/' && location.hash !== '') {
      navigate('/', { transition: false });
      requestAnimationFrame(() => requestAnimationFrame(go));
    } else go();
  };
  return (
    <footer className="store-footer">
      <div className="container">
        <p className="store-footer__line">
          Time, kept <em>by hand.</em>
        </p>
        <div className="store-footer__cols">
          <div>
            <p className="store-footer__head">Collective</p>
            <ul>
              <li>
                <a href="#collection" onClick={jump('collection')}>
                  The collection
                </a>
              </li>
              <li>
                <a href="#ateliers" onClick={jump('ateliers')}>
                  Atelier drops
                </a>
              </li>
              <li>
                <a
                  href="#/credits"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/credits');
                  }}
                >
                  Photo credits
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="store-footer__head">Ateliers</p>
            <ul>
              {vendors.map((v) => (
                <li key={v.id}>
                  {v.name} <span className="muted">· {v.city}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="store-footer__head">Good to know</p>
            <ul>
              <li>Prices in INR. GST is added at checkout.</li>
              <li>Each atelier ships its own parcel.</li>
              <li>Try promo code HORAE10.</li>
            </ul>
          </div>
        </div>
        <div className="store-footer__base">
          <span className="wordmark__text">
            Horae <em>Collective</em>
          </span>
          <span className="muted small">This is a prototype. Every atelier, order and payment is fictional. Photography: Wikimedia Commons, under open licences.</span>
        </div>
      </div>
    </footer>
  );
}
