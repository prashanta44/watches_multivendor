import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './format';

/**
 * Tiny hash router. It owns its own store (instead of waiting on `hashchange`)
 * so that a navigation can be flushed synchronously inside
 * `document.startViewTransition`, which the shared-element morph relies on.
 */

const read = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

let path = read();
const listeners = new Set<() => void>();
const scrollMemory = new Map<string, number>();

function commit(next: string) {
  path = next;
  listeners.forEach((l) => l());
}

window.addEventListener('popstate', () => {
  const next = read();
  runTransition(() => {
    commit(next);
    const y = scrollMemory.get(next) ?? 0;
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }));
  });
});

export function useRoute() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => path,
  );
}

export function match(pattern: string, p: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean);
  const b = p.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

function runTransition(fn: () => void, useVT = true) {
  if (useVT && document.startViewTransition && !prefersReducedMotion()) {
    document.startViewTransition(() => flushSync(fn));
  } else {
    fn();
  }
}

export interface NavigateOptions {
  replace?: boolean;
  /** Use the View Transitions API for this navigation (shared-element morph). */
  transition?: boolean;
  /** Keep the current scroll position (for example, a filter change). */
  keepScroll?: boolean;
  /** Runs before the old-state snapshot is captured, e.g. to tag the shared element on the card. */
  before?: () => void;
}

export function navigate(to: string, opts: NavigateOptions = {}) {
  if (to === path) return;
  scrollMemory.set(path, window.scrollY);
  const url = `#${to}`;
  if (opts.replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  opts.before?.();
  runTransition(() => {
    commit(to);
    if (!opts.keepScroll) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, opts.transition !== false);
}
