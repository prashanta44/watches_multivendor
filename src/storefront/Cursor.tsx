import { useEffect, useRef } from 'react';
import { isFinePointer, prefersReducedMotion } from '../lib/format';

/** Where the native cursor must win: form fields, overlays, and anything back-office. */
const NATIVE = 'input, textarea, select, [contenteditable="true"], .drawer, .modal, [role="dialog"], .role-panel, .office';

/**
 * Desktop-only follower cursor.
 * - Spring physics (stiffness/damping), with the ring stretched along its velocity.
 * - Contextual labels from the nearest `[data-cursor]`: "Orbit" (hero), "Atelier" (rail),
 *   "View" (cards), "Inspect" (gallery).
 * - Hidden over inputs, drawers, modals and the role panel, and while `body[data-overlay]` is set.
 * - Mounted by the storefront only, so it never exists in the Admin or Vendor workspace.
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    const rg = ring.current;
    if (!el || !rg || !isFinePointer()) return;
    const reduced = prefersReducedMotion();
    const K = 0.16, // stiffness
      D = 0.72; // damping
    let tx = -100,
      ty = -100,
      x = tx,
      y = ty,
      vx = 0,
      vy = 0,
      raf = 0;
    document.documentElement.classList.add('has-cursor');

    const loop = () => {
      if (reduced) {
        x = tx;
        y = ty;
        vx = vy = 0;
      } else {
        vx = (vx + (tx - x) * K) * D;
        vy = (vy + (ty - y) * K) * D;
        x += vx;
        y += vy;
      }
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const speed = Math.min(Math.hypot(vx, vy), 40);
      const stretch = 1 + speed / 60;
      const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      rg.style.transform = `rotate(${angle.toFixed(1)}deg) scale(${stretch.toFixed(3)}, ${(1 / stretch).toFixed(3)})`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) + speed > 0.15 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        el.dataset.state = 'hidden';
        return;
      }
      tx = e.clientX;
      ty = e.clientY;
      const t = e.target as Element;
      if (document.body.dataset.overlay === 'open' || t.closest?.(NATIVE)) {
        el.dataset.state = 'hidden';
      } else {
        const host = t.closest?.('[data-cursor]') as HTMLElement | null;
        const text = host?.dataset.cursor ?? '';
        if (label.current && label.current.textContent !== text) label.current.textContent = text;
        el.dataset.ctx = text.toLowerCase();
        el.dataset.state = text ? 'label' : t.closest?.('a, button, [role="tab"], summary, label') ? 'hover' : 'idle';
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => (el.dataset.state = 'hidden');
    const onDown = () => el.classList.add('is-down');
    const onUp = () => el.classList.remove('is-down');
    // Hide immediately when a drawer/modal opens, even before the pointer moves.
    const mo = new MutationObserver(() => {
      if (document.body.dataset.overlay === 'open') el.dataset.state = 'hidden';
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-overlay'] });

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.addEventListener('pointerleave', onLeave);
    return () => {
      mo.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);

  return (
    <div ref={root} className="cursor" data-state="hidden" aria-hidden="true">
      <span ref={ring} className="cursor__ring">
        <span className="cursor__disc" />
      </span>
      <span ref={label} className="cursor__label" />
    </div>
  );
}
