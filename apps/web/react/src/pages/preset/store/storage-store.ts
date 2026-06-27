import { create } from 'zustand';
import type { AdapterKind } from '@/application/resources/storage-status-resource.js';

// ── 스토어 ────────────────────────────────────────────────────────────────────

interface StorageStore {
  expandedFor: AdapterKind | null;

  verifiedNotionToken: string | null;
  verifiedObsidianKey: string | null;

  setExpandedFor:         (adapter: AdapterKind | null) => void;
  setVerifiedNotionToken: (token: string) => void;
  setVerifiedObsidianKey: (key: string)   => void;
}

export const useStorageStore = create<StorageStore>()((set) => ({
  expandedFor: null,

  verifiedNotionToken: null,
  verifiedObsidianKey: null,

  setExpandedFor: (adapter) => set({ expandedFor: adapter }),

  setVerifiedNotionToken: (token) => set({ verifiedNotionToken: token }),
  setVerifiedObsidianKey: (key)   => set({ verifiedObsidianKey: key }),
}));
