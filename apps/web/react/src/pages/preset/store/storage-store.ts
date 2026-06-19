import { create } from 'zustand';
import {
  fetchBothStatus,
} from '../panels/storage/types';
import type { AdapterKind, MergedStorageStatus } from '../panels/storage/types';

// ── 스토어 ────────────────────────────────────────────────────────────────────

interface StorageStore {
  status:     MergedStorageStatus | null;
  fetchError: string | null;
  expandedFor: AdapterKind | null;

  verifiedNotionToken: string | null;
  verifiedObsidianKey: string | null;

  loadStatus:             () => Promise<void>;
  setExpandedFor:         (adapter: AdapterKind | null) => void;
  setVerifiedNotionToken: (token: string) => void;
  setVerifiedObsidianKey: (key: string)   => void;
}

export const useStorageStore = create<StorageStore>()((set) => ({
  status:      null,
  fetchError:  null,
  expandedFor: null,

  verifiedNotionToken: null,
  verifiedObsidianKey: null,

  loadStatus: async () => {
    try {
      set({ status: await fetchBothStatus(), fetchError: null });
    } catch (e) {
      set({ fetchError: e instanceof Error ? e.message : '불러오기 실패' });
    }
  },

  setExpandedFor: (adapter) => set({ expandedFor: adapter }),

  setVerifiedNotionToken: (token) => set({ verifiedNotionToken: token }),
  setVerifiedObsidianKey: (key)   => set({ verifiedObsidianKey: key }),
}));
