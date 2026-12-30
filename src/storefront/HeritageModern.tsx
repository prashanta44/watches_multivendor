import { useRef } from 'react';
import { KeyPhoto } from '../components/Photo';
import { SECTION_MEDIA } from '../data/media';
import { useScrollProgress } from '../lib/motion';

/**
 * (e) Split-screen Heritage vs. Modern.
 * Pinned. Scroll progress drives `--p`:
 *   0.00–0.55  a curtain slides the Modern panel in over Heritage, stopping at the split
 *   0.40–0.85  an iris opens on the centre medallion
 *   0.55–1.00  copy columns rise in
 * Stacks vertically on small screens (the curtain wipes upward). Static under reduced motion.
 */
export function HeritageModern() {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref);

  return (
    <section ref={ref} className="hvm" aria-labelledby="hvm-title">
      <div className="hvm__sticky">
        <div className="hvm__panel hvm__panel--heritage">
          <KeyPhoto photo={SECTION_MEDIA.heritage} className="hvm__photo" hires sizes="100vw" />
          <div className="hvm__copy">
            <p className="eyebrow">Heritage</p>
            <h3>Verge, enamel, patience.</h3>
            <p>Pair-case pocket watches, railway dials and field watches. Halden reissues archive designs with today’s seals and sapphire.</p>
          </div>
        </div>
        <div className="hvm__panel hvm__panel--modern">
          <KeyPhoto photo={SECTION_MEDIA.modern} className="hvm__photo" hires sizes="100vw" />
          <div className="hvm__copy">
            <p className="eyebrow">Modern</p>
            <h3>Ceramic, titanium, open hearts.</h3>
            <p>High-beat calibres, flying tourbillons and 300 m ceramic divers. Orrery and Marrow &amp; Tide push the material forward.</p>
          </div>
        </div>
        <div className="hvm__center">
          <div className="hvm__iris" aria-hidden="true">
            <KeyPhoto photo="movement-innards" className="hvm__iris-photo" sizes="240px" alt="" />
          </div>
          <h2 id="hvm-title" className="hvm__title">
            Heritage <em>&amp;</em> Modern
          </h2>
          <p className="hvm__sub">Two traditions, one collective.</p>
        </div>
      </div>
    </section>
  );
}
