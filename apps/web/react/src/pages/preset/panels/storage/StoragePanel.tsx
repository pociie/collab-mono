import { useEffect, useCallback, useMemo, useRef } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { useWorkAreaCatalogQuery } from '@/application/queries/use-work-area-catalog-query';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useCanManageStorage } from '@/application/authorization/use-session-authority';
import { AppError } from '@/application/errors/app-error';
import { httpJson } from '@/application/http/http-client';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import {
  saveObsidianSettingsWorkflow,
  saveNotionSettingsWorkflow,
} from '@/application/workflows/save-storage-settings';
import { useStorageStore } from '../../store/storage-store';
import { usePresetStore } from '../../store/preset-store';
import { TEAM_API, WORKSPACE_API } from './types';
import type {
  AdapterKind,
  AdapterConnectionState,
  MergedStorageStatus,
  StorageCombinedTestResultDto,
} from './types';
import type { StorageTestResultDto } from '@collab/app-admin';
import type { ObsidianCreds } from './ObsidianSetupForm';
import type { NotionCredentials } from '@/pages/preset/panels/storage/NotionSetupForm';
import { AdapterCard } from './AdapterCard';
import { NotionSetupForm } from './NotionSetupForm';
import { ObsidianSetupForm } from './ObsidianSetupForm';
import styles from './storage-panel.module.css';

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

async function testEndpoint(url: string, body: object): Promise<StorageTestResultDto> {
  return httpJson<StorageTestResultDto>(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage: '저장소 연결을 확인하지 못했습니다.',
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
  const hasEndpointError = [...team.diagnostics, ...workspace.diagnostics].some(
    item => item.severity === 'error',
  );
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
    diagnostics: [],
    error: hasEndpointError ? '저장소 연결을 확인하지 못했습니다.' : undefined,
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
  try {
    const [team, ws] = await Promise.all([
      testEndpoint(`${TEAM_API}/test`, {
        adapter: 'notion',
        notionToken: token,
      }),
      testEndpoint(`${WORKSPACE_API}/test`, {
        adapter: 'notion',
        notionToken: token,
        areaIds,
      }),
    ]);
    return combineTestResult('notion', team, ws);
  } catch (error) {
    return errorResult(
      'notion',
      error instanceof AppError && (error.status === 403 || error.status === 404)
        ? '저장소 관리 리소스를 사용할 수 없습니다.'
        : '저장소 연결을 확인하지 못했습니다.',
    );
  }
}

async function testObsidian(
  creds: ObsidianCreds,
  areaIds: string[],
): Promise<StorageCombinedTestResultDto> {
  try {
    const [team, ws] = await Promise.all([
      testEndpoint(`${TEAM_API}/test`, {
        adapter: 'obsidian',
        obsidianApiUrl: creds.apiUrl,
        obsidianApiKey: creds.apiKey,
      }),
      testEndpoint(`${WORKSPACE_API}/test`, {
        adapter: 'obsidian',
        obsidianApiUrl: creds.apiUrl,
        obsidianApiKey: creds.apiKey,
        areaIds,
      }),
    ]);
    return combineTestResult('obsidian', team, ws);
  } catch (error) {
    return errorResult(
      'obsidian',
      error instanceof AppError && (error.status === 403 || error.status === 404)
        ? '저장소 관리 리소스를 사용할 수 없습니다.'
        : '저장소 연결을 확인하지 못했습니다.',
    );
  }
}

// ── StoragePanel ──────────────────────────────────────────────────────────────

export function StoragePanel() {
  const { expandedFor, setExpandedFor } = useStorageStore();
  const canManageStorage = useCanManageStorage();
  const setActiveCategory = usePresetStore(state => state.setActiveCategory);
  const errorRef = useRef<HTMLDivElement>(null);
  const {
    data: status,
    error: fetchError,
    isLoading,
    refetch,
  } = useStorageStatusQuery(canManageStorage);

  useEffect(() => {
    if (fetchError) errorRef.current?.focus();
  }, [fetchError]);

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

  if (!canManageStorage) {
    return (
      <div
        className={styles.statusPanel}
        data-component="forbidden-state"
        data-resource="storage"
        data-state="forbidden"
      >
        <h3 tabIndex={-1} data-slot="heading">
          저장소 관리 권한이 없습니다
        </h3>
        <p>저장소 상태와 자격증명은 표시하거나 요청하지 않습니다.</p>
        <button
          type="button"
          className={styles.actionButton}
          data-slot="return-action"
          onClick={() => setActiveCategory('general')}
        >
          일반 설정으로 돌아가기
        </button>
      </div>
    );
  }

  if (fetchError) {
    const unavailable =
      fetchError instanceof AppError && (fetchError.status === 403 || fetchError.status === 404);
    return (
      <div
        ref={errorRef}
        className={`${styles.statusPanel} ${styles.errorStatus}`}
        role="alert"
        tabIndex={-1}
        data-component="storage-management-panel"
        data-state="retryable-error"
      >
        <Icon name="alert-triangle" size={14} />
        {unavailable
          ? '저장소 관리 리소스를 사용할 수 없습니다.'
          : '저장소 상태를 확인하지 못했습니다.'}
        <button
          type="button"
          className={styles.actionButton}
          data-slot="retry-action"
          onClick={() => void refetch()}
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (isLoading || !status) {
    return (
      <div
        className={styles.loading}
        role="status"
        aria-live="polite"
        data-component="storage-management-panel"
        data-state="loading"
        data-slot="status"
      >
        <span className={styles.spinner} aria-hidden="true" />
        저장소 설정을 불러오는 중…
      </div>
    );
  }
  const obsidianApiUrl = detailString(status, 'obsidianApiUrl');
  const syncedAt = latestSyncedAt(status);

  return (
    <div className={styles.root} data-component="storage-management-panel" data-state="success">
      <div className={styles.sectionLabel}>저장소 어댑터</div>

      <div className={styles.adapterGrid} data-slot="credential-form">
        {status.available.map(adapter => {
          const state = connectionState(adapter, status);
          const isOpen = expandedFor === adapter;
          return (
            <div
              key={adapter}
              className={`${styles.adapterItem} ${isOpen ? styles.adapterItemOpen : ''}`}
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
                  onTest={token => testNotion(token, enabledAreaIds)}
                  onSave={(creds, activate) => handleNotionSave(creds, activate)}
                  onCancel={() => setExpandedFor(null)}
                />
              )}

              {isOpen && adapter === 'obsidian' && (
                <ObsidianSetupForm
                  currentState={state}
                  currentApiUrl={obsidianApiUrl}
                  obsidianConfigured={status.configured.obsidian}
                  onTest={creds => testObsidian(creds, enabledAreaIds)}
                  onSave={(creds, activate) => handleObsidianSave(creds, activate)}
                  onCancel={() => setExpandedFor(null)}
                />
              )}
            </div>
          );
        })}
      </div>

      <div data-slot="diagnostics">
        <div className={`${styles.sectionLabel} ${styles.statusSection}`}>현재 상태</div>

        {obsidianApiUrl && (
          <div className={styles.statusRow}>
            <div className={styles.statusRowMeta}>
              <div className={styles.statusRowLabel}>Obsidian API URL</div>
            </div>
            <code className={styles.endpointValue} data-visual-sensitive="true">
              {obsidianApiUrl}
            </code>
          </div>
        )}

        <div className={styles.statusRow} data-slot="configured-state">
          <div className={styles.statusRowMeta}>
            <div className={styles.statusRowLabel}>구성 상태</div>
          </div>
          <span className={styles.metricValue}>
            {status.current ? `${status.current} 사용 중` : '구성 확인 필요'}
          </span>
        </div>

        <div className={styles.statusRow}>
          <div className={styles.statusRowMeta}>
            <div className={styles.statusRowLabel}>로드된 프로젝트</div>
          </div>
          <span className={styles.metricValue}>{status.counts.teams ?? 0}개</span>
        </div>

        <div className={styles.statusRow}>
          <div className={styles.statusRowMeta}>
            <div className={styles.statusRowLabel}>로드된 문서</div>
          </div>
          <span className={styles.metricValue}>{status.counts.documents ?? 0}개</span>
        </div>

        {syncedAt && (
          <div className={styles.statusRow}>
            <div className={styles.statusRowMeta}>
              <div className={styles.statusRowLabel}>최근 동기화</div>
            </div>
            <span className={styles.timestampValue}>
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
          <div
            className={`${styles.statusPanel} ${styles.errorStatus} ${styles.statusError}`}
            role="status"
            aria-live="polite"
            data-slot="status"
          >
            <Icon name="alert-triangle" size={14} />
            저장소 상태 일부를 확인하지 못했습니다. 다시 시도해 주세요.
          </div>
        )}
      </div>

      <button
        type="button"
        className={styles.actionButton}
        data-slot="recovery-action"
        onClick={() => void refetch()}
      >
        저장소 상태 다시 확인
      </button>
      <p className={styles.srStatus} role="status" aria-live="polite" data-slot="status">
        저장소 관리 권한과 구성 상태가 서버 응답으로 확인됐습니다.
      </p>
    </div>
  );
}
