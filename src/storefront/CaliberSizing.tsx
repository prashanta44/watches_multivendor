import { useId, useMemo, useRef, useState } from 'react';
import { KeyPhoto } from '../components/Photo';
import { SECTION_MEDIA } from '../data/media';
import { cx, prefersReducedMotion } from '../lib/format';
import { useScrollProgress } from '../lib/motion';
import { navigate } from '../lib/router';
import { selectStorefrontWatches, useStore } from '../store/store';

/**
 * Hotspots are placed in each photo's own coordinates (0..1), measured on the
 * actual images, then mapped through the 4:3 object-fit: cover crop.
 */
const BOX = 4 / 3;
const PARTS = [
  {
    k: 'Mainspring & gear train',
    t: 'A coiled ribbon of alloy in the barrel stores 40 to 80 hours of energy. The train steps it down, so seconds, minutes and hours each turn at the right rate.',
    aspect: 1.5,
    hotspots: [
      { x: 0.44, y: 0.52, label: 'Barrel' },
      { x: 0.49, y: 0.63, label: 'Ratchet wheel' },
      { x: 0.53, y: 0.36, label: 'Balance' },
    ],
  },
  {
    k: 'Escapement & balance',
    t: 'The balance and hairspring swing 3 to 4 times a second. Jewelled pivots keep friction low, and each atelier regulates them by hand.',
    aspect: 1.212,
    hotspots: [
      { x: 0.15, y: 0.47, label: 'Balance & hairspring' },
      { x: 0.62, y: 0.44, label: 'Jewel bearing' },
      { x: 0.38, y: 0.4, label: 'Train wheel' },
    ],
  },
  {
    k: 'Finishing',
    t: 'Polished steel levers, gilt plates and blued screws are finished by hand. On a repeater, these levers sound the time on gongs.',
    aspect: 1.333,
    hotspots: [
      { x: 0.65, y: 0.5, label: 'Polished steel' },
      { x: 0.34, y: 0.55, label: 'Gilt bridge' },
      { x: 0.16, y: 0.67, label: 'Jewel setting' },
    ],
  },
];

/** Map image-space (0..1) to box-space (%) for object-fit: cover, centred. */
function toBox(x: number, y: number, aspect: number) {
  if (aspect > BOX) {
    const vis = BOX / aspect;
    return { left: ((x - (1 - vis) / 2) / vis) * 100, top: y * 100 };
  }
  const vis = aspect / BOX;
  return { left: x * 100, top: ((y - (1 - vis) / 2) / vis) * 100 };
}
const WRISTS = [
  { cm: 15, label: '15 cm' },
  { cm: 16.5, label: '16.5 cm' },
  { cm: 18, label: '18 cm' },
];

/** Top-of-wrist width in mm, roughly circumference × 0.36. */
const wristWidthMm = (cm: number) => cm * 10 * 0.36;
const estLugToLug = (mm: number) => Math.round(mm * 1.17 + 1);

function verdict(l2l: number, wristCm: number) {
  const r = l2l / wristWidthMm(wristCm);
  if (r < 0.74) return { label: 'Discreet', note: 'Sits well inside the wrist and slides under a cuff.' };
  if (r < 0.84) return { label: 'Balanced', note: 'Classic proportions, with the lugs well inside the wrist edges.' };
  if (r <= 0.92) return { label: 'Bold', note: 'A confident presence, with the lugs close to the wrist edges.' };
  return { label: 'Oversized', note: 'The lugs may overhang. Try a shorter lug-to-lug or a smaller case.' };
}

/**
 * (c) Pinned calibre and unisex sizing.
 * Phase 1 (scroll 0 to 0.55): real movement macros cross-fade through three
 * anatomy stages, with hotspots. Phase 2 (0.55 to 1): the sizing panel. Scroll
 * scrubs the case size from 34 to 42 mm until the visitor takes the slider.
 */
export function CaliberSizing() {
  const ref = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  const [manualMm, setManualMm] = useState<number | null>(null);
  const [wrist, setWrist] = useState(16.5);
  const sliderId = useId();
  // Reduced motion: no pinning, so both panels are shown (and interactive) in normal flow.
  const [staticLayout] = useState(prefersReducedMotion);
  const watches = useStore(selectStorefrontWatches);

  useScrollProgress(ref, (v) => setP((prev) => (Math.abs(prev - v) > 0.004 ? v : prev)));

  const phase = p < 0.55 ? 0 : 1;
  const part = Math.min(PARTS.length - 1, Math.floor((p / 0.55) * PARTS.length));
  const scrubbedMm = Math.round((34 + Math.min(1, Math.max(0, (p - 0.58) / 0.36)) * 8) * 2) / 2;
  const mm = manualMm ?? scrubbedMm;
  const l2l = estLugToLug(mm);
  const fit = verdict(l2l, wrist);
  const ringPct = mm * 0.86 * (16.5 / wrist);

  const matches = useMemo(() => watches.filter((w) => Math.abs(w.caseMm - mm) <= 1).slice(0, 4), [watches, mm]);

  return (
    <section ref={ref} className="caliber" aria-labelledby="caliber-title" data-phase={phase}>
      <div className="caliber__sticky">
        <div className="container caliber__grid">
          {/* Phase 1: anatomy */}
          <div className={cx('caliber__panel caliber__panel--anatomy', phase === 0 && 'is-active')} aria-hidden={!staticLayout && phase !== 0}>
            <div className="caliber__visual">
              {SECTION_MEDIA.caliber.map((photo, i) => (
                <KeyPhoto
                  key={photo}
                  photo={photo}
                  className={cx('caliber__photo', i === part && 'is-active')}
                  sizes="(max-width: 900px) 92vw, 48vw"
                  hires
                  alt={i === part ? undefined : ''}
                />
              ))}
              {PARTS[part].hotspots.map((h) => (
                <span key={PARTS[part].k + h.label} className="hotspot" style={{ left: `${toBox(h.x, h.y, PARTS[part].aspect).left}%`, top: `${toBox(h.x, h.y, PARTS[part].aspect).top}%` }}>
                  <span className="hotspot__dot" aria-hidden="true" />
                  <span className="hotspot__label">{h.label}</span>
                </span>
              ))}
            </div>
            <div className="caliber__copy">
              <p className="eyebrow">Inside the calibre</p>
              <h2 id="caliber-title" className="section-title">
                Three stages. <em>One heartbeat.</em>
              </h2>
              <ol className="caliber__steps">
                {PARTS.map((s, i) => (
                  <li key={s.k} className={cx('caliber__step', i === part && 'is-active', i < part && 'is-past')} aria-current={i === part ? 'step' : undefined}>
                    <span className="num">0{i + 1}</span>
                    <div>
                      <h3>{s.k}</h3>
                      <p>{s.t}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Phase 2: sizing */}
          <div className={cx('caliber__panel caliber__panel--sizing', phase === 1 && 'is-active')} aria-hidden={!staticLayout && phase !== 1} inert={!staticLayout && phase !== 1}>
            <div className="sizing__visual">
              <KeyPhoto photo={SECTION_MEDIA.sizingWrist} ratio="3 / 2" className="sizing__photo" sizes="(max-width: 900px) 92vw, 50vw" alt="Watch worn on a wrist, used as the sizing reference" />
              <span className="sizing__ring" style={{ width: `${ringPct}%` }} aria-hidden="true">
                <span className="sizing__ring-label num">{mm} mm</span>
              </span>
              <span className="sizing__note">Approximate preview on a {wrist} cm wrist</span>
            </div>
            <div className="caliber__copy sizing__copy">
              <p className="eyebrow">Unisex sizing</p>
              <h2 className="section-title">
                Find your size. <em>34 to 42 mm.</em>
              </h2>
              <p className="muted">
                Case diameter is only half the story. Lug-to-lug, the distance from tip to tip, decides whether a watch sits inside your wrist.
              </p>
              <div className="sizing__controls">
                <label htmlFor={sliderId} className="sizing__label">
                  Case diameter <strong className="num">{mm} mm</strong>
                </label>
                <input
                  id={sliderId}
                  type="range"
                  min={34}
                  max={42}
                  step={0.5}
                  value={mm}
                  onChange={(e) => setManualMm(Number(e.target.value))}
                  className="range"
                  style={{ ['--fill' as string]: `${((mm - 34) / 8) * 100}%` }}
                  aria-valuetext={`${mm} millimetres`}
                />
                <div className="sizing__scale num" aria-hidden="true">
                  <span>34</span>
                  <span>38</span>
                  <span>42</span>
                </div>
                <fieldset className="sizing__wrists">
                  <legend>Wrist</legend>
                  {WRISTS.map((w) => (
                    <label key={w.cm} className={cx('chip', wrist === w.cm && 'is-active')}>
                      <input type="radio" name="wrist" className="visually-hidden" checked={wrist === w.cm} onChange={() => setWrist(w.cm)} />
                      {w.label}
                    </label>
                  ))}
                </fieldset>
              </div>
              <dl className="sizing__readout num">
                <div>
                  <dt>Est. lug-to-lug</dt>
                  <dd>{l2l} mm</dd>
                </div>
                <div>
                  <dt>Wrist top width</dt>
                  <dd>{Math.round(wristWidthMm(wrist))} mm</dd>
                </div>
                <div>
                  <dt>Fit</dt>
                  <dd className="sizing__verdict">{fit.label}</dd>
                </div>
              </dl>
              <p className="sizing__fitnote" aria-live="polite">
                {fit.note}
              </p>
              {matches.length > 0 && (
                <p className="sizing__matches">
                  Near {mm} mm:{' '}
                  {matches.map((w, i) => (
                    <span key={w.id}>
                      {i > 0 && ', '}
                      <a
                        href={`#/watch/${w.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/watch/${w.id}`);
                        }}
                      >
                        {w.title}
                      </a>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="container" aria-hidden="true">
          <div className="caliber__bar">
            <span style={{ transform: `scaleX(${p.toFixed(3)})` }} />
          </div>
        </div>
      </div>
    </section>
  );
}
