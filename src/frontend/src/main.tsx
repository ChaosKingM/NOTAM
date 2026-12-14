import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { App } from './App';
import './index.css';

setWorkerUrl(new URL(maplibreWorkerUrl, window.location.href).href);

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root was not found.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
