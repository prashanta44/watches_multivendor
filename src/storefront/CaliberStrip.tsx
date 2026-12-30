import { useRef, useState } from 'react';
import { WatchArt } from '../components/WatchArt';
import { cx } from '../lib/format';
import { useScrollProgress } from '../lib/motion';
import { useStore } from '../store/store';

const STEPS = [
  { k: 'Mainspring', t: 'A coiled ribbon of alloy stores the energy. One full wind gives 40 to 80 hours of reserve, depending on the calibre.' },
  { k: 'Gear train', t: 'Four wheels step that energy down, so seconds, minutes and hours each turn at the right rate.' },
  { k: 'Escapement', t: 'The pallet fork and escape wheel release the energy in small, even pulses. This is the tick you hear.' },
  { k: 'Balance wheel', t: 'The balance swings back and forth at 3 to 4 Hz. Each atelier regulates it by hand before the watch ships.' },
  { k: 'Rotor', t: 'On automatics, a weighted rotor winds the mainspring as your wrist moves. Hand-wound pieces leave it out to stay thinner.' },
];

/** Pinned anatomy strip. Scroll progress (--p) turns the movement and steps through the parts. */
export function CaliberStrip() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const w = useStore((s) => s.watches.find((x) => x.id === 'ow-orrery-skeleton-40') ?? s.watches[0]);
  useScrollProgress(ref, (p) => {
    const i = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
    setActive((prev) => (prev === i ? prev : i));
  });
  if (!w) return null;

  return (
    <section ref={ref} className="caliber" aria-labelledby="caliber-title">
      <div className="caliber__sticky">
        <div className="container caliber__grid">
          <div className="caliber__visual" aria-hidden="true">
            <div className="caliber__rotor">
              <WatchArt watch={{ ...w, movement: 'Automatic' }} dial="#2a2724" strap="transparent" view="caseback" live bare />
            </div>
            <div className="caliber__ring" />
          </div>
          <div className="caliber__copy">
            <p className="eyebrow">Inside the calibre</p>
            <h2 id="caliber-title" className="section-title">
              Five parts. <em>One heartbeat.</em>
            </h2>
            <ol className="caliber__steps">
              {STEPS.map((s, i) => (
                <li key={s.k} className={cx('caliber__step', i === active && 'is-active', i < active && 'is-past')} aria-current={i === active ? 'step' : undefined}>
                  <span className="num">0{i + 1}</span>
                  <div>
                    <h3>{s.k}</h3>
                    <p>{s.t}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="caliber__bar" aria-hidden="true">
              <span />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
