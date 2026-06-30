export type {
  AdapterKind,
  MergedStorageStatus,
} from '@/application/resources/storage-status-resource.js';
export type {
  StorageCombinedTestResultDto,
} from '@collab/app-team-api';
export {
  TEAM_STORAGE_STATUS_API as TEAM_API,
  WORKSPACE_STORAGE_STATUS_API as WORKSPACE_API,
  fetchStorageStatus as fetchBothStatus,
} from '@/application/resources/storage-status-resource.js';

export type AdapterConnectionState =
  | 'active'        // 현재 사용 중
  | 'ready'         // 설정 완료, 전환 가능
  | 'partial'       // 한쪽 서비스만 설정됨
  | 'error'         // 선택된 어댑터 관련 오류
  | 'unconfigured'; // 자격증명 없음

// ── Document-as-directory structure (Obsidian vault) ─────────────────────────
//
//   collab/documents/{kind}/{slug}/
//     index.md              ← Markdown body
//     {slug}.collab.yaml    ← AST SidecarManifest sidecar
//     assets/
//     fragments/
