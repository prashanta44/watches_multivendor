import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Role, Session, Vendor } from '../data/types';
import { cx } from '../lib/format';
import { switchTheme, useFocusTrap } from '../lib/motion';
import { navigate } from '../lib/router';
import { dismissToast, useToasts } from '../lib/toast';
import { actions, useStore } from '../store/store';

/* ------------------------------------------------------------------ */
/* Icons                                                              */
/* ------------------------------------------------------------------ */

const paths: Record<string, ReactNode> = {
  bag: <path d="M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  back: <path d="M15 18 9 12l6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  box: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8" />,
  store: <path d="M4 10h16l-1-5H5l-1 5Zm1 0v10h14V10M9 20v-6h6v6" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  exit: <path d="M14 4h6v16h-6M10 8l-4 4 4 4M6 12h10" />,
  reset: <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  check: <path d="m5 12 5 5 9-10" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m3 16 5-5 4 4 3-3 6 6" />
      <circle cx="15.5" cy="8.5" r="1.5" />
    </>
  ),
};

export function Icon({ name, size = 20, className }: { name: keyof typeof paths | string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cx('icon', className)}
    >
      {paths[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Theme toggle                                                       */
/* ------------------------------------------------------------------ */

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useStore((s) => s.theme);
  const ref = useRef<HTMLButtonElement>(null);
  const next = theme === 'day' ? 'night' : 'day';
  return (
    <button
      ref={ref}
      type="button"
      className={cx('glass icon-btn', className)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => switchTheme(next, ref.current, actions.setTheme)}
    >
      <Icon name={theme === 'day' ? 'moon' : 'sun'} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Role switcher                                                      */
/* ------------------------------------------------------------------ */

const ROLE_META: Record<Role, { label: string; hint: string }> = {
  guest: { label: 'Guest', hint: 'Browse the storefront' },
  customer: { label: 'Demo Customer', hint: 'Storefront and order history' },
  vendor: { label: 'Demo Vendor', hint: 'Open an atelier back-office' },
  admin: { label: 'Demo Main Admin', hint: 'Platform owner back-office' },
};

export function roleLabel(session: Session, vendors: Vendor[]) {
  if (session.role === 'vendor') return vendors.find((v) => v.id === session.vendorId)?.name ?? 'Vendor';
  return ROLE_META[session.role].label;
}

export function RoleSwitcher({ variant = 'store' }: { variant?: 'store' | 'office' }) {
  const session = useStore((s) => s.session);
  const vendors = useStore((s) => s.vendors);
  const [open, setOpen] = useState(false);
  const [vendorId, setVendorId] = useState(session.vendorId ?? vendors[0]?.id ?? '');
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('button, select')?.focus());
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (role: Role) => {
    setOpen(false);
    if (role === 'vendor') {
      actions.setSession({ role, vendorId });
      navigate('/office/overview', { replace: true, transition: false });
    } else if (role === 'admin') {
      actions.setSession({ role });
      navigate('/office/overview', { replace: true, transition: false });
    } else {
      actions.setSession({ role });
      if (variant === 'office') navigate(role === 'customer' ? '/orders' : '/', { replace: true, transition: false });
    }
  };

  return (
    <div className="role-switcher">
      <button
        ref={trigger}
        type="button"
        className={cx('glass role-trigger', variant === 'office' && 'role-trigger--office')}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="user" size={18} />
        <span className="role-trigger__label">{roleLabel(session, vendors)}</span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <div ref={panel} id={menuId} className="role-panel" role="group" aria-label="Switch demo role">
          <p className="eyebrow">Demo sign-in</p>
          {(['guest', 'customer'] as Role[]).map((r) => (
            <button key={r} type="button" className={cx('role-option', session.role === r && 'is-active')} onClick={() => choose(r)}>
              <strong>{ROLE_META[r].label}</strong>
              <span>{ROLE_META[r].hint}</span>
            </button>
          ))}
          <div className={cx('role-option role-option--vendor', session.role === 'vendor' && 'is-active')}>
            <label htmlFor={`${menuId}-v`}>
              <strong>{ROLE_META.vendor.label}</strong>
              <span>{ROLE_META.vendor.hint}</span>
            </label>
            <div className="role-option__row">
              <select id={`${menuId}-v`} className="input input--sm" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn--sm btn--primary" onClick={() => choose('vendor')}>
                Enter
              </button>
            </div>
          </div>
          <button type="button" className={cx('role-option', session.role === 'admin' && 'is-active')} onClick={() => choose('admin')}>
            <strong>{ROLE_META.admin.label}</strong>
            <span>{ROLE_META.admin.hint}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badges                                                             */
/* ------------------------------------------------------------------ */

export function VendorBadge({ vendor, small }: { vendor?: Vendor; small?: boolean }) {
  if (!vendor) return null;
  return (
    <span className={cx('vendor-badge', small && 'vendor-badge--sm')} style={{ ['--vendor' as string]: vendor.accent }}>
      <span className="vendor-badge__dot" aria-hidden="true" />
      {vendor.name}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={cx('status', `status--${status.toLowerCase()}`)}>{status}</span>;
}

/* ------------------------------------------------------------------ */
/* Modal (dialog with focus trap, Esc, scroll lock)                   */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(open, ref, onClose);
  if (!open) return null;
  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={cx('modal', wide && 'modal--wide')} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header className="modal__head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn ghost" aria-label="Close dialog" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} data-autofocus>
            Cancel
          </button>
          <button
            type="button"
            className={cx('btn', danger ? 'btn--danger' : 'btn--primary')}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Toasts                                                             */
/* ------------------------------------------------------------------ */

export function Toasts() {
  const toasts = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx('toast', `toast--${t.kind}`)}>
          <span>{t.message}</span>
          <button type="button" className="icon-btn ghost icon-btn--sm" aria-label="Dismiss notification" onClick={() => dismissToast(t.id)}>
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function SwatchPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; label: string; color: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const current = options.find((o) => o.id === value);
  return (
    <fieldset className="swatches">
      <legend>
        {label}: <span>{current?.label}</span>
      </legend>
      <div className="swatches__row" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={o.id === value}
            aria-label={o.label}
            title={o.label}
            className={cx('swatch', o.id === value && 'is-active')}
            style={{ ['--swatch' as string]: o.color }}
            onClick={() => onChange(o.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}
