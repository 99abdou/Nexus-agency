import React from 'react';
import ReactDOM from 'react-dom/client';
import setupLocatorUI from '@locator/runtime';
import { App } from './App';

if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) {
  setupLocatorUI();
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
