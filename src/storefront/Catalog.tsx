import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon, VendorBadge } from '../components/common';
import { WatchPhoto } from '../components/Photo';
import { CATEGORIES, MOVEMENTS, type Category, type Movement, type Vendor, type Watch } from '../data/types';
import { cx, formatINR } from '../lib/format';
import { getMorphId, MORPH_NAME, tagMorph, useReveal } from '../lib/motion';
import { isPurchasable } from '../lib/pricing';
import { navigate } from '../lib/router';
import { selectStorefrontWatches, useStore } from '../store/store';

export interface Filters {
  category: Category | 'All';
  vendors: string[];
  sizes: string[];
  movements: Movement[];
  price: string;
  sort: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'size';
  inStockOnly: boolean;
}

export const DEFAULT_FILTERS: Filters = { category: 'All', vendors: [], sizes: [], movements: [], price: 'any', sort: 'featured', inStockOnly: false };

const SIZE_BUCKETS = [
  { id: '34-36', label: '34–36 mm', min: 34, max: 36 },
  { id: '37-39', label: '37–39 mm', min: 37, max: 39 },
  { id: '40-42', label: '40–42 mm', min: 40, max: 42 },
];

const PRICE_BANDS = [
  { id: 'any', label: 'Any price', min: 0, max: Infinity },
  { id: 'u75', label: 'Under ₹75,000', min: 0, max: 75000 },
  { id: '75-150', label: '₹75,000 – ₹1.5 lakh', min: 75000, max: 150000 },
  { id: '150-300', label: '₹1.5 – ₹3 lakh', min: 150000, max: 300000 },
  { id: 'o300', label: 'Above ₹3 lakh', min: 300000, max: Infinity },
];

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Catalog({ filters, setFilters }: { filters: Filters; setFilters: (f: Filters) => void }) {
  const watches = useStore(selectStorefrontWatches);
  const vendors = useStore((s) => s.vendors.filter((v) => v.status === 'active'));
  const [panelOpen, setPanelOpen] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });

  const results = useMemo(() => {
    const band = PRICE_BANDS.find((b) => b.id === filters.price) ?? PRICE_BANDS[0];
    const list = watches.filter(
      (w) =>
        (filters.category === 'All' || w.category === filters.category) &&
        (filters.vendors.length === 0 || filters.vendors.includes(w.vendorId)) &&
        (filters.movements.length === 0 || filters.movements.includes(w.movement)) &&
        (filters.sizes.length === 0 || filters.sizes.some((id) => {
          const b = SIZE_BUCKETS.find((x) => x.id === id)!;
          return w.caseMm >= b.min && w.caseMm <= b.max;
        })) &&
        w.priceINR >= band.min &&
        w.priceINR < band.max &&
        (!filters.inStockOnly || isPurchasable(w)),
    );
    const sorted = [...list];
    switch (filters.sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.priceINR - b.priceINR);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.priceINR - a.priceINR);
        break;
      case 'newest':
        sorted.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case 'size':
        sorted.sort((a, b) => a.caseMm - b.caseMm);
        break;
      default:
        // Featured: drops first, sold-out last.
        sorted.sort((a, b) => Number(isPurchasable(b)) - Number(isPurchasable(a)) || Number(!!b.drop) - Number(!!a.drop));
    }
    return sorted;
  }, [watches, filters]);

  const activeCount =
    filters.vendors.length + filters.sizes.length + filters.movements.length + (filters.price !== 'any' ? 1 : 0) + (filters.inStockOnly ? 1 : 0);

  useReveal(grid, [results.map((w) => w.id).join()]);

  return (
    <section id="collection" className="catalog container" aria-labelledby="catalog-title">
      <header className="catalog__head">
        <div>
          <p className="eyebrow">The collection</p>
          <h2 id="catalog-title" className="section-title">
            Every watch, <em>every wrist.</em>
          </h2>
        </div>
        <p className="catalog__count num" aria-live="polite">
          {results.length} of {watches.length} watches
        </p>
      </header>

      <CategoryPills value={filters.category} onChange={(category) => set({ category })} />

      <div className="catalog__toolbar">
        <button type="button" className="btn btn--ghost btn--sm filters-toggle" aria-expanded={panelOpen} aria-controls="filter-panel" onClick={() => setPanelOpen((o) => !o)}>
          <Icon name="filter" size={18} /> Filters{activeCount > 0 && <span className="pill-count">{activeCount}</span>}
        </button>
        <label className="sort">
          <span className="visually-hidden">Sort by</span>
          <select className="input input--sm" value={filters.sort} onChange={(e) => set({ sort: e.target.value as Filters['sort'] })}>
            <option value="featured">Featured</option>
            <option value="newest">Newest drops</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="size">Case size</option>
          </select>
        </label>
      </div>

      <div className="catalog__layout">
        <aside id="filter-panel" className={cx('filters', panelOpen && 'is-open')} aria-label="Filters">
          <FilterGroup legend="Atelier">
            {vendors.map((v) => (
              <Chip key={v.id} pressed={filters.vendors.includes(v.id)} onClick={() => set({ vendors: toggle(filters.vendors, v.id) })}>
                <span className="chip__dot" style={{ background: v.accent }} aria-hidden="true" />
                {v.name}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup legend="Case size">
            {SIZE_BUCKETS.map((b) => (
              <Chip key={b.id} pressed={filters.sizes.includes(b.id)} onClick={() => set({ sizes: toggle(filters.sizes, b.id) })}>
                {b.label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup legend="Movement">
            {MOVEMENTS.map((m) => (
              <Chip key={m} pressed={filters.movements.includes(m)} onClick={() => set({ movements: toggle(filters.movements, m) })}>
                {m}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup legend="Price">
            <select aria-label="Price range" className="input input--sm" value={filters.price} onChange={(e) => set({ price: e.target.value })}>
              {PRICE_BANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </FilterGroup>
          <label className="switch">
            <input type="checkbox" checked={filters.inStockOnly} onChange={(e) => set({ inStockOnly: e.target.checked })} />
            <span className="switch__track" aria-hidden="true" />
            Available now only
          </label>
          {activeCount > 0 && (
            <button type="button" className="link-btn" onClick={() => setFilters({ ...DEFAULT_FILTERS, category: filters.category, sort: filters.sort })}>
              Clear filters
            </button>
          )}
        </aside>

        <div ref={grid} className="grid">
          {results.length === 0 ? (
            <div className="empty">
              <p className="display-sm">Nothing matches those filters yet.</p>
              <button type="button" className="btn btn--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Reset filters
              </button>
            </div>
          ) : (
            results.map((w) => <ProductCard key={w.id} watch={w} vendor={vendors.find((v) => v.id === w.vendorId)} />)
          )}
        </div>
      </div>
    </section>
  );
}

function FilterGroup({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="filter-group">
      <legend>{legend}</legend>
      <div className="filter-group__items">{children}</div>
    </fieldset>
  );
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={cx('chip', pressed && 'is-active')} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}

/** Category pills with a sliding indicator that tracks the active pill. */
function CategoryPills({ value, onChange }: { value: Filters['category']; onChange: (c: Filters['category']) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ind = useRef<HTMLSpanElement>(null);
  const options: Filters['category'][] = ['All', ...CATEGORIES];

  useLayoutEffect(() => {
    const place = () => {
      const el = wrap.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!el || !ind.current) return;
      ind.current.style.transform = `translate3d(${el.offsetLeft}px,0,0)`;
      ind.current.style.width = `${el.offsetWidth}px`;
      // Keep the active pill visible when the row scrolls on small screens.
      const row = wrap.current!;
      if (el.offsetLeft < row.scrollLeft || el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth) {
        row.scrollTo({ left: el.offsetLeft - 16, behavior: 'smooth' });
      }
    };
    place();
    window.addEventListener('resize', place);
    document.fonts?.ready.then(place);
    return () => window.removeEventListener('resize', place);
  }, [value]);

  return (
    <div className="pills" ref={wrap} role="group" aria-label="Category">
      <span ref={ind} className="pills__indicator" aria-hidden="true" />
      {options.map((c) => (
        <button key={c} type="button" className={cx('pill', c === value && 'is-active')} aria-pressed={c === value} onClick={() => onChange(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}

export function ProductCard({ watch, vendor }: { watch: Watch; vendor?: Vendor }) {
  const media = useRef<HTMLDivElement>(null);
  const available = isPurchasable(watch);
  const lowStock = available && watch.stock <= 3;
  const href = `#/watch/${watch.id}`;
  return (
    <article className={cx('card', !available && 'is-soldout')} data-reveal>
      <a
        href={href}
        className="card__link"
        data-cursor="View"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          navigate(`/watch/${watch.id}`, { before: () => tagMorph(media.current, watch.id) });
        }}
      >
        <div
          ref={media}
          className="card__media"
          data-morph
          style={{ viewTransitionName: getMorphId() === watch.id ? MORPH_NAME : undefined }}
        >
          {/* Hover/focus crossfades to a second angle (fine pointers; static on touch). */}
          <WatchPhoto watch={watch} className="card__photo card__photo--front" sizes="(max-width: 520px) 46vw, (max-width: 1100px) 30vw, 22vw" alt={`${watch.title} by ${vendor?.name ?? 'atelier'}`} />
          <WatchPhoto watch={{ ...watch, image: undefined }} angle="alt" className="card__photo card__photo--alt" sizes="(max-width: 520px) 46vw, (max-width: 1100px) 30vw, 22vw" alt="" />
          {watch.drop && available && <span className="drop-tag">{watch.drop}</span>}
          {!available && <span className="soldout-tag">Sold out</span>}
        </div>
        <div className="card__body">
          <VendorBadge vendor={vendor} small />
          <h3 className="card__title">{watch.title}</h3>
          <p className="card__meta">
            <span className="num">{watch.caseMm} mm</span>
            <span aria-hidden="true">·</span>
            <span>{watch.movement}</span>
          </p>
          <p className="card__price num">
            {formatINR(watch.priceINR)}
            {lowStock && <span className="low-stock">Only {watch.stock} left</span>}
          </p>
        </div>
      </a>
    </article>
  );
}
