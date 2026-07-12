import type { ToolBinding } from '../../../domain/tool-binding/index.js';
import type { ToolBindingStorePort } from '../../../application/ports/outbound/tool-binding-store-port.js';

export type BrowserToolBindingStoreOptions = {
  storageKey?: string;
  initialBindings?: ToolBinding[];
};

const DEFAULT_STORAGE_KEY = 'collab:preset:tool-bindings';

export function createBrowserToolBindingStore(options: BrowserToolBindingStoreOptions = {}): ToolBindingStorePort {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const initialBindings = options.initialBindings ?? [];

  return {
    listBindings() {
      const stored = readStoredBindings(storageKey);
      return stored ?? [...initialBindings];
    },
    saveBinding(binding) {
      const current = readStoredBindings(storageKey);
      const base = current ?? initialBindings;
      const next = [
        ...base.filter(item => item.id !== binding.id),
        binding,
      ];
      writeStoredBindings(storageKey, next);
    },
    deleteBinding(input) {
      const current = readStoredBindings(storageKey);
      const base = current ?? initialBindings;
      const next = base.filter(item => (
        item.toolId !== input.toolId || item.surfaceId !== input.surfaceId
      ));
      writeStoredBindings(storageKey, next);
    },
  };
}

function readStoredBindings(storageKey: string): ToolBinding[] | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { bindings?: ToolBinding[] };
    return Array.isArray(parsed.bindings) ? parsed.bindings : [];
  } catch {
    return [];
  }
}

function writeStoredBindings(storageKey: string, bindings: ToolBinding[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(storageKey, JSON.stringify({ bindings }));
}
