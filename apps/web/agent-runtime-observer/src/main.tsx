import React from 'react';
import { createRoot } from 'react-dom/client';
import { AgentRuntimeObserverApp } from './AgentRuntimeObserverApp';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AgentRuntimeObserverApp />
  </React.StrictMode>,
);
