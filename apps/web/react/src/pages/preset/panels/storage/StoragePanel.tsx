import { useEffect, useCallback, useMemo } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { useBootstrapQuery } from '@/application/queries/use-bootstrap-query';
import { useWorkAreaCatalogQuery } from '@/application/queries/use-work-area-catalog-query';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import {
  saveObsidianSettingsWorkflow,
  saveNotionSettingsWorkflow,
} from '@/application/workflows/save-storage-settings';
import { useStorageStore } from '../../store/storage-store';
import { TEAM_API, WORKSPACE_API } from './types';
import type {
  AdapterKind,
  AdapterConnectionState,
  MergedStorageStatus,
  StorageTestResult,
} from './types';
import type { ObsidianCreds } from './ObsidianSetupForm';
import type { NotionCredentials } from '@/pages/preset/panels/storage/NotionSetupForm';
import { AdapterCard }       from './AdapterCard';
import { NotionSetupForm }   from './NotionSetupForm';
import { ObsidianSetupForm } from './ObsidianSetupForm';

// ── 연결 상태 계산 ─────────────────────────────────────────────────────────────

function connectionState(
  adapter: AdapterKind,
  status:  MergedStorageStatus,
): AdapterConnectionState {
  if (adapter === status.current) return 'active';
  if (adapter === 'obsidian') return status.obsidianConfigured ? 'ready' : 'unconfigured';
  if (adapter === 'notion')   return status.notionConfigured   ? 'ready' : 'unconfigured';
  return 'unconfigured';
}

// ── 연결 테스트 헬퍼 ──────────────────────────────────────────────────────────

async function postJson(url: string, body: object): Promise<Response> {
  return fetch(url, {
    method:  'POST',
    headers: { 'content-type': 'application/json' },
    body:    JSON.stringify(body),
  });
}

async function testNotion(
  token: string,
  areaIds: string[],
): Promise<StorageTestResult> {
  const [teamRes, wsRes] = await Promise.all([
    postJson(`${TEAM_API}/test`, {
      adapter:     'notion',
      notionToken: token,
    }),
    postJson(`${WORKSPACE_API}/test`, {
      adapter:     'notion',
      notionToken: token,
      areaIds,
    }),
  ]);

  if (!teamRes.ok) {
    const msg = await teamRes.text().catch(() => String(teamRes.status));
    return { ok: false, error: `팀 서비스: ${msg}` };
  }
  if (!wsRes.ok) {
    const msg = await wsRes.text().catch(() => String(wsRes.status));
    return { ok: false, error: `워크스페이스: ${msg}` };
  }

  const [team, ws] = await Promise.all([
    teamRes.json() as Promise<StorageTestResult>,
    wsRes.json()   as Promise<StorageTestResult>,
  ]);
  if (!team.ok) return team;
  if (!ws.ok)   return ws;
  return {
    ok:                 true,
    teamCount:          team.teamCount,
    teamsDbId:          team.teamsDbId,
    documentCount:      ws.documentCount,
    notionTypeOptions:  ws.notionTypeOptions,
    missingProperties:  ws.missingProperties,
    foundDbId:          ws.foundDbId,
    isNewDb:            ws.isNewDb,
  };
}

async function testObsidian(
  creds:   ObsidianCreds,
  areaIds: string[],
): Promise<StorageTestResult> {
  const [teamRes, wsRes] = await Promise.all([
    postJson(`${TEAM_API}/test`,      { adapter: 'obsidian', obsidianApiUrl: creds.apiUrl, obsidianApiKey: creds.apiKey }),
    postJson(`${WORKSPACE_API}/test`, { adapter: 'obsidian', obsidianApiUrl: creds.apiUrl, obsidianApiKey: creds.apiKey, areaIds }),
  ]);

  if (!teamRes.ok) {
    const msg = await teamRes.text().catch(() => String(teamRes.status));
    return { ok: false, error: `팀 서비스: ${msg}` };
  }
  if (!wsRes.ok) {
    const msg = await wsRes.text().catch(() => String(wsRes.status));
    return { ok: false, error: `워크스페이스: ${msg}` };
  }

  const [team, ws] = await Promise.all([
    teamRes.json() as Promise<StorageTestResult>,
    wsRes.json()   as Promise<StorageTestResult>,
  ]);
  if (!team.ok) return team;
  if (!ws.ok)   return ws;
  return {
    ok:                  true,
    teamCount:           team.teamCount,
    documentCount:       ws.documentCount,
    obsidianVersion:     ws.obsidianVersion,
    obsidianKindFolders: ws.obsidianKindFolders,
    needsInit:           ws.needsInit,
  };
}

// ── StoragePanel ──────────────────────────────────────────────────────────────

export function StoragePanel() {
  const {
    expandedFor,
    setExpandedFor,
    verifiedNotionToken,
    verifiedObsidianKey,
    setVerifiedNotionToken,
    setVerifiedObsidianKey,
  } = useStorageStore();
  const { data: status, error: fetchError, isLoading } = useStorageStatusQuery();

  const { data: bootstrap } = useBootstrapQuery();
  const teamId = bootstrap?.ok ? bootstrap.context.activeTeamId : undefined;
  const { data: catalog } = useWorkAreaCatalogQuery(teamId);
  const enabledAreaIds = catalog?.workAreas.map(a => a.workAreaId) ?? [];

  const activeTeamId    = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const currentUserId   = useProjectWorkspaceStore(s => s.currentUserId);
  const scope = useMemo(
    () => ({ teamId: activeTeamId, projectId: activeProjectId, userId: currentUserId ?? '' }),
    [activeTeamId, activeProjectId, currentUserId],
  );

  const executor = useMutationExecutor();

  useEffect(() => {
    setExpandedFor(null);
  }, [setExpandedFor]);

  const handleObsidianSave = useCallback(async (creds: ObsidianCreds, activate: boolean) => {
    await executor.run(saveObsidianSettingsWorkflow, {
      kind: 'obsidian',
      apiUrl: creds.apiUrl,
      apiKey: creds.apiKey,
      activate,
      scope,
    });
    setExpandedFor(null);
  }, [executor, scope, setExpandedFor]);

  const handleNotionSave = useCallback(async (creds: NotionCredentials, activate: boolean) => {
    await executor.run(saveNotionSettingsWorkflow, {
      kind: 'notion',
      notionToken:         creds.notionToken,
      notionTeamsDbId:     creds.notionTeamsDbId,
      notionDocumentsDbId: creds.notionDocumentsDbId,
      activate,
      scope,
    });
    setExpandedFor(null);
  }, [executor, scope, setExpandedFor]);

  function onSelect(adapter: AdapterKind) {
    setExpandedFor(expandedFor === adapter ? null : adapter);
  }

  if (fetchError) {
    return (
      <div className="stm-status-bar error">
        <Icon name="alert-triangle" size={14} />
        서비스에 연결할 수 없습니다: {fetchError.message}
      </div>
    );
  }

  if (isLoading || !status) {
    return (
      <div className="stm-loading">
        <span className="cs-spinner" />
        저장소 설정을 불러오는 중…
      </div>
    );
  }

  return (
    <>
      <div className="stm-section">저장소 어댑터</div>

      <div className="stm-adapter-grid">
        {status.available.map(adapter => {
          const state  = connectionState(adapter, status);
          const isOpen = expandedFor === adapter;
          return (
            <div key={adapter} className={`stm-adapter-item${isOpen ? ' stm-adapter-item--open' : ''}`}>
              <AdapterCard
                adapter={adapter}
                state={state}
                isOpen={isOpen}
                onSelect={() => onSelect(adapter)}
              />

              {isOpen && adapter === 'notion' && (
                <NotionSetupForm
                  currentState={state}
                  notionConfigured={status.notionConfigured}
                  verifiedToken={verifiedNotionToken ?? undefined}
                  onTest={async token => {
                    const res = await testNotion(token, enabledAreaIds);
                    if (res.ok) setVerifiedNotionToken(token);
                    return res;
                  }}
                  onSave={(creds, activate) => handleNotionSave(creds, activate)}
                  onCancel={() => setExpandedFor(null)}
                />
              )}

              {isOpen && adapter === 'obsidian' && (
                <ObsidianSetupForm
                  currentState={state}
                  currentApiUrl={status.obsidianApiUrl}
                  obsidianConfigured={status.obsidianConfigured}
                  verifiedApiKey={verifiedObsidianKey ?? undefined}
                  onTest={async creds => {
                    const res = await testObsidian(creds, enabledAreaIds);
                    if (res.ok) setVerifiedObsidianKey(creds.apiKey);
                    return res;
                  }}
                  onSave={(creds, activate) => handleObsidianSave(creds, activate)}
                  onCancel={() => setExpandedFor(null)}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="stm-section" style={{ marginTop: 16 }}>현재 상태</div>

      {status.obsidianApiUrl && (
        <div className="stm-row">
          <div className="stm-row-meta">
            <div className="stm-row-label">Obsidian API URL</div>
          </div>
          <code style={{ fontSize: 11, color: 'var(--fg-muted)', wordBreak: 'break-all' }}>
            {status.obsidianApiUrl}
          </code>
        </div>
      )}

      <div className="stm-row">
        <div className="stm-row-meta"><div className="stm-row-label">로드된 프로젝트</div></div>
        <span style={{ fontSize: 13, color: 'var(--fg-muted)' }}>{status.teamCount ?? 0}개</span>
      </div>

      <div className="stm-row">
        <div className="stm-row-meta"><div className="stm-row-label">로드된 문서</div></div>
        <span style={{ fontSize: 13, color: 'var(--fg-muted)' }}>{status.documentCount ?? 0}개</span>
      </div>

      {status.lastSyncedAt && (
        <div className="stm-row">
          <div className="stm-row-meta"><div className="stm-row-label">최근 동기화</div></div>
          <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>
            {new Date(status.lastSyncedAt).toLocaleString('ko-KR', {
              month: 'short', day: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          </span>
        </div>
      )}

      {status.error && (
        <div className="stm-status-bar error" style={{ marginTop: 12 }}>
          <Icon name="alert-triangle" size={14} />
          {status.error}
        </div>
      )}
    </>
  );
}
