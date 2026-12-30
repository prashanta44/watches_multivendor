import { useId, useState, type CSSProperties } from 'react';
import type { Watch } from '../data/types';

/**
 * Procedural watch renders. Every SKU gets consistent, art-directed imagery
 * without any network dependency; an uploaded photo (watch.image) replaces
 * the dial view and falls back here when it fails to load.
 */

export type ArtView = 'dial' | 'caseback' | 'lume' | 'wrist';

type ArtWatch = Pick<Watch, 'caseMm' | 'lugToLugMm' | 'complication' | 'category' | 'movement'>;

interface Props {
  watch: ArtWatch;
  dial: string;
  strap: string;
  brand?: string;
  view?: ArtView;
  /** Animate the seconds hand / balance (disabled under reduced motion via CSS). */
  live?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
  /** Hide strap and lugs (for the caseback anatomy view). */
  bare?: boolean;
}

function lum(hex: string) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function gearPath(cx: number, cy: number, r: number, teeth: number, depth: number) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / (teeth * 2);
  for (let i = 0; i < teeth * 2; i++) {
    const rr = i % 2 === 0 ? r : r - depth;
    const a0 = i * step;
    const a1 = a0 + step;
    pts.push(`${cx + rr * Math.cos(a0)},${cy + rr * Math.sin(a0)}`);
    pts.push(`${cx + rr * Math.cos(a1)},${cy + rr * Math.sin(a1)}`);
  }
  return `M${pts.join('L')}Z`;
}

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

export function WatchArt({ watch, dial, strap, brand, view = 'dial', live, className, style, title, bare }: Props) {
  const uid = useId().replace(/:/g, '');
  const id = (s: string) => `${uid}-${s}`;
  const C = 200;

  const wrist = view === 'wrist';
  // Scale: dial views fill the frame; wrist view is true-to-scale at 4px/mm.
  const R = wrist ? watch.caseMm * 2 : 96 + (watch.caseMm - 34) * 4;
  const l2l = wrist ? watch.lugToLugMm * 4 : R * 2 * (watch.lugToLugMm / watch.caseMm);
  const dialR = R * 0.8;
  const dark = lum(dial) < 0.45;
  const ink = dark ? '#f1e9da' : '#1d1b19';
  const lumeView = view === 'lume';
  const marker = lumeView ? '#bff5d6' : ink;
  const isDiver = watch.complication === 'Dive bezel';
  const isGMT = watch.complication === 'GMT';
  const isSkeleton = watch.complication === 'Skeleton' || watch.complication === 'Tourbillon';
  const jewel = watch.category === 'Jewelry';
  const heritage = watch.category === 'Heritage';
  const strapW = R * 1.02;

  const hands = (
    <g className={live ? 'wa-live' : undefined}>
      {/* hour */}
      <g transform={`rotate(-58 ${C} ${C})`}>
        <path
          d={`M${C - 4.5} ${C + 14} L${C - 3.2} ${C - dialR * 0.5} L${C} ${C - dialR * 0.56} L${C + 3.2} ${C - dialR * 0.5} L${C + 4.5} ${C + 14}Z`}
          fill={lumeView ? '#c9ffe0' : ink}
          filter={lumeView ? `url(#${id('glow')})` : undefined}
        />
      </g>
      {/* minute */}
      <g transform={`rotate(62 ${C} ${C})`}>
        <path
          d={`M${C - 3.4} ${C + 18} L${C - 2.2} ${C - dialR * 0.82} L${C} ${C - dialR * 0.88} L${C + 2.2} ${C - dialR * 0.82} L${C + 3.4} ${C + 18}Z`}
          fill={lumeView ? '#c9ffe0' : ink}
          filter={lumeView ? `url(#${id('glow')})` : undefined}
        />
      </g>
      {isGMT && (
        <g transform={`rotate(140 ${C} ${C})`}>
          <line x1={C} y1={C} x2={C} y2={C - dialR * 0.9} stroke="#e08a2e" strokeWidth={2} />
          <path d={`M${C - 7} ${C - dialR * 0.8} L${C} ${C - dialR * 0.95} L${C + 7} ${C - dialR * 0.8}Z`} fill="#e08a2e" />
        </g>
      )}
      {/* seconds */}
      {watch.complication !== 'Small seconds' && watch.movement !== 'Quartz' && (
        <g className="wa-seconds" style={{ transformOrigin: `${C}px ${C}px` }}>
          <line x1={C} y1={C + 24} x2={C} y2={C - dialR * 0.92} stroke={lumeView ? '#9fe8c0' : '#c0582f'} strokeWidth={1.4} />
        </g>
      )}
      <circle cx={C} cy={C} r={5} fill={lumeView ? '#9fe8c0' : ink} />
      <circle cx={C} cy={C} r={2} fill={lumeView ? '#0b0f0d' : '#c0582f'} />
    </g>
  );

  const indices = Array.from({ length: 12 }, (_, i) => {
    const deg = i * 30;
    if (heritage && i % 3 === 0) {
      const [x, y] = polar(C, C, dialR * 0.74, deg);
      return (
        <text
          key={i}
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Fraunces, Georgia, serif"
          fontSize={R * 0.2}
          fill={marker}
          filter={lumeView ? `url(#${id('glow')})` : undefined}
        >
          {i === 0 ? 12 : i}
        </text>
      );
    }
    if (isDiver) {
      const [x, y] = polar(C, C, dialR * 0.82, deg);
      return i % 3 === 0 ? (
        <rect
          key={i}
          x={x - 4}
          y={y - 11}
          width={8}
          height={22}
          rx={2}
          transform={`rotate(${deg} ${x} ${y})`}
          fill={lumeView ? '#c9ffe0' : '#efe7d6'}
          stroke={dark ? 'none' : '#2a2623'}
          strokeWidth={1}
          filter={lumeView ? `url(#${id('glow')})` : undefined}
        />
      ) : (
        <circle key={i} cx={x} cy={y} r={6} fill={lumeView ? '#c9ffe0' : '#efe7d6'} stroke={dark ? 'none' : '#2a2623'} strokeWidth={1} filter={lumeView ? `url(#${id('glow')})` : undefined} />
      );
    }
    const [x1, y1] = polar(C, C, dialR * 0.9, deg);
    const [x2, y2] = polar(C, C, dialR * (i % 3 === 0 ? 0.7 : 0.78), deg);
    return (
      <line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={jewel ? '#d9b46a' : marker}
        strokeWidth={i % 3 === 0 ? 4 : 2.2}
        strokeLinecap="round"
        filter={lumeView ? `url(#${id('glow')})` : undefined}
      />
    );
  });

  const minuteTrack = !lumeView && (
    <g opacity={0.55}>
      {Array.from({ length: 60 }, (_, i) => {
        if (i % 5 === 0 && !heritage) return null;
        const [x1, y1] = polar(C, C, dialR * 0.96, i * 6);
        const [x2, y2] = polar(C, C, dialR * 0.92, i * 6);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={1} />;
      })}
    </g>
  );

  const bezel = (() => {
    if (isDiver)
      return (
        <g>
          <circle cx={C} cy={C} r={R * 0.97} fill={`url(#${id('bezel')})`} />
          {Array.from({ length: 60 }, (_, i) => {
            const long = i % 5 === 0;
            if (i > 15 && !long) return null;
            const [x1, y1] = polar(C, C, R * 0.95, i * 6);
            const [x2, y2] = polar(C, C, R * (long ? 0.84 : 0.88), i * 6);
            return i === 0 ? null : <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e9e0cc" strokeWidth={long ? 3 : 1.5} />;
          })}
          <path d={`M${C - 8} ${C - R * 0.94} L${C + 8} ${C - R * 0.94} L${C} ${C - R * 0.82}Z`} fill={lumeView ? '#c9ffe0' : '#f3ecdc'} />
        </g>
      );
    if (isGMT)
      return (
        <g>
          <path d={`M${C} ${C - R * 0.97} A${R * 0.97} ${R * 0.97} 0 0 1 ${C} ${C + R * 0.97} Z`} fill="#1d2b4a" />
          <path d={`M${C} ${C + R * 0.97} A${R * 0.97} ${R * 0.97} 0 0 1 ${C} ${C - R * 0.97} Z`} fill={dial === '#d58a2b' ? '#3a2a1c' : '#a3552b'} />
          <circle cx={C} cy={C} r={R * 0.83} fill="#1a1a1a" />
          {Array.from({ length: 24 }, (_, i) => {
            const [x1, y1] = polar(C, C, R * 0.94, i * 15);
            const [x2, y2] = polar(C, C, R * (i % 2 ? 0.9 : 0.86), i * 15);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#efe6d2" strokeWidth={i % 2 ? 1.4 : 2.6} />;
          })}
        </g>
      );
    if (jewel)
      return (
        <g>
          {Array.from({ length: 48 }, (_, i) => {
            const [x, y] = polar(C, C, R * 0.9, i * 7.5);
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={R * 0.06} fill={`url(#${id('gem')})`} stroke="#c9a45c" strokeWidth={0.8} />
              </g>
            );
          })}
        </g>
      );
    return null;
  })();

  const skeleton = isSkeleton && (
    <g>
      <circle cx={C} cy={C} r={dialR} fill="#17171a" />
      <path d={gearPath(C - dialR * 0.28, C - dialR * 0.22, dialR * 0.36, 28, 5)} fill="#b98c4b" opacity={0.85} />
      <path d={gearPath(C + dialR * 0.34, C - dialR * 0.05, dialR * 0.24, 20, 4)} fill="#d2ab6a" opacity={0.85} />
      <path d={gearPath(C + dialR * 0.05, C + dialR * 0.42, dialR * 0.2, 16, 4)} fill="#c49656" opacity={0.85} />
      {/* bridges */}
      <path
        d={`M${C - dialR * 0.85} ${C + dialR * 0.15} Q${C} ${C - dialR * 0.15} ${C + dialR * 0.85} ${C + dialR * 0.2}`}
        stroke={dial}
        strokeWidth={dialR * 0.16}
        fill="none"
        strokeLinecap="round"
        opacity={0.95}
      />
      <path d={`M${C - dialR * 0.2} ${C - dialR * 0.9} L${C + dialR * 0.15} ${C + dialR * 0.9}`} stroke={dial} strokeWidth={dialR * 0.1} strokeLinecap="round" opacity={0.85} />
      {/* balance / tourbillon */}
      <g className="wa-balance" style={{ transformOrigin: `${C - dialR * 0.42}px ${C + dialR * 0.38}px` }}>
        <circle cx={C - dialR * 0.42} cy={C + dialR * 0.38} r={dialR * 0.2} fill="none" stroke="#e6c27e" strokeWidth={3} />
        <line x1={C - dialR * 0.62} y1={C + dialR * 0.38} x2={C - dialR * 0.22} y2={C + dialR * 0.38} stroke="#e6c27e" strokeWidth={2} />
        {watch.complication === 'Tourbillon' && (
          <path d={gearPath(C - dialR * 0.42, C + dialR * 0.38, dialR * 0.1, 10, 2)} fill="#f0d79c" />
        )}
      </g>
      {[[-0.28, -0.22], [0.34, -0.05], [0.05, 0.42], [-0.42, 0.38]].map(([dx, dy], i) => (
        <circle key={i} cx={C + dialR * dx} cy={C + dialR * dy} r={3.2} fill="#b3243a" />
      ))}
    </g>
  );

  const subdials = (() => {
    const sub = (cx: number, cy: number, r: number, key: string) => (
      <g key={key}>
        <circle cx={cx} cy={cy} r={r} fill={dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'} stroke={ink} strokeOpacity={0.35} />
        {Array.from({ length: 12 }, (_, i) => {
          const [x1, y1] = polar(cx, cy, r * 0.92, i * 30);
          const [x2, y2] = polar(cx, cy, r * 0.78, i * 30);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={1} opacity={0.6} />;
        })}
        <line x1={cx} y1={cy} x2={cx} y2={cy - r * 0.8} stroke={ink} strokeWidth={1.4} transform={`rotate(${key === 'l' ? 120 : 220} ${cx} ${cy})`} />
      </g>
    );
    if (lumeView) return null;
    if (watch.complication === 'Small seconds') return sub(C, C + dialR * 0.48, dialR * 0.22, 's');
    if (watch.complication === 'Chronograph')
      return [sub(C - dialR * 0.45, C + dialR * 0.05, dialR * 0.21, 'l'), sub(C + dialR * 0.45, C + dialR * 0.05, dialR * 0.21, 'r')];
    return null;
  })();

  const date =
    watch.complication === 'Date' && !lumeView ? (
      <g>
        <rect x={C + dialR * 0.52} y={C - 9} width={24} height={18} rx={2} fill="#f6f1e6" stroke={ink} strokeOpacity={0.3} />
        <text x={C + dialR * 0.52 + 12} y={C + 1} textAnchor="middle" dominantBaseline="central" fontSize={11} fontFamily="Manrope, system-ui" fill="#1d1b19">
          30
        </text>
      </g>
    ) : null;

  const caseback = view === 'caseback' && (
    <g>
      <circle cx={C} cy={C} r={R * 0.98} fill={`url(#${id('case')})`} />
      <circle cx={C} cy={C} r={R * 0.86} fill="#2a2724" stroke="#d7cfc0" strokeOpacity={0.6} />
      <defs>
        <path id={id('ring')} d={`M ${C} ${C} m -${R * 0.92} 0 a ${R * 0.92} ${R * 0.92} 0 1 1 ${R * 1.84} 0 a ${R * 0.92} ${R * 0.92} 0 1 1 -${R * 1.84} 0`} />
      </defs>
      <text fontSize={R * 0.07} letterSpacing={2} fill="#5e574e" fontFamily="Manrope, system-ui">
        <textPath href={`#${id('ring')}`}>
          SAPPHIRE · {watch.movement.toUpperCase()} · {watch.caseMm} MM · INDEPENDENT ATELIER · No. 007 / 100 ·
        </textPath>
      </text>
      {watch.movement === 'Quartz' ? (
        <g>
          <circle cx={C} cy={C} r={R * 0.5} fill="#9e968a" />
          <circle cx={C} cy={C} r={R * 0.3} fill="#c8c0b2" stroke="#7b746a" />
          <text x={C} y={C} textAnchor="middle" dominantBaseline="central" fontSize={R * 0.1} fill="#4a443d" fontFamily="Manrope, system-ui">
            CR 2016
          </text>
        </g>
      ) : (
        <g>
          <path d={gearPath(C - R * 0.25, C + R * 0.1, R * 0.32, 26, 5)} fill="#b98c4b" />
          <path d={gearPath(C + R * 0.3, C - R * 0.25, R * 0.2, 18, 4)} fill="#d6b06e" />
          <g className="wa-balance" style={{ transformOrigin: `${C + R * 0.35}px ${C + R * 0.35}px` }}>
            <circle cx={C + R * 0.35} cy={C + R * 0.35} r={R * 0.16} fill="none" stroke="#efd28f" strokeWidth={3} />
            <line x1={C + R * 0.19} y1={C + R * 0.35} x2={C + R * 0.51} y2={C + R * 0.35} stroke="#efd28f" strokeWidth={2} />
          </g>
          {watch.movement === 'Automatic' && (
            <path
              d={`M${C} ${C} L${C - R * 0.8} ${C} A${R * 0.8} ${R * 0.8} 0 0 1 ${C + R * 0.8} ${C} Z`}
              fill={`url(#${id('rotor')})`}
              opacity={0.92}
              transform={`rotate(-24 ${C} ${C})`}
            />
          )}
          <circle cx={C} cy={C} r={R * 0.08} fill="#d9d1c2" />
        </g>
      )}
    </g>
  );

  const face = view !== 'caseback' && (
    <g>
      <circle cx={C} cy={C} r={R} fill={`url(#${id('case')})`} />
      <circle cx={C} cy={C} r={R * 0.985} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={1.2} />
      {bezel}
      <circle cx={C} cy={C} r={dialR} fill={lumeView ? '#07100c' : dial} />
      {!lumeView && <circle cx={C} cy={C} r={dialR} fill={`url(#${id('sheen')})`} />}
      {skeleton}
      {minuteTrack}
      {!isSkeleton && subdials}
      {indices}
      {date}
      {brand && !isSkeleton && !lumeView && (
        <text
          x={C}
          y={C - dialR * 0.42}
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontSize={R * 0.085}
          letterSpacing={1.5}
          fill={ink}
          opacity={0.85}
        >
          {brand.toUpperCase()}
        </text>
      )}
      {hands}
      {/* crystal glare */}
      {!lumeView && <ellipse cx={C - dialR * 0.35} cy={C - dialR * 0.45} rx={dialR * 0.55} ry={dialR * 0.22} fill="#fff" opacity={0.07} transform={`rotate(-28 ${C} ${C})`} />}
    </g>
  );

  return (
    <svg viewBox="0 0 400 400" className={className} style={style} role="img" aria-label={title ?? 'Watch illustration'}>
      <defs>
        <linearGradient id={id('case')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2ede4" />
          <stop offset=".45" stopColor="#a8a196" />
          <stop offset=".7" stopColor="#e2dccf" />
          <stop offset="1" stopColor="#7d776d" />
        </linearGradient>
        <radialGradient id={id('sheen')} cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.16 : 0.3} />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={dark ? 0.35 : 0.12} />
        </radialGradient>
        <linearGradient id={id('bezel')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b2b2e" />
          <stop offset="1" stopColor="#0d0d0f" />
        </linearGradient>
        <linearGradient id={id('strap')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".28" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".08" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
        <radialGradient id={id('gem')} cx=".35" cy=".35" r=".8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".6" stopColor="#dfe6ee" />
          <stop offset="1" stopColor="#9aa8b8" />
        </radialGradient>
        <linearGradient id={id('rotor')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0dba6" />
          <stop offset=".5" stopColor="#c69a52" />
          <stop offset="1" stopColor="#8a6430" />
        </linearGradient>
        <filter id={id('glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={id('shadow')} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#000" floodOpacity=".28" />
        </filter>
      </defs>

      {wrist && (
        <g>
          <rect x={-10} y={C - 120} width={420} height={240} rx={110} fill="var(--wrist, #d8bfa6)" />
          <rect x={-10} y={C - 120} width={420} height={240} rx={110} fill="none" stroke="#000" strokeOpacity={0.06} />
          <text x={16} y={C - 132} fontSize={12} fill="currentColor" opacity={0.7} fontFamily="Manrope, system-ui">
            16.5 cm wrist · shown to scale
          </text>
        </g>
      )}

      {/* strap */}
      <g filter={wrist ? undefined : `url(#${id('shadow')})`}>
        {!bare && (
          <>
            <rect x={C - strapW / 2} y={wrist ? C - 200 : -10} width={strapW} height={wrist ? 400 : 420} rx={strapW * 0.14} fill={strap} />
            <rect x={C - strapW / 2} y={wrist ? C - 200 : -10} width={strapW} height={wrist ? 400 : 420} rx={strapW * 0.14} fill={`url(#${id('strap')})`} />
            {/* lug horns */}
            {[-1, 1].map((sx) =>
              [-1, 1].map((sy) => {
                const hw = R * 0.22;
                const x = sx < 0 ? C - strapW / 2 - 6 : C + strapW / 2 + 6 - hw;
                const h = l2l / 2 - R * 0.55;
                const y = sy < 0 ? C - l2l / 2 : C + R * 0.55;
                return <rect key={`${sx}${sy}`} x={x} y={y} width={hw} height={h} rx={hw * 0.42} fill={`url(#${id('case')})`} />;
              }),
            )}
          </>
        )}
        {/* crown */}
        <rect x={C + R - 2} y={C - R * 0.11} width={R * 0.14} height={R * 0.22} rx={3} fill={`url(#${id('case')})`} />
        {face}
        {caseback}
      </g>

      {wrist && (
        <g fontFamily="Manrope, system-ui" fontSize={12} fill="currentColor">
          <line x1={C + R + 30} y1={C - l2l / 2} x2={C + R + 30} y2={C + l2l / 2} stroke="currentColor" strokeWidth={1} />
          <line x1={C + R + 24} y1={C - l2l / 2} x2={C + R + 36} y2={C - l2l / 2} stroke="currentColor" />
          <line x1={C + R + 24} y1={C + l2l / 2} x2={C + R + 36} y2={C + l2l / 2} stroke="currentColor" />
          <text x={C + R + 42} y={C} dominantBaseline="central">
            {watch.lugToLugMm} mm L2L
          </text>
          <text x={C} y={C + 172} textAnchor="middle">
            {watch.caseMm} mm case
          </text>
        </g>
      )}
    </svg>
  );
}

/** Photo when available (dial view only), otherwise the procedural render. */
export function WatchMedia(props: Props & { image?: string; alt: string }) {
  const { image, alt, ...art } = props;
  const [broken, setBroken] = useState<string | null>(null);
  const view = art.view ?? 'dial';
  if (image && view === 'dial' && broken !== image) {
    return <img src={image} alt={alt} className={art.className} style={art.style} loading="lazy" decoding="async" onError={() => setBroken(image)} />;
  }
  return <WatchArt {...art} title={alt} />;
}
