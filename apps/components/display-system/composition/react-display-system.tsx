import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DisplaySystemPort } from '../application/ports/inbound/display-system-port.js';
import type { DisplayPrefsSnapshot } from '../domain/display-preferences/index.js';
import {
  createBrowserDisplayRuntime,
  getBrowserDisplayRuntime,
  type BrowserDisplayRuntimeOptions,
} from './browser-display-runtime.js';

const DisplaySystemContext = createContext<DisplaySystemPort | null>(null);

export interface DisplaySystemProviderProps {
  children: ReactNode;
  runtime?: DisplaySystemPort;
  runtimeOptions?: BrowserDisplayRuntimeOptions;
}

export function DisplaySystemProvider({
  children,
  runtime,
  runtimeOptions,
}: DisplaySystemProviderProps) {
  const value = useMemo(
    () => runtime ?? createBrowserDisplayRuntime(runtimeOptions),
    [runtime, runtimeOptions],
  );

  return (
    <DisplaySystemContext.Provider value={value}>
      {children}
    </DisplaySystemContext.Provider>
  );
}

export function useDisplaySystem() {
  const runtime = useContext(DisplaySystemContext) ?? getBrowserDisplayRuntime();
  const [preferences, setPreferencesState] = useState<DisplayPrefsSnapshot>(() => runtime.getPreferences());

  useEffect(() => runtime.subscribe(setPreferencesState), [runtime]);

  return {
    runtime,
    preferences,
    setPreferences: runtime.setPreferences,
    registerTarget: runtime.registerTarget,
    appendPreferencesToUrl: runtime.appendPreferencesToUrl,
  };
}
