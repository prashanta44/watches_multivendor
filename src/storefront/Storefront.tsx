import { useState } from 'react';
import { match, useRoute } from '../lib/router';
import { BagDrawer } from './BagDrawer';
import { CaliberStrip } from './CaliberStrip';
import { Catalog, DEFAULT_FILTERS, type Filters } from './Catalog';
import { Checkout } from './Checkout';
import { Cursor } from './Cursor';
import { Footer, Header } from './Header';
import { Hero } from './Hero';
import { OrderHistory } from './OrderHistory';
import { ProductDetail } from './ProductDetail';
import { VendorRail } from './VendorRail';

export function Storefront() {
  const path = useRoute();
  const [bagOpen, setBagOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const watchParams = match('/watch/:id', path);
  let page;
  if (watchParams) page = <ProductDetail key={watchParams.id} id={watchParams.id} />;
  else if (path === '/checkout') page = <Checkout />;
  else if (path === '/orders') page = <OrderHistory />;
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
        <CaliberStrip />
        <Catalog filters={filters} setFilters={setFilters} />
      </>
    );

  return (
    <div className="store">
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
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
