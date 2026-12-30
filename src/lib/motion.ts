import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import type { Theme } from '../data/types';
import { isFinePointer, prefersReducedMotion } from './format';

/* ------------------------------------------------------------------ */
/* Theme: iris reveal anchored at the toggle (View Transitions API)   */
/* ------------------------------------------------------------------ */

export function switchTheme(next: Theme, anchor: HTMLElement | null, apply: (t: Theme) => void) {
  const root = document.documentElement;
  const commit = () => {
    root.dataset.theme = next;
    apply(next);
  };

  if (prefersReducedMotion()) return commit();

  if (!document.startViewTransition || !anchor) {
    // Fallback: a short cross-fade on colour properties only.
    root.classList.add('theme-xfade');
    commit();
    window.setTimeout(() => root.classList.remove('theme-xfade'), 450);
    return;
  }

  const r = anchor.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  root.dataset.vt = 'theme';
  const t = document.startViewTransition(() => flushSync(commit));
  t.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {});
  t.finished.finally(() => delete root.dataset.vt);
}

/* ------------------------------------------------------------------ */
/* Shared-element morph: tags the card that was opened                */
/* ------------------------------------------------------------------ */

export const MORPH_NAME = 'watch-hero';
let lastMorphId: string | null = null;
export const getMorphId = () => lastMorphId;
export const setMorphId = (id: string) => {
  lastMorphId = id;
};
export function tagMorph(el: HTMLElement | null, id: string) {
  lastMorphId = id;
  document.querySelectorAll<HTMLElement>('[data-morph]').forEach((n) => (n.style.viewTransitionName = ''));
  if (el) el.style.viewTransitionName = MORPH_NAME;
}

/* ------------------------------------------------------------------ */
/* Staggered reveal on scroll                                         */
/* ------------------------------------------------------------------ */

export function useReveal(rootRef: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    let batch = 0;
    let frame = 0;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          el.style.setProperty('--stagger', String(batch++ % 8));
          el.classList.add('is-in');
          io.unobserve(el);
        });
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => (batch = 0));
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    items.forEach((el) => {
      if (!el.classList.contains('is-in')) io.observe(el);
    });
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* ------------------------------------------------------------------ */
/* Scroll-linked parallax (transform only)                            */
/* ------------------------------------------------------------------ */

export function useParallax(ref: RefObject<HTMLElement | null>, speed = 0.18, scale = 0) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.parentElement!.getBoundingClientRect();
      const center = r.top + r.height / 2 - innerHeight / 2;
      const y = -center * speed;
      const s = 1 + Math.min(Math.abs(center) / innerHeight, 1) * scale;
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref, speed, scale]);
}

/* ------------------------------------------------------------------ */
/* Progress through a tall pinned section: writes --p (0..1)          */
/* ------------------------------------------------------------------ */

export function useScrollProgress(ref: RefObject<HTMLElement | null>, onProgress?: (p: number) => void) {
  const cb = useRef(onProgress);
  cb.current = onProgress;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - innerHeight;
      const p = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
      el.style.setProperty('--p', p.toFixed(4));
      cb.current?.(p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

/* ------------------------------------------------------------------ */
/* Pointer orbit: lerped 3D tilt for layered showcases                */
/* ------------------------------------------------------------------ */

/**
 * Tracks the pointer over `zone` and eases toward it every frame, writing CSS
 * variables on `target`:
 *   --px / --py  pointer position in -1..1 (lerped)
 *   --rx / --ry  tilt in degrees
 *   --gx / --gy  specular highlight position in % (follows the pointer)
 * It is disabled on coarse pointers and under reduced motion, where the CSS
 * defaults keep everything flat.
 */
export function useOrbit(
  zone: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
  { maxX = 9, maxY = 13, ease = 0.085 }: { maxX?: number; maxY?: number; ease?: number } = {},
) {
  useEffect(() => {
    const z = zone.current;
    const t = target.current;
    if (!z || !t || !isFinePointer() || prefersReducedMotion()) return;
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0,
      raf = 0,
      active = false;
    const write = () => {
      t.style.setProperty('--px', cx.toFixed(4));
      t.style.setProperty('--py', cy.toFixed(4));
      t.style.setProperty('--rx', `${(-cy * maxX).toFixed(2)}deg`);
      t.style.setProperty('--ry', `${(cx * maxY).toFixed(2)}deg`);
      t.style.setProperty('--gx', `${(50 + cx * 45).toFixed(1)}%`);
      t.style.setProperty('--gy', `${(50 + cy * 45).toFixed(1)}%`);
    };
    const loop = () => {
      cx += (tx - cx) * ease;
      cy += (ty - cy) * ease;
      write();
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0005 || active ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = t.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.4)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 1.4)));
      active = true;
      kick();
    };
    const leave = () => {
      tx = ty = 0;
      active = false;
      kick();
    };
    t.dataset.orbit = 'on';
    z.addEventListener('pointermove', move);
    z.addEventListener('pointerleave', leave);
    return () => {
      z.removeEventListener('pointermove', move);
      z.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
      delete t.dataset.orbit;
    };
  }, [zone, target, maxX, maxY, ease]);
}

/* ------------------------------------------------------------------ */
/* Velocity: smoothed delta-per-frame of any scalar (scroll progress) */
/* ------------------------------------------------------------------ */

export function createVelocity(decay = 0.86) {
  let last: number | null = null;
  let v = 0;
  return {
    push(value: number) {
      if (last !== null) v = v * decay + (value - last) * (1 - decay);
      last = value;
      return v;
    },
    decay() {
      v *= decay;
      return v;
    },
    get value() {
      return v;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Count-up on first view                                             */
/* ------------------------------------------------------------------ */

export function useCountUp(ref: RefObject<HTMLElement | null>, to: number, { duration = 1400, format = (n: number) => String(Math.round(n)) } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      el.textContent = format(to);
      return;
    }
    el.textContent = format(0);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / duration);
          el.textContent = format(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, to, duration]);
}

/* ------------------------------------------------------------------ */
/* Magnetic CTA (fine pointers only)                                  */
/* ------------------------------------------------------------------ */

export function useMagnetic<T extends HTMLElement>(strength = 0.28) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointer() || prefersReducedMotion()) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate3d(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px, 0)`;
    };
    const leave = () => {
      el.style.transform = '';
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [strength]);
  return ref;
}

/* ------------------------------------------------------------------ */
/* Fly-to-bag arc                                                     */
/* ------------------------------------------------------------------ */

export function flyToBag(source: Element | null) {
  const target = document.querySelector<HTMLElement>('[data-bag-target]');
  if (!source || !target) return;
  const bump = () => {
    target.classList.remove('bump');
    void target.offsetWidth;
    target.classList.add('bump');
  };
  if (prefersReducedMotion()) return bump();

  const a = source.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const size = Math.min(a.width, a.height, 160);
  const ghost = document.createElement('div');
  ghost.className = 'fly-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  const art = source.querySelector('img')?.cloneNode(true);
  if (art) ghost.appendChild(art);
  ghost.style.width = ghost.style.height = `${size}px`;
  document.body.appendChild(ghost);

  const x0 = a.left + a.width / 2 - size / 2;
  const y0 = a.top + a.height / 2 - size / 2;
  const x1 = b.left + b.width / 2 - size / 2;
  const y1 = b.top + b.height / 2 - size / 2;
  // Quadratic Bézier with the control point lifted above both ends.
  const cxp = (x0 + x1) / 2;
  const cyp = Math.min(y0, y1) - Math.max(120, Math.abs(x1 - x0) * 0.25);
  const frames: Keyframe[] = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cxp + t ** 2 * x1;
    const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cyp + t ** 2 * y1;
    const s = 1 - t * 0.82;
    frames.push({ transform: `translate3d(${x}px, ${y}px, 0) scale(${s})`, opacity: t > 0.92 ? 0 : 1, offset: t });
  }
  const anim = ghost.animate(frames, { duration: 820, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
  anim.finished.finally(() => {
    ghost.remove();
    bump();
  });
}

/* ------------------------------------------------------------------ */
/* Focus trap + Esc + scroll lock for drawers / modals                */
/* ------------------------------------------------------------------ */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let overlayCount = 0;

export function useFocusTrap(open: boolean, ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    if (!open) return;
    const el = ref.current;
    if (!el) return;
    const previous = document.activeElement as HTMLElement | null;
    overlayCount++;
    document.body.dataset.overlay = 'open';
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;

    const first = el.querySelector<HTMLElement>('[data-autofocus]') ?? el.querySelector<HTMLElement>(FOCUSABLE) ?? el;
    requestAnimationFrame(() => first.focus({ preventScroll: true }));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (nodes.length === 0) {
        e.preventDefault();
        return;
      }
      const firstN = nodes[0];
      const lastN = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === firstN || !el.contains(document.activeElement))) {
        e.preventDefault();
        lastN.focus();
      } else if (!e.shiftKey && document.activeElement === lastN) {
        e.preventDefault();
        firstN.focus();
      }
    };
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('keydown', onKey);
      overlayCount = Math.max(0, overlayCount - 1);
      if (overlayCount === 0) {
        delete document.body.dataset.overlay;
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
      }
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, ref]);
}
