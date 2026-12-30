import { useEffect, useRef, useState } from 'react';
import { Icon, SwatchPicker, VendorBadge } from '../components/common';
import { WatchMedia, type ArtView } from '../components/WatchArt';
import { cx, formatINR, isFinePointer, prefersReducedMotion } from '../lib/format';
import { flyToBag, MORPH_NAME, setMorphId, useMagnetic, useReveal } from '../lib/motion';
import { isPurchasable } from '../lib/pricing';
import { navigate } from '../lib/router';
import { actions, selectStorefrontWatches, useStore } from '../store/store';
import { ProductCard } from './Catalog';

const VIEWS: { id: ArtView; label: string }[] = [
  { id: 'dial', label: 'Dial' },
  { id: 'caseback', label: 'Caseback' },
  { id: 'lume', label: 'Lume' },
  { id: 'wrist', label: 'On the wrist' },
];

export function ProductDetail({ id }: { id: string }) {
  const watch = useStore((s) => selectStorefrontWatches(s).find((w) => w.id === id));
  const vendor = useStore((s) => s.vendors.find((v) => v.id === watch?.vendorId));
  const related = useStore((s) => selectStorefrontWatches(s).filter((w) => w.vendorId === watch?.vendorId && w.id !== id).slice(0, 3));
  const [view, setView] = useState<ArtView>('dial');
  const [strapId, setStrapId] = useState(watch?.straps[0]?.id ?? '');
  const [dialId, setDialId] = useState(watch?.dials[0]?.id ?? '');
  const stage = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const cta = useMagnetic<HTMLButtonElement>(0.22);
  const relatedRef = useRef<HTMLElement>(null);
  useReveal(relatedRef, [id, related.length]);

  useEffect(() => {
    setMorphId(id);
    document.title = watch ? `${watch.title} Â· ${vendor?.name} â€” Horae Collective` : 'Watch not found â€” Horae Collective';
    return () => {
      document.title = 'Horae Collective â€” Independent Watch Ateliers';
    };
  }, [id, watch, vendor]);

  if (!watch) {
    return (
      <div className="container detail-missing">
        <p className="display-sm">This watch is no longer listed.</p>
        <button className="btn btn--primary" type="button" onClick={() => navigate('/')}>
          Back to the collection
        </button>
      </div>
    );
  }

  const available = isPurchasable(watch);
  const strap = watch.straps.find((s) => s.id === strapId) ?? watch.straps[0];
  const dial = watch.dials.find((d) => d.id === dialId) ?? watch.dials[0];

  const onMove = (e: React.PointerEvent) => {
    if (view !== 'dial' || !isFinePointer() || prefersReducedMotion() || !zoom.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    zoom.current.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  };

  const specs: [string, string][] = [
    ['Case diameter', `${watch.caseMm} mm`],
    ['Lug-to-lug', `${watch.lugToLugMm} mm`],
    ['Thickness', `${watch.thicknessMm} mm`],
    ['Case', watch.caseMaterial],
    ['Crystal', watch.crystal],
    ['Water resistance', `${watch.waterResistanceM} m`],
  ];
  const movement: [string, string][] = [
    ['Movement', watch.movement],
    ['Calibre', watch.caliber],
    ['Power reserve', watch.powerReserveH ? `${watch.powerReserveH} hours` : 'Battery, about 3 years'],
    ['Complication', watch.complication],
  ];

  return (
    <article className="detail">
      <div className="container">
        <a
          href="#/"
          className="back-link"
          onClick={(e) => {
            e.preventDefault();
            if (history.length > 1) history.back();
            else navigate('/');
          }}
        >
          <Icon name="back" size={18} /> Collection
        </a>
      </div>
      <div className="container detail__grid">
        <div className="gallery">
          <div
            ref={stage}
            className={cx('gallery__stage', view === 'dial' && 'is-zoomable')}
            data-morph
            style={{ viewTransitionName: MORPH_NAME }}
            data-cursor={view === 'dial' ? 'Inspect' : undefined}
            onPointerMove={onMove}
          >
            <div ref={zoom} className="gallery__zoom">
              <WatchMedia
                key={view}
                watch={watch}
                image={watch.image}
                view={view}
                dial={dial.color}
                strap={strap.color}
                brand={vendor?.name.split(' ')[0]}
                live={view !== 'wrist'}
                alt={`${watch.title}, ${VIEWS.find((v) => v.id === view)?.label} view, ${dial.label} dial on ${strap.label}`}
                className="gallery__art"
              />
            </div>
            {watch.drop && available && <span className="drop-tag drop-tag--lg">{watch.drop}</span>}
          </div>
          <div className="gallery__thumbs" role="tablist" aria-label="Gallery views">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={view === v.id}
                className={cx('thumb', view === v.id && 'is-active')}
                onClick={() => setView(v.id)}
              >
                <WatchMedia watch={watch} view={v.id} dial={dial.color} strap={strap.color} alt="" />
                <span>{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="detail__info">
          <VendorBadge vendor={vendor} />
          <h1 className="display-md">{watch.title}</h1>
          <p className="detail__price num">{formatINR(watch.priceINR)}</p>
          <p className="muted detail__sub num">
            {watch.caseMm} mm Â· {watch.movement} Â· {watch.waterResistanceM} m Â· {watch.category}
          </p>
          <p className="detail__desc">{watch.description}</p>

          <SwatchPicker label="Dial" options={watch.dials} value={dial.id} onChange={setDialId} />
          <SwatchPicker label="Strap" options={watch.straps} value={strap.id} onChange={setStrapId} />

          <div className="detail__buy">
            <button
              ref={cta}
              type="button"
              className="btn btn--primary btn--lg glass-sheen magnetic"
              disabled={!available}
              onClick={() => {
                if (actions.addToBag(watch.id, strap.id, dial.id)) flyToBag(stage.current);
              }}
            >
              {available ? 'Add to bag' : 'Sold out'}
            </button>
            <p className={cx('stock-note', !available && 'is-out')}>
              {available ? (watch.stock <= 3 ? `Only ${watch.stock} left at the atelier` : 'In stock at the atelier') : 'The atelier is regulating the next series'}
            </p>
          </div>

          {vendor && (
            <div className="dispatch">
              <Icon name="box" size={18} />
              <p>
                <strong>Ships from {vendor.name}, {vendor.city}.</strong> {vendor.dispatchNote}
              </p>
            </div>
          )}

          <div className="accordion">
            <details open>
              <summary>
                Case and dimensions <Icon name="chevron" size={18} />
              </summary>
              <SpecList rows={specs} />
            </details>
            <details>
              <summary>
                Movement <Icon name="chevron" size={18} />
              </summary>
              <SpecList rows={movement} />
            </details>
            <details>
              <summary>
                Straps and dials <Icon name="chevron" size={18} />
              </summary>
              <SpecList
                rows={[
                  ['Straps', watch.straps.map((s) => s.label).join(', ')],
                  ['Dials', watch.dials.map((d) => d.label).join(', ')],
                  ['Lug width', `${Math.round(watch.caseMm / 2)} mm`],
                ]}
              />
            </details>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section ref={relatedRef} className="container related" aria-labelledby="related-title">
          <h2 id="related-title" className="section-title section-title--sm">
            More from <em>{vendor?.name}</em>
          </h2>
          <div className="grid grid--related">
            {related.map((w) => (
              <ProductCard key={w.id} watch={w} vendor={vendor} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

function SpecList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="spec-list">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd className="num">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
