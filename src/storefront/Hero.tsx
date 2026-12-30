import { useRef } from 'react';
import { WatchArt } from '../components/WatchArt';
import { useMagnetic, useParallax } from '../lib/motion';
import { useStore } from '../store/store';

export function Hero() {
  const hero = useStore((s) => s.watches.find((w) => w.id === 'vsp-nocturne-36') ?? s.watches[0]);
  const vendorCount = useStore((s) => s.vendors.filter((v) => v.status === 'active').length);
  const dialRef = useRef<HTMLDivElement>(null);
  const cta = useMagnetic<HTMLAnchorElement>(0.3);
  useParallax(dialRef, 0.22, 0.08);

  if (!hero) return null;

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__copy">
          <p className="eyebrow">{vendorCount} independent ateliers · One collective</p>
          <h1 id="hero-title" className="display">
            Made slowly,
            <br />
            <em>by hand.</em>
            <br />
            Worn by anyone.
          </h1>
          <p className="lede">
            Dress, skeleton, diver and heritage watches from 34 to 42 mm, from independent Indian ateliers. Every piece ships from the bench where it was finished.
          </p>
          <div className="hero__ctas">
            <a
              ref={cta}
              href="#collection"
              className="btn btn--primary btn--lg glass-sheen magnetic"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore the collection
            </a>
            <a
              href="#ateliers"
              className="btn btn--ghost btn--lg"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('ateliers')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Meet the ateliers
            </a>
          </div>
          <dl className="hero__facts">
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
              <dd className="num">₹42,000</dd>
            </div>
          </dl>
        </div>
        <div className="hero__visual" aria-hidden="true">
          <div className="hero__halo" />
          <div ref={dialRef} className="hero__dial">
            <WatchArt watch={hero} dial={hero.dials[0].color} strap={hero.straps[0].color} brand="Vespera" live />
          </div>
          <p className="hero__caption">
            <span>Macro · Nocturne 36</span>
            <span>Vespera Horology, Jaipur</span>
          </p>
        </div>
      </div>
    </section>
  );
}
