import { useState } from 'react';
import { match, useRoute } from '../lib/router';
import { BagDrawer } from './BagDrawer';
import { CaliberSizing } from './CaliberSizing';
import { Catalog, DEFAULT_FILTERS, type Filters } from './Catalog';
import { Checkout } from './Checkout';
import { Credits } from './Credits';
import { Cursor } from './Cursor';
import { Footer, Header } from './Header';
import { HeritageModern } from './HeritageModern';
import { Hero } from './Hero';
import { OrderHistory } from './OrderHistory';
import { ProductDetail } from './ProductDetail';
import { TrustStrip } from './TrustStrip';
import { VendorRail } from './VendorRail';

/**
 * Storefront shell (guest + customer only; never mounted for admin/vendor).
 * Home is seven sections, each with its own motion role:
 *   (a) Hero         pointer orbit + clip-path headline
 *   (b) VendorRail   scroll-scrubbed rail + velocity tilt
 *   (c) CaliberSizing pinned anatomy → sizing
 *   (d) Catalog      staggered entry + hover angle crossfade
 *   (e) HeritageModern curtain + iris reveal
 *   (f) TrustStrip   count-up + marquee
 *   (g) Footer       minimal editorial
 */
export function Storefront() {
  const path = useRoute();
  const [bagOpen, setBagOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const watchParams = match('/watch/:id', path);
  let page;
  if (watchParams) page = <ProductDetail key={watchParams.id} id={watchParams.id} />;
  else if (path === '/checkout') page = <Checkout />;
  else if (path === '/orders') page = <OrderHistory />;
  else if (path === '/credits') page = <Credits />;
  else
    page = (
      <>
        <Hero />
        <VendorRail
          onPick={(vendorId) => {
            setFilters({ ...DEFAULT_FILTERS, vendors: [vendorId] });
            document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
        <CaliberSizing />
        <Catalog filters={filters} setFilters={setFilters} />
        <HeritageModern />
        <TrustStrip />
      </>
    );

  return (
    <div className="store">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      <Header onOpenBag={() => setBagOpen(true)} />
      <main id="main" tabIndex={-1} className="store-main">
        {page}
      </main>
      <Footer />
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
      <Cursor />
    </div>
  );
}
