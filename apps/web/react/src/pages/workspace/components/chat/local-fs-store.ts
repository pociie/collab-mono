import { create } from 'zustand';
import { isLocalFsSupported, pickWorkspaceRoot, walkRecursive } from './local-fs';
import type { LocalFsEntry } from './local-fs';

// Browsers never expose the OS-absolute path of a picked folder (privacy
// sandboxing) — only its own name and everything below it. To still produce
// a path string the chat backend can read from the same machine, we ask the
// user once for the absolute prefix up to the picked folder and remember it.
const ROOT_PREFIX_KEY = 'collab:workspace:fsRootPrefix';
const RECENT_KEY      = 'collab:workspace:fsRecent';
const FAVORITES_KEY   = 'collab:workspace:fsFavorites';

export interface RecentFileRef { name: string; relPath: string; }
export interface FavoriteDirRef { name: string; relPath: string; }

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

interface LocalFsStore {
  rootHandle:     FileSystemDirectoryHandle | null;
  rootLabel:      string;
  rootPrefixPath: string;
  index:          LocalFsEntry[];
  indexing:       boolean;
  recentFiles:    RecentFileRef[];
  favoriteDirs:   FavoriteDirRef[];

  setRoot(handle: FileSystemDirectoryHandle, label: string): void;
  setRootPrefixPath(path: string): void;
  setIndex(entries: LocalFsEntry[]): void;
  setIndexing(value: boolean): void;
  addRecent(entry: RecentFileRef): void;
  toggleFavorite(entry: FavoriteDirRef): void;
}

export const useLocalFsStore = create<LocalFsStore>()((set, get) => ({
  rootHandle:     null,
  rootLabel:      '',
  rootPrefixPath: typeof localStorage !== 'undefined' ? localStorage.getItem(ROOT_PREFIX_KEY) ?? '' : '',
  index:          [],
  indexing:       false,
  recentFiles:    typeof localStorage !== 'undefined' ? readJson(RECENT_KEY, []) : [],
  favoriteDirs:   typeof localStorage !== 'undefined' ? readJson(FAVORITES_KEY, []) : [],

  setRoot: (handle, label) => set({ rootHandle: handle, rootLabel: label, index: [] }),

  setRootPrefixPath: (path) => {
    set({ rootPrefixPath: path });
    writeJson(ROOT_PREFIX_KEY, path);
  },

  setIndex: (entries) => set({ index: entries }),
  setIndexing: (value) => set({ indexing: value }),

  addRecent: (entry) => {
    const next = [entry, ...get().recentFiles.filter(r => r.relPath !== entry.relPath)].slice(0, 8);
    set({ recentFiles: next });
    writeJson(RECENT_KEY, next);
  },

  toggleFavorite: (entry) => {
    const exists = get().favoriteDirs.some(f => f.relPath === entry.relPath);
    const next = exists
      ? get().favoriteDirs.filter(f => f.relPath !== entry.relPath)
      : [...get().favoriteDirs, entry];
    set({ favoriteDirs: next });
    writeJson(FAVORITES_KEY, next);
  },
}));

// Shared by both the 📎 finder modal and the "@" mention popover so the
// workspace root only needs to be picked (and recursively indexed) once.
export async function connectWorkspaceRoot(): Promise<boolean> {
  if (!isLocalFsSupported()) return false;
  try {
    const handle = await pickWorkspaceRoot();
    const { setRoot, setIndexing, setIndex } = useLocalFsStore.getState();
    setRoot(handle, handle.name);
    setIndexing(true);
    try {
      setIndex(await walkRecursive(handle));
    } finally {
      setIndexing(false);
    }
    return true;
  } catch {
    return false; // user cancelled the picker, or permission was denied
  }
}

export function resolveAbsolutePath(relPath: string): string {
  const { rootPrefixPath, rootLabel } = useLocalFsStore.getState();
  const prefix = rootPrefixPath.trim().replace(/\/$/, '');
  if (prefix) return `${prefix}/${relPath}`;
  // No absolute prefix configured yet — fall back to a root-relative label
  // so the path is still meaningful in the UI and chip display.
  return `${rootLabel}/${relPath}`;
}
