export type {
  AdapterKind,
  ServiceStorageStatus,
  MergedStorageStatus,
} from '@/application/resources/storage-status-resource.js';
export {
  TEAM_STORAGE_STATUS_API as TEAM_API,
  WORKSPACE_STORAGE_STATUS_API as WORKSPACE_API,
  fetchStorageStatus as fetchBothStatus,
} from '@/application/resources/storage-status-resource.js';

export type AdapterConnectionState =
  | 'active'        // 현재 사용 중
  | 'ready'         // 설정 완료, 전환 가능
  | 'unconfigured'; // 자격증명 없음

export interface StorageTestResult {
  ok:                  boolean;
  teamCount?:          number;
  documentCount?:      number;
  error?:              string;
  // Notion schema validation
  notionTypeOptions?:  string[];
  missingProperties?:  string[];
  teamsDbId?:          string;   // Teams DB found during test
  foundDbId?:          string;   // DB found/created — save as notionDocumentsDbId
  isNewDb?:            boolean;  // true if a new DB was created
  // Obsidian connection info
  obsidianVersion?:    string;
  obsidianKindFolders?: string[];
  needsInit?:          boolean;  // true if vault structure was missing (no areaIds passed)
}

// ── Document-as-directory structure (Obsidian vault) ─────────────────────────
//
//   collab/documents/{kind}/{slug}/
//     index.md              ← Markdown body
//     {slug}.collab.yaml    ← AST SidecarManifest sidecar
//     assets/
//     fragments/
