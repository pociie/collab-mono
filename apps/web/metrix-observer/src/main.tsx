import React from 'react';
import { createRoot } from 'react-dom/client';
import { MetrixObserverApp } from './app/MetrixObserverApp';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MetrixObserverApp />
  </React.StrictMode>,
);
