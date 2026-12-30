import { useRef } from 'react';
import { Icon } from '../components/common';
import { KeyPhoto } from '../components/Photo';
import { SECTION_MEDIA } from '../data/media';
import { useCountUp, useReveal } from '../lib/motion';
import { useStore } from '../store/store';

const PILLARS = [
  {
    icon: 'check',
    title: 'Authenticity, signed',
    body: 'Every watch ships with an atelier-signed certificate, its serial number, and the name of the watchmaker who regulated it.',
  },
  {
    icon: 'box',
    title: 'Insured, per-atelier dispatch',
    body: 'Each atelier ships its own parcel, fully insured and tracked from its bench to your door.',
  },
  {
    icon: 'reset',
    title: '14-day returns',
    body: 'If it doesn’t suit your wrist, send it back unworn within 14 days for a full refund.',
  },
  {
    icon: 'user',
    title: '2-year atelier warranty',
    body: 'Servicing is done by the atelier that built the watch, not a third party.',
  },
];

/** (f) Collector trust strip: count-up stats, staggered pillars and a slow atelier marquee. */
export function TrustStrip() {
  const vendors = useStore((s) => s.vendors.filter((v) => v.status === 'active'));
  const pieces = useStore((s) => s.watches.length);
  const root = useRef<HTMLElement>(null);
  const a = useRef<HTMLSpanElement>(null);
  const b = useRef<HTMLSpanElement>(null);
  const c = useRef<HTMLSpanElement>(null);
  useCountUp(a, vendors.length, { duration: 900 });
  useCountUp(b, pieces, { duration: 1200 });
  const avgDispatch = vendors.length ? vendors.reduce((s, v) => s + v.dispatchDays, 0) / vendors.length : 0;
  useCountUp(c, avgDispatch, { duration: 1400, format: (n) => n.toFixed(1) });
  useReveal(root, []);

  const marquee = vendors.map((v) => `${v.name} · ${v.city}`);

  return (
    <section ref={root} className="trust" aria-labelledby="trust-title">
      <div className="container trust__grid">
        <div className="trust__media" data-reveal>
          <KeyPhoto photo={SECTION_MEDIA.trust} ratio="4 / 3" className="trust__photo" sizes="(max-width: 900px) 92vw, 40vw" />
          <dl className="trust__stats">
            <div>
              <dt>Ateliers</dt>
              <dd className="num">
                <span ref={a}>{vendors.length}</span>
              </dd>
            </div>
            <div>
              <dt>Pieces</dt>
              <dd className="num">
                <span ref={b}>{pieces}</span>
              </dd>
            </div>
            <div>
              <dt>Days to dispatch</dt>
              <dd className="num">
                <span ref={c}>{avgDispatch.toFixed(1)}</span>
              </dd>
            </div>
          </dl>
        </div>
        <div className="trust__copy">
          <p className="eyebrow" data-reveal>
            Collector trust
          </p>
          <h2 id="trust-title" className="section-title" data-reveal>
            Bought once. <em>Kept for life.</em>
          </h2>
          <ul className="trust__pillars">
            {PILLARS.map((p) => (
              <li key={p.title} data-reveal>
                <span className="trust__icon" aria-hidden="true">
                  <Icon name={p.icon} size={20} />
                </span>
                <div>
                  <h3>{p.title}</h3>
                  <p className="muted">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="marquee" aria-label={`Ateliers: ${marquee.join(', ')}`}>
        <div className="marquee__track" aria-hidden="true">
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i}>
              {m}
              <span className="marquee__dot">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
