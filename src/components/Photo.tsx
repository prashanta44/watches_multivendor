import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { PHOTOS, photoChain, watchPhotoKey, type Angle, type PhotoKey, type Source } from '../data/media';
import type { Watch } from '../data/types';
import { cx } from '../lib/format';

/**
 * Real-photo image with:
 *  - aspect-ratio lock (no layout shift),
 *  - lazy loading + async decode (unless `priority`),
 *  - photo-to-photo fallback through the manifest chain,
 *  - a dev-only console warning for every failed source.
 */
export interface PhotoProps {
  chain: Source[];
  alt: string;
  /** CSS aspect-ratio, e.g. "4 / 5". Omit to fill the parent (parent must be sized). */
  ratio?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
  /** Prefer the 1600w source (e.g. zoomable hero / gallery stage). */
  hires?: boolean;
  onLoad?: () => void;
}

export function Photo({ chain, alt, ratio, sizes = '(max-width: 700px) 50vw, 33vw', priority, className, imgClassName, style, hires, onLoad }: PhotoProps) {
  const signature = chain.map((c) => c.src).join('|');
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIndex(0);
    setLoaded(false);
  }, [signature]);

  const current = chain[index];
  const meta = current?.key ? PHOTOS[current.key] : undefined;

  if (!current) {
    // Every source failed: keep the frame (no broken-image icon), but stay announced.
    return <span className={cx('photo photo--empty', className)} style={{ aspectRatio: ratio, ...style }} role="img" aria-label={alt} />;
  }

  const src = hires && current.key ? current.src.replace('-800.webp', '-1600.webp') : current.src;

  return (
    <span className={cx('photo', loaded && 'is-loaded', className)} style={{ aspectRatio: ratio, ...style }}>
      <img
        key={src}
        src={src}
        srcSet={hires ? undefined : current.srcSet}
        sizes={current.srcSet && !hires ? sizes : undefined}
        alt={alt}
        width={meta?.w}
        height={meta?.h}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={false}
        className={imgClassName}
        style={{ objectPosition: meta?.focal }}
        onLoad={() => {
          setLoaded(true);
          onLoad?.();
        }}
        onError={() => {
          if (import.meta.env.DEV) {
            console.warn(`[media] Failed to load "${src}" (${alt}). Falling back to source ${index + 2} of ${chain.length}.`);
          }
          setLoaded(false);
          setIndex((i) => i + 1);
        }}
      />
    </span>
  );
}

/** Resolve a watch + angle to a full fallback chain (vendor upload → manifest → category → global). */
export function useWatchChain(watch: Pick<Watch, 'id' | 'category' | 'image'>, angle: Angle = 'front') {
  return useMemo(
    () =>
      photoChain({
        custom: angle === 'front' ? watch.image : undefined,
        key: watchPhotoKey(watch, angle),
        category: watch.category,
        angle,
      }),
    [watch.id, watch.category, watch.image, angle],
  );
}

export function WatchPhoto({ watch, angle = 'front', alt, ...rest }: Omit<PhotoProps, 'chain' | 'alt'> & { watch: Pick<Watch, 'id' | 'category' | 'image' | 'title'>; angle?: Angle; alt?: string }) {
  const chain = useWatchChain(watch, angle);
  const key = watchPhotoKey(watch, angle);
  return <Photo chain={chain} alt={alt ?? `${watch.title}: ${PHOTOS[key].alt}`} {...rest} />;
}

export function KeyPhoto({ photo, alt, ...rest }: Omit<PhotoProps, 'chain' | 'alt'> & { photo: PhotoKey; alt?: string }) {
  const chain = useMemo(() => photoChain({ key: photo }), [photo]);
  return <Photo chain={chain} alt={alt ?? PHOTOS[photo].alt} {...rest} />;
}

/** Dev-only: HEAD every local manifest file once at boot and warn about anything missing. */
export async function verifyManifest() {
  const keys = Object.keys(PHOTOS) as PhotoKey[];
  const missing: string[] = [];
  await Promise.all(
    keys.flatMap((k) =>
      [800, 1600].map(async (w) => {
        const url = `/media/${k}-${w}.webp`;
        try {
          const r = await fetch(url, { method: 'HEAD' });
          if (!r.ok || !(r.headers.get('content-type') ?? '').startsWith('image/')) missing.push(url);
        } catch {
          missing.push(url);
        }
      }),
    ),
  );
  if (missing.length) console.warn(`[media] ${missing.length} manifest file(s) missing:`, missing);
  else console.info(`[media] Manifest verified: ${keys.length} photos × 2 widths.`);
}
