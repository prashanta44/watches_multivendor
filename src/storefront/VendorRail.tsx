import { useEffect, useRef, useState } from 'react';
import { WatchArt } from '../components/WatchArt';
import { prefersReducedMotion } from '../lib/format';
import { useReveal } from '../lib/motion';
import { selectStorefrontWatches, useStore } from '../store/store';

/**
 * Horizontal "atelier drop" rail. On wide screens with motion allowed, the
 * section is pinned and vertical scroll drives the track sideways. On touch and
 * small screens, and under reduced motion, it becomes a native scroll-snap row.
 */
export function VendorRail({ onPick }: { onPick: (vendorId: string) => void }) {
  const vendors = useStore((s) => s.vendors.filter((v) => v.status === 'active'));
  const watches = useStore(selectStorefrontWatches);
  const section = useRef<HTMLElement>(null);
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
    if (!pinned || !sec || !tr) {
      if (sec) sec.style.height = '';
      if (tr) tr.style.transform = '';
      return;
    }
    let distance = 0;
    let raf = 0;
    const measure = () => {
      distance = Math.max(0, tr.scrollWidth - tr.parentElement!.clientWidth);
      sec.style.height = `${window.innerHeight + distance}px`;
      tick();
    };
    const tick = () => {
      raf = 0;
      const r = sec.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
      tr.style.transform = `translate3d(${(-p * distance).toFixed(1)}px,0,0)`;
      sec.style.setProperty('--p', p.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(tr);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(raf);
      sec.style.height = '';
      tr.style.transform = '';
    };
  }, [pinned, vendors.length]);

  return (
    <section ref={section} id="ateliers" className={pinned ? 'rail rail--pinned' : 'rail'} aria-labelledby="rail-title">
      <div className="rail__sticky">
        <div className="container rail__head">
          <p className="eyebrow">Atelier drops</p>
          <h2 id="rail-title" className="section-title">
            Five benches. <em>Five points of view.</em>
          </h2>
          <div className="rail__progress" aria-hidden="true">
            <span />
          </div>
        </div>
        <div className="rail__viewport">
          <div ref={track} className="rail__track" role="list">
            {vendors.map((v, i) => {
              const own = watches.filter((w) => w.vendorId === v.id);
              const feature = own.find((w) => w.drop) ?? own[0];
              const drops = own.filter((w) => w.drop).length;
              return (
                <article key={v.id} className="rail-card" role="listitem" data-reveal style={{ ['--vendor' as string]: v.accent }}>
                  <div className="rail-card__art" aria-hidden="true">
                    {feature && <WatchArt watch={feature} dial={feature.dials[0].color} strap={feature.straps[0].color} brand={v.name.split(' ')[0]} />}
                    {drops > 0 && <span className="drop-sticker">{drops} new drop{drops > 1 ? 's' : ''}</span>}
                  </div>
                  <div className="rail-card__body">
                    <p className="rail-card__index num">0{i + 1}</p>
                    <h3>{v.name}</h3>
                    <p className="muted">
                      {v.city} · Est. {v.founded}
                    </p>
                    <p>{v.tagline}</p>
                    <button type="button" className="btn btn--ghost btn--sm glass-sheen" data-cursor="View" onClick={() => onPick(v.id)}>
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
