import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/store.css';
import './styles/office.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Dev only: check every file in the media manifest once at boot.
if (import.meta.env.DEV) {
  void import('./components/Photo').then((m) => m.verifyManifest());
}
