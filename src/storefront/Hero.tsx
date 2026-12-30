import { useEffect, useRef, useState } from 'react';
import { KeyPhoto } from '../components/Photo';
import { HERO_ANGLES } from '../data/media';
import { cx, prefersReducedMotion } from '../lib/format';
import { useMagnetic, useOrbit } from '../lib/motion';
import { useStore } from '../store/store';

/**
 * (a) Pointer-reactive hero.
 * Layers, back to front: depth shadow, photo plate (3D tilt), specular sweep
 * (follows the pointer, plus a periodic sweep), floating spec chips (deeper
 * parallax). An angle switcher cross-fades between four real photographs.
 * The headline reveals line by line with clip-path.
 */
export function Hero() {
  const vendorCount = useStore((s) => s.vendors.filter((v) => v.status === 'active').length);
  const minPrice = useStore((s) => Math.min(...s.watches.map((w) => w.priceINR)));
  const zone = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cta = useMagnetic<HTMLAnchorElement>(0.3);
  const [angle, setAngle] = useState(0);
  const [revealed, setRevealed] = useState(false);
  useOrbit(zone, stage);

  useEffect(() => {
    const id = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const choose = (i: number) => {
    if (i === angle) return;
    setAngle(i);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (angle + (e.key === 'ArrowRight' ? 1 : -1) + HERO_ANGLES.length) % HERO_ANGLES.length;
    choose(next);
    (e.currentTarget.querySelectorAll('button')[next] as HTMLButtonElement)?.focus();
  };

  const scrollTo = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <section ref={zone} className={cx('hero', revealed && 'is-revealed')} aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__copy">
          <p className="eyebrow reveal-line" style={{ ['--d' as string]: 0 }}>
            <span>{vendorCount} independent ateliers · one collective</span>
          </p>
          <h1 id="hero-title" className="display">
            <span className="reveal-line" style={{ ['--d' as string]: 1 }}>
              <span>Made slowly,</span>
            </span>
            <span className="reveal-line" style={{ ['--d' as string]: 2 }}>
              <span>
                <em>by hand.</em>
              </span>
            </span>
            <span className="reveal-line" style={{ ['--d' as string]: 3 }}>
              <span>Worn by anyone.</span>
            </span>
          </h1>
          <p className="lede reveal-fade" style={{ ['--d' as string]: 4 }}>
            Dress, skeleton, diver and heritage watches from 34 to 42 mm, made by independent Indian ateliers. Every piece ships from the bench where it was finished.
          </p>
          <div className="hero__ctas reveal-fade" style={{ ['--d' as string]: 5 }}>
            <a ref={cta} href="#collection" className="btn btn--primary btn--lg glass-sheen magnetic" onClick={scrollTo('collection')}>
              Explore the collection
            </a>
            <a href="#ateliers" className="btn btn--ghost btn--lg" onClick={scrollTo('ateliers')}>
              Meet the ateliers
            </a>
          </div>
          <dl className="hero__facts reveal-fade" style={{ ['--d' as string]: 6 }}>
            <div>
              <dt>Case sizes</dt>
              <dd className="num">34–42 mm</dd>
            </div>
            <div>
              <dt>Movements</dt>
              <dd>Automatic · Manual · Quartz</dd>
            </div>
            <div>
              <dt>From</dt>
              <dd className="num">₹{minPrice.toLocaleString('en-IN')}</dd>
            </div>
          </dl>
        </div>

        <div className="showcase">
          <div ref={stage} className="showcase__stage" data-cursor="Orbit">
            <div className="showcase__shadow" aria-hidden="true" />
            <div className="showcase__plate">
              {HERO_ANGLES.map((a, i) => (
                <KeyPhoto
                  key={a.id}
                  photo={a.photo}
                  className={cx('showcase__photo', i === angle && 'is-active')}
                  priority={i === 0}
                  hires
                  sizes="(max-width: 900px) 92vw, 46vw"
                  alt={i === angle ? undefined : ''}
                />
              ))}
              <span className="showcase__sheen" aria-hidden="true" />
              <span className="showcase__sweep" aria-hidden="true" />
            </div>
            <div className="showcase__chips" aria-hidden="true">
              <span className="chip-float chip-float--a">
                <strong className="num">34–42</strong> mm
              </span>
              <span className="chip-float chip-float--b">
                <strong>5</strong> ateliers
              </span>
            </div>
          </div>
          <div className="showcase__bar">
            <div className="angle-switch" role="tablist" aria-label="Showcase angle" onKeyDown={onKey}>
              {HERO_ANGLES.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={i === angle}
                  tabIndex={i === angle ? 0 : -1}
                  className={cx('angle-switch__btn', i === angle && 'is-active')}
                  onClick={() => choose(i)}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <p className="showcase__caption" aria-live="polite">
              {HERO_ANGLES[angle].caption}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
