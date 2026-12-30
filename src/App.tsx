import { useEffect } from 'react';
import { BackOffice } from './backoffice/BackOffice';
import { Toasts } from './components/common';
import { navigate, useRoute } from './lib/router';
import { Storefront } from './storefront/Storefront';
import { useStore } from './store/store';

/**
 * Role isolation happens here, at the root.
 * Admin and Vendor sessions mount only the Back-Office shell. The storefront
 * tree (header, hero, catalog, bag drawer, cursor) is never rendered beneath it.
 */
export function App() {
  const session = useStore((s) => s.session);
  const theme = useStore((s) => s.theme);
  const path = useRoute();
  const inOffice = session.role === 'admin' || session.role === 'vendor';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'day' ? '#efe7da' : '#121110');
  }, [theme]);

  // Route guards: keep each role inside its own surface.
  useEffect(() => {
    if (inOffice && !path.startsWith('/office')) navigate('/office/overview', { replace: true, transition: false });
    if (!inOffice && path.startsWith('/office')) navigate('/', { replace: true, transition: false });
    if (session.role !== 'customer' && path === '/orders') navigate('/', { replace: true, transition: false });
  }, [inOffice, path, session.role]);

  return (
    <>
      {inOffice ? <BackOffice key={`${session.role}:${session.vendorId ?? ''}`} /> : <Storefront />}
      <Toasts />
    </>
  );
}
