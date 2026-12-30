import { useEffect, useRef, useState } from 'react';
import { KeyPhoto, WatchPhoto } from '../components/Photo';
import { VENDOR_MEDIA, GLOBAL_FALLBACK } from '../data/media';
import { prefersReducedMotion } from '../lib/format';
import { createVelocity, useReveal } from '../lib/motion';
import { selectStorefrontWatches, useStore } from '../store/store';

/**
 * (b) Atelier drop rail.
 * Wide hover screens: the section is pinned, vertical scroll scrubs the track
 * sideways, and scroll velocity tilts and skews the cards (`--vel`), easing back
 * to rest. Touch and small screens get a native scroll-snap row, with the same
 * velocity tilt driven by horizontal swipes. Reduced motion: no tilt, no pinning.
 */
export function VendorRail({ onPick }: { onPick: (vendorId: string) => void }) {
  const vendors = useStore((s) => s.vendors.filter((v) => v.status === 'active'));
  const watches = useStore(selectStorefrontWatches);
  const section = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  useReveal(section, [vendors.length]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px) and (hover: hover)');
    const decide = () => setPinned(mq.matches && !prefersReducedMotion());
    decide();
    mq.addEventListener('change', decide);
    return () => mq.removeEventListener('change', decide);
  }, []);

  useEffect(() => {
    const sec = section.current;
    const tr = track.current;
    const vp = viewport.current;
    if (!sec || !tr || !vp || prefersReducedMotion()) return;
    const vel = createVelocity(0.82);
    let raf = 0;
    let distance = 0;

    const writeVel = (v: number) => tr.style.setProperty('--vel', Math.max(-1, Math.min(1, v)).toFixed(3));
    const settle = () => {
      const v = vel.decay();
      writeVel(v * 60);
      raf = Math.abs(v) > 0.0004 ? requestAnimationFrame(settle) : 0;
    };

    if (pinned) {
      const measure = () => {
        distance = Math.max(0, tr.scrollWidth - vp.clientWidth);
        sec.style.height = `${window.innerHeight + distance}px`;
        tick();
      };
      const tick = () => {
        const r = sec.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        const p = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
        tr.style.transform = `translate3d(${(-p * distance).toFixed(1)}px,0,0)`;
        sec.style.setProperty('--p', p.toFixed(3));
        writeVel(vel.push(p) * 60);
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(settle);
      };
      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(tr);
      const onScroll = () => requestAnimationFrame(tick);
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', measure);
      return () => {
        ro.disconnect();
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', measure);
        cancelAnimationFrame(raf);
        sec.style.height = '';
        tr.style.transform = '';
        tr.style.removeProperty('--vel');
      };
    }

    // Native row: velocity from horizontal scroll.
    const onScroll = () => {
      const max = Math.max(1, vp.scrollWidth - vp.clientWidth);
      writeVel(vel.push(vp.scrollLeft / max) * 40);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(settle);
    };
    vp.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      vp.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      tr.style.removeProperty('--vel');
    };
  }, [pinned, vendors.length]);

  return (
    <section ref={section} id="ateliers" className={pinned ? 'rail rail--pinned' : 'rail'} aria-labelledby="rail-title">
      <div className="rail__sticky">
        <div className="container rail__head">
          <div>
            <p className="eyebrow">Atelier drops</p>
            <h2 id="rail-title" className="section-title">
              Five benches. <em>Five points of view.</em>
            </h2>
          </div>
          <p className="rail__intro muted">
            Each atelier designs, finishes and ships its own pieces. Scroll through this season’s drops, then shop one atelier’s bench.
          </p>
          <div className="rail__progress" aria-hidden="true">
            <span />
          </div>
        </div>
        <div ref={viewport} className="rail__viewport">
          <div ref={track} className="rail__track" role="list">
            {vendors.map((v, i) => {
              const own = watches.filter((w) => w.vendorId === v.id);
              const feature = own.find((w) => w.drop) ?? own[0];
              const drops = own.filter((w) => w.drop).length;
              return (
                <article key={v.id} className="rail-card" role="listitem" data-reveal data-cursor="Atelier" style={{ ['--vendor' as string]: v.accent }}>
                  <div className="rail-card__art">
                    <KeyPhoto
                      photo={VENDOR_MEDIA[v.id] ?? GLOBAL_FALLBACK}
                      alt={`${v.name}, ${v.city}: atelier photograph`}
                      className="rail-card__photo"
                      sizes="(max-width: 900px) 80vw, 30vw"
                    />
                    {drops > 0 && <span className="drop-sticker">{drops} new drop{drops > 1 ? 's' : ''}</span>}
                    {feature && (
                      <span className="rail-card__feature">
                        <WatchPhoto watch={feature} className="rail-card__thumb" ratio="1 / 1" sizes="96px" alt={`${feature.title} thumbnail`} />
                        <span>
                          <span className="rail-card__feature-label">Featured</span>
                          <strong>{feature.title}</strong>
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="rail-card__body">
                    <p className="rail-card__index num">0{i + 1}</p>
                    <h3>{v.name}</h3>
                    <p className="muted">
                      {v.city} · Est. {v.founded}
                    </p>
                    <p>{v.tagline}</p>
                    <button type="button" className="btn btn--ghost btn--sm glass-sheen rail-card__cta" onClick={() => onPick(v.id)}>
                      Shop {own.length} piece{own.length === 1 ? '' : 's'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
