import { useCallback, useEffect, useMemo, useState } from 'react';

const storageKey = (teamId: string, adapter: string) =>
  `collab:enabled-areas:${adapter}:${teamId}`;

function readIds(teamId: string, adapter: string): string[] | null {
  try {
    const raw = localStorage.getItem(storageKey(teamId, adapter));
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : null;
  } catch {
    return null;
  }
}

function writeIds(teamId: string, adapter: string, ids: string[]): void {
  try {
    localStorage.setItem(storageKey(teamId, adapter), JSON.stringify(ids));
  } catch (error) {
    void error;
  }
}

function clearIds(teamId: string, adapter: string): void {
  try {
    localStorage.removeItem(storageKey(teamId, adapter));
  } catch (error) {
    void error;
  }
}

export interface EnabledWorkAreasState {
  /** IDs currently enabled. Empty means "all enabled" (no custom selection). */
  enabledIds: string[];
  /** True when user has made an explicit selection (some may be off). */
  hasCustomSelection: boolean;
  isEnabled: (id: string) => boolean;
  /** Toggle one ID. Pass the full list of available IDs so "all minus one" is handled. */
  toggle: (id: string, allIds: string[]) => void;
  /** Reset to "all enabled" (clears custom selection). */
  enableAll: () => void;
}

export function useEnabledWorkAreas(
  teamId: string | undefined,
  adapter = 'default',
): EnabledWorkAreasState {
  const [stored, setStored] = useState<string[] | null>(() =>
    teamId ? readIds(teamId, adapter) : null,
  );

  // Re-read when teamId or adapter changes
  useEffect(() => {
    setStored(teamId ? readIds(teamId, adapter) : null);
  }, [teamId, adapter]);

  const enabledIds = useMemo(() => stored ?? [], [stored]);
  const hasCustomSelection = stored !== null;

  const isEnabled = useCallback(
    (id: string) => {
      if (!hasCustomSelection) return true;
      return enabledIds.includes(id);
    },
    [enabledIds, hasCustomSelection],
  );

  const toggle = useCallback(
    (id: string, allIds: string[]) => {
      if (!teamId) return;
      let next: string[];
      if (!hasCustomSelection) {
        next = allIds.filter(a => a !== id);
      } else if (enabledIds.includes(id)) {
        next = enabledIds.filter(a => a !== id);
      } else {
        next = [...enabledIds, id];
      }
      if (next.length === allIds.length) {
        clearIds(teamId, adapter);
        setStored(null);
      } else {
        writeIds(teamId, adapter, next);
        setStored(next);
      }
    },
    [teamId, adapter, hasCustomSelection, enabledIds],
  );

  const enableAll = useCallback(() => {
    if (!teamId) return;
    clearIds(teamId, adapter);
    setStored(null);
  }, [teamId, adapter]);

  return { enabledIds, hasCustomSelection, isEnabled, toggle, enableAll };
}
