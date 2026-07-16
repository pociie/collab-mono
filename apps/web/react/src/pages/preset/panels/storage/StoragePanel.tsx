import { useEffect, useCallback, useMemo } from 'react';
import { Icon } from '@/features/display/ui/Icon';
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
  StorageCombinedTestResultDto,
} from './types';
import type { StorageTestResultDto } from '@collab/app-team-api';
import type { ObsidianCreds } from './ObsidianSetupForm';
import type { NotionCredentials } from '@/pages/preset/panels/storage/NotionSetupForm';
import { AdapterCard } from './AdapterCard';
import { NotionSetupForm } from './NotionSetupForm';
import { ObsidianSetupForm } from './ObsidianSetupForm';

// ── 연결 상태 계산 ─────────────────────────────────────────────────────────────

function connectionState(
  adapter: AdapterKind,
  status: MergedStorageStatus,
): AdapterConnectionState {
  const teamReady = status.endpoints.team.configured[adapter];
  const workspaceReady = status.endpoints.workspace.configured[adapter];
  const hasCurrentError =
    adapter === status.current &&
    Boolean(status.endpoints.team.error || status.endpoints.workspace.error);
  if (hasCurrentError) return 'error';
  if (adapter === status.current && teamReady && workspaceReady) return 'active';
  if (teamReady && workspaceReady) return 'ready';
  if (teamReady || workspaceReady) return 'partial';
  return 'unconfigured';
}

// ── 연결 테스트 헬퍼 ──────────────────────────────────────────────────────────

async function postJson(url: string, body: object): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function errorResult(
  adapter: AdapterKind,
  message: string,
  service?: 'team' | 'workspace',
): StorageCombinedTestResultDto {
  return {
    ok: false,
    adapter,
    endpoints: {},
    counts: {},
    discovered: {},
    diagnostics: [
      {
        code: service ? `${service}.storage_test_failed` : 'storage_test_failed',
        severity: 'error',
        message,
        target: service,
      },
    ],
    error: message,
  };
}

function combineTestResult(
  adapter: AdapterKind,
  team: StorageTestResultDto,
  workspace: StorageTestResultDto,
): StorageCombinedTestResultDto {
  const diagnostics = [...team.diagnostics, ...workspace.diagnostics];
  return {
    ok: team.ok && workspace.ok,
    adapter,
    endpoints: { team, workspace },
    counts: {
      teams: team.itemCount,
      documents: workspace.itemCount,
    },
    discovered: {
      ...(team.discovered ?? {}),
      ...(workspace.discovered ?? {}),
    },
    diagnostics,
    error: diagnostics.find(item => item.severity === 'error')?.message,
  };
}

function detailString(status: MergedStorageStatus, key: string): string | undefined {
  const value = status.endpoints.workspace.details?.[key] ?? status.endpoints.team.details?.[key];
  return typeof value === 'string' ? value : undefined;
}

function latestSyncedAt(status: MergedStorageStatus): string | undefined {
  return status.endpoints.workspace.lastSyncedAt ?? status.endpoints.team.lastSyncedAt;
}

async function testNotion(token: string, areaIds: string[]): Promise<StorageCombinedTestResultDto> {
  const [teamRes, wsRes] = await Promise.all([
    postJson(`${TEAM_API}/test`, {
      adapter: 'notion',
      notionToken: token,
    }),
    postJson(`${WORKSPACE_API}/test`, {
      adapter: 'notion',
      notionToken: token,
      areaIds,
    }),
  ]);

  if (!teamRes.ok) {
    const msg = await teamRes.text().catch(() => String(teamRes.status));
    return errorResult('notion', `팀 서비스: ${msg}`, 'team');
  }
  if (!wsRes.ok) {
    const msg = await wsRes.text().catch(() => String(wsRes.status));
    return errorResult('notion', `워크스페이스: ${msg}`, 'workspace');
  }

  const [team, ws] = await Promise.all([
    teamRes.json() as Promise<StorageTestResultDto>,
    wsRes.json() as Promise<StorageTestResultDto>,
  ]);
  return combineTestResult('notion', team, ws);
}

async function testObsidian(
  creds: ObsidianCreds,
  areaIds: string[],
): Promise<StorageCombinedTestResultDto> {
  const [teamRes, wsRes] = await Promise.all([
    postJson(`${TEAM_API}/test`, {
      adapter: 'obsidian',
      obsidianApiUrl: creds.apiUrl,
      obsidianApiKey: creds.apiKey,
    }),
    postJson(`${WORKSPACE_API}/test`, {
      adapter: 'obsidian',
      obsidianApiUrl: creds.apiUrl,
      obsidianApiKey: creds.apiKey,
      areaIds,
    }),
  ]);

  if (!teamRes.ok) {
    const msg = await teamRes.text().catch(() => String(teamRes.status));
    return errorResult('obsidian', `팀 서비스: ${msg}`, 'team');
  }
  if (!wsRes.ok) {
    const msg = await wsRes.text().catch(() => String(wsRes.status));
    return errorResult('obsidian', `워크스페이스: ${msg}`, 'workspace');
  }

  const [team, ws] = await Promise.all([
    teamRes.json() as Promise<StorageTestResultDto>,
    wsRes.json() as Promise<StorageTestResultDto>,
  ]);
  return combineTestResult('obsidian', team, ws);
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

  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const { data: catalog } = useWorkAreaCatalogQuery(activeTeamId || undefined);
  const enabledAreaIds = catalog?.workAreas.map(a => a.workAreaId) ?? [];
  const scope = useMemo(
    () => ({ teamId: activeTeamId, projectId: activeProjectId, userId: currentUserId ?? '' }),
    [activeTeamId, activeProjectId, currentUserId],
  );

  const executor = useMutationExecutor();

  useEffect(() => {
    setExpandedFor(null);
  }, [setExpandedFor]);

  const handleObsidianSave = useCallback(
    async (creds: ObsidianCreds, activate: boolean) => {
      await executor.run(saveObsidianSettingsWorkflow, {
        kind: 'obsidian',
        apiUrl: creds.apiUrl,
        apiKey: creds.apiKey,
        activate,
        scope,
      });
      setExpandedFor(null);
    },
    [executor, scope, setExpandedFor],
  );

  const handleNotionSave = useCallback(
    async (creds: NotionCredentials, activate: boolean) => {
      await executor.run(saveNotionSettingsWorkflow, {
        kind: 'notion',
        notionToken: creds.notionToken,
        notionTeamsDbId: creds.notionTeamsDbId,
        notionDocumentsDbId: creds.notionDocumentsDbId,
        activate,
        scope,
      });
      setExpandedFor(null);
    },
    [executor, scope, setExpandedFor],
  );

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
  const obsidianApiUrl = detailString(status, 'obsidianApiUrl');
  const syncedAt = latestSyncedAt(status);

  return (
    <>
      <div className="stm-section">저장소 어댑터</div>

      <div className="stm-adapter-grid">
        {status.available.map(adapter => {
          const state = connectionState(adapter, status);
          const isOpen = expandedFor === adapter;
          return (
            <div
              key={adapter}
              className={`stm-adapter-item${isOpen ? ' stm-adapter-item--open' : ''}`}
            >
              <AdapterCard
                adapter={adapter}
                state={state}
                isOpen={isOpen}
                onSelect={() => onSelect(adapter)}
              />

              {isOpen && adapter === 'notion' && (
                <NotionSetupForm
                  currentState={state}
                  notionConfigured={status.configured.notion}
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
                  currentApiUrl={obsidianApiUrl}
                  obsidianConfigured={status.configured.obsidian}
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

      <div className="stm-section" style={{ marginTop: 16 }}>
        현재 상태
      </div>

      {obsidianApiUrl && (
        <div className="stm-row">
          <div className="stm-row-meta">
            <div className="stm-row-label">Obsidian API URL</div>
          </div>
          <code style={{ fontSize: 11, color: 'var(--fg-muted)', wordBreak: 'break-all' }}>
            {obsidianApiUrl}
          </code>
        </div>
      )}

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">로드된 프로젝트</div>
        </div>
        <span style={{ fontSize: 13, color: 'var(--fg-muted)' }}>{status.counts.teams ?? 0}개</span>
      </div>

      <div className="stm-row">
        <div className="stm-row-meta">
          <div className="stm-row-label">로드된 문서</div>
        </div>
        <span style={{ fontSize: 13, color: 'var(--fg-muted)' }}>
          {status.counts.documents ?? 0}개
        </span>
      </div>

      {syncedAt && (
        <div className="stm-row">
          <div className="stm-row-meta">
            <div className="stm-row-label">최근 동기화</div>
          </div>
          <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>
            {new Date(syncedAt).toLocaleString('ko-KR', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      )}

      {status.errors.length > 0 && (
        <div className="stm-status-bar error" style={{ marginTop: 12 }}>
          <Icon name="alert-triangle" size={14} />
          {status.errors.join(' · ')}
        </div>
      )}
    </>
  );
}
