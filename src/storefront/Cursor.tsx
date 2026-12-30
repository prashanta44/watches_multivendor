import { useEffect, useRef } from 'react';
import { isFinePointer, prefersReducedMotion } from '../lib/format';

const NATIVE = 'input, textarea, select, [contenteditable="true"], .drawer, .modal, .role-panel';

/**
 * Desktop-only follower cursor with contextual labels ("View", "Inspect").
 * Mounted by the storefront only, so it never exists in the back-office.
 * It hides itself on touch devices, over form fields, and while a drawer or modal is open.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || !isFinePointer()) return;
    const reduced = prefersReducedMotion();
    let x = -100,
      y = -100,
      cx = x,
      cy = y,
      raf = 0;
    document.documentElement.classList.add('has-cursor');

    const loop = () => {
      cx += (x - cx) * (reduced ? 1 : 0.22);
      cy += (y - cy) * (reduced ? 1 : 0.22);
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.2 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        el.dataset.state = 'hidden';
        return;
      }
      x = e.clientX;
      y = e.clientY;
      const t = e.target as Element;
      const overlayOpen = document.body.dataset.overlay === 'open';
      if (overlayOpen || t.closest?.(NATIVE)) {
        el.dataset.state = 'hidden';
      } else {
        const host = t.closest?.('[data-cursor]') as HTMLElement | null;
        const text = host?.dataset.cursor ?? '';
        if (label.current && label.current.textContent !== text) label.current.textContent = text;
        el.dataset.state = text ? 'label' : t.closest?.('a, button, [role="tab"], summary') ? 'hover' : 'idle';
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => (el.dataset.state = 'hidden');
    // Hide immediately when a drawer/modal opens, even if the pointer has not moved.
    const mo = new MutationObserver(() => {
      if (document.body.dataset.overlay === 'open') el.dataset.state = 'hidden';
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-overlay'] });

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      mo.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);

  return (
    <div ref={dot} className="cursor" data-state="hidden" aria-hidden="true">
      <span ref={label} className="cursor__label" />
    </div>
  );
}
