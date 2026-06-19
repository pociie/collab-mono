export type AdapterKind = 'obsidian' | 'notion';

export interface ServiceStorageStatus {
  current:              AdapterKind;
  available:            AdapterKind[];
  obsidianApiUrl?:      string;
  obsidianConfigured:   boolean;
  notionConfigured:     boolean;
  notionDocumentsUrl?:  string;
  revision?:            string;
  lastSyncedAt?:        string;
  teamCount?:           number;
  documentCount?:       number;
  refreshMs?:           number;
  error?:               string;
}

export interface MergedStorageStatus {
  current:              AdapterKind;
  available:            AdapterKind[];
  obsidianApiUrl?:      string;
  obsidianConfigured:   boolean;
  notionConfigured:     boolean;
  notionDocumentsUrl?:  string;
  lastSyncedAt?:        string;
  teamCount?:           number;
  documentCount?:       number;
  error?:               string;
}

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

export const TEAM_API      = '/team-admin/storage'      as const;
export const WORKSPACE_API = '/workspace-admin/storage' as const;

export async function fetchBothStatus(): Promise<MergedStorageStatus> {
  const [teamRes, wsRes] = await Promise.all([
    fetch(TEAM_API,      { cache: 'no-store' }),
    fetch(WORKSPACE_API, { cache: 'no-store' }),
  ]);
  if (!teamRes.ok) throw new Error(`팀 서비스 ${teamRes.status}`);
  if (!wsRes.ok)   throw new Error(`워크스페이스 서비스 ${wsRes.status}`);

  const [team, ws] = await Promise.all([
    teamRes.json() as Promise<ServiceStorageStatus>,
    wsRes.json()   as Promise<ServiceStorageStatus>,
  ]);

  return {
    current:             team.current,
    available:           team.available.filter(a => ws.available.includes(a)),
    obsidianApiUrl:      team.obsidianApiUrl || ws.obsidianApiUrl,
    obsidianConfigured:  team.obsidianConfigured && ws.obsidianConfigured,
    notionConfigured:    team.notionConfigured  && ws.notionConfigured,
    notionDocumentsUrl:  ws.notionDocumentsUrl || team.notionDocumentsUrl,
    lastSyncedAt:        ws.lastSyncedAt || team.lastSyncedAt,
    teamCount:           team.teamCount,
    documentCount:       ws.documentCount,
    error:               [team.error, ws.error].filter(Boolean).join(' · ') || undefined,
  };
}
