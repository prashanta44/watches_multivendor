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

export function Footer() {
  return (
    <footer className="store-footer">
      <div className="container store-footer__inner">
        <div>
          <p className="wordmark__text">
            Horae <em>Collective</em>
          </p>
          <p className="muted">Five independent ateliers, one unisex marketplace. This is a prototype: every order, payment and atelier is fictional.</p>
        </div>
        <ul className="store-footer__meta">
          <li>Prices in INR, including GST at checkout</li>
          <li>Each atelier ships its own parcel</li>
          <li>Try promo code HORAE10</li>
        </ul>
      </div>
    </footer>
  );
}
