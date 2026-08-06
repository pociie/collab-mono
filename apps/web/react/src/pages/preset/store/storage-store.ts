import { create } from 'zustand';
import type { AdapterKind } from '@/application/resources/storage-status-resource.js';

// ── 스토어 ────────────────────────────────────────────────────────────────────

interface StorageStore {
  expandedFor: AdapterKind | null;

  setExpandedFor: (adapter: AdapterKind | null) => void;
}

export const useStorageStore = create<StorageStore>()(set => ({
  expandedFor: null,

  setExpandedFor: adapter => set({ expandedFor: adapter }),
}));
