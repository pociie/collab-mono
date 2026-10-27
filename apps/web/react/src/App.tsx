import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AppFrame } from '@/features/layout/frame/AppFrame';
import { MutationErrorToast, Sidebar, Topbar } from '@/features/layout/frame';
import { useDisplayPrefs } from '@/features/display/design/useDisplayPrefs';
import { DesignSystemPanel } from '@/features/display/design';
import { NavigatorProvider } from '@/features/route/NavigatorProvider';
import { useNavigator } from '@/features/route/navigator';
import { CurrentRoute } from '@/features/route/routes';
import { ROUTES } from '@shared/navigation/routes';
import { TeamSelectionProvider } from '@/features/team/TeamSelectionProvider';
import { PresetSettingsModal } from '@/pages/preset/components/PresetSettingsModal';
import { usePresetStore } from '@/pages/preset/store/preset-store';
import type { CategoryId } from '@/pages/preset/preset-view-model';
import {
  useDirectWorkspaceLoader,
  useWorkspaceLoader,
} from '@/application/queries/use-project-workspace-query';
import { useRevisionPoller } from '@/application/queries/use-revision-poller';
import { useNavigationQuery } from '@/application/queries/use-navigation-query';
import {
  usePersonalSettingsQuery,
  useUpdatePersonalSettings,
} from '@/application/queries/use-personal-settings-query';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import { useTeamDashboardSummaryQuery } from '@/application/queries/use-team-dashboard-summary-query';
import {
  useAuthUsersQuery,
  useDirectDashboardSession,
  useLoginMutation,
  useLogoutMutation,
  type AuthSessionDto,
} from '@/application/queries/use-session-query';
import {
  DIRECT_DASHBOARD_ENABLED,
  shouldPromptForDirectStorageSetup,
} from '@/application/runtime/direct-dashboard';
import { AppError } from '@/application/errors/app-error';
import { StartupGate } from '@/features/onboarding/StartupGate';
import projectContextStyles from './project-context.module.css';

const gateShell: CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--bg)',
  color: 'var(--fg)',
  padding: 24,
};

const gateCard: CSSProperties = {
  width: 'min(440px, 100%)',
  display: 'grid',
  gap: 16,
  padding: 24,
  border: '1px solid var(--border)',
  borderRadius: 14,
  background: 'var(--surface)',
  boxShadow: 'var(--shadow-lg)',
};

const gateButton: CSSProperties = {
  height: 38,
  padding: '0 16px',
  borderRadius: 8,
  border: '1px solid var(--primary)',
  background: 'var(--primary)',
  color: '#fff',
  fontFamily: 'inherit',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
};

function GateMessage({
  title,
  description,
  state = 'pending',
}: {
  title: string;
  description?: string;
  state?: 'pending' | 'retryable-error';
}) {
  return (
    <div style={gateShell} data-component="onboarding-shell" data-state={state}>
      <section style={gateCard} data-component="authenticated-startup" data-slot="route">
        <div style={{ fontSize: 22, fontWeight: 800 }}>
          Collab<span style={{ color: 'var(--fg-subtle)' }}>.AI</span>
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 18 }} data-slot="heading">
            {title}
          </h1>
          {description && (
            <p
              style={{ margin: '8px 0 0', color: 'var(--fg-muted)', lineHeight: 1.55 }}
              data-slot="status"
              role={state === 'retryable-error' ? 'alert' : 'status'}
            >
              {description}
            </p>
          )}
          {!description && state === 'pending' && (
            <p data-slot="status" role="status" aria-live="polite">
              잠시만 기다려 주세요.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function LoginScreen() {
  const users = useAuthUsersQuery();
  const login = useLoginMutation();
  const [selectedUserId, setSelectedUserId] = useState('');

  useEffect(() => {
    const firstUserId = users.data?.users[0]?.userId;
    if (!selectedUserId && firstUserId) {
      setSelectedUserId(firstUserId);
    }
  }, [selectedUserId, users.data?.users]);

  const availableUsers = users.data?.users ?? [];

  return (
    <div style={gateShell}>
      <section style={gateCard} aria-labelledby="login-title">
        <div style={{ fontSize: 22, fontWeight: 800 }}>
          Collab<span style={{ color: 'var(--fg-subtle)' }}>.AI</span>
        </div>
        <div>
          <h1 id="login-title" style={{ margin: 0, fontSize: 18 }}>
            사용자로 로그인
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--fg-muted)', lineHeight: 1.55 }}>
            팀 저장소에 등록된 사용자를 선택해 실제 프로젝트 설정과 워크스페이스 데이터를
            불러옵니다.
          </p>
        </div>
        <label style={{ display: 'grid', gap: 6, fontSize: 12, fontWeight: 700 }}>
          사용자
          <select
            value={selectedUserId}
            disabled={users.isLoading || login.isPending || availableUsers.length === 0}
            onChange={event => setSelectedUserId(event.target.value)}
            style={{
              height: 38,
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--surface-subtle)',
              color: 'var(--fg)',
              padding: '0 10px',
              fontFamily: 'inherit',
            }}
          >
            {availableUsers.map(user => (
              <option key={user.userId} value={user.userId}>
                {user.displayName} · {user.userId}
              </option>
            ))}
          </select>
        </label>
        {users.isError && (
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{users.error.message}</div>
        )}
        {availableUsers.length === 0 && !users.isLoading && !users.isError && (
          <div style={{ color: 'var(--fg-muted)', fontSize: 13 }}>
            로그인 가능한 사용자가 없습니다. 팀 저장소를 먼저 연결해 주세요.
          </div>
        )}
        <button
          type="button"
          style={gateButton}
          disabled={!selectedUserId || login.isPending}
          onClick={() => login.mutate(selectedUserId)}
        >
          {login.isPending ? '로그인 중...' : '워크스페이스 열기'}
        </button>
      </section>
    </div>
  );
}

function isNotFound(error: unknown): boolean {
  return error instanceof AppError && error.status === 404;
}

type ProjectContextState = 'loading' | 'retryable-error' | 'empty' | 'success';

function ProjectContextShell({
  state,
  title,
  description,
  error,
  status,
  children,
}: {
  state: ProjectContextState;
  title: string;
  description: string;
  error?: string;
  status?: string;
  children?: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
      return;
    }
    headingRef.current?.focus();
  }, [error, state]);

  return (
    <main
      className={projectContextStyles.canvas}
      data-component="project-context"
      data-state={state}
      aria-busy={state === 'loading'}
    >
      <section className={projectContextStyles.card} aria-labelledby="project-context-title">
        <header className={projectContextStyles.header}>
          <p className={projectContextStyles.eyebrow}>PROJECT CONTEXT</p>
          <h1 id="project-context-title" ref={headingRef} tabIndex={-1}>
            {title}
          </h1>
          <p className={projectContextStyles.description}>{description}</p>
        </header>
        {error && (
          <div
            ref={errorRef}
            className={projectContextStyles.error}
            role="alert"
            tabIndex={-1}
            data-slot="status"
          >
            {error}
          </div>
        )}
        {children}
        {status && (
          <p
            className={projectContextStyles.status}
            role="status"
            aria-live="polite"
            data-slot="status"
          >
            {status}
          </p>
        )}
      </section>
    </main>
  );
}

function ProjectSetupScreen({
  session,
}: {
  session: Extract<AuthSessionDto, { authenticated: true }>;
}) {
  const navigation = useNavigationQuery();
  const updateSettings = useUpdatePersonalSettings(session.user.userId);
  const logout = useLogoutMutation();

  const teams = useMemo(() => navigation.data?.teams ?? [], [navigation.data?.teams]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const dashboard = useTeamDashboardSummaryQuery(selectedTeamId || undefined);
  const projects = useMemo(
    () => (dashboard.data?.projects ?? []).filter(project => project.status === 'active'),
    [dashboard.data?.projects],
  );

  useEffect(() => {
    if (selectedTeamId) return;
    const preferredTeamId =
      navigation.data?.activeTeamId ?? session.user.activeTeamIds[0] ?? teams[0]?.id ?? '';
    if (preferredTeamId) setSelectedTeamId(preferredTeamId);
  }, [navigation.data?.activeTeamId, selectedTeamId, session.user.activeTeamIds, teams]);

  useEffect(() => {
    if (!selectedTeamId) return;
    const valid = projects.some(project => project.id === selectedProjectId);
    if (!valid) setSelectedProjectId(projects[0]?.id ?? '');
  }, [projects, selectedProjectId, selectedTeamId]);

  async function save() {
    if (!selectedTeamId || !selectedProjectId) return;
    try {
      await updateSettings.mutateAsync({
        userId: session.user.userId,
        activeTeamId: selectedTeamId,
        activeProjectId: selectedProjectId,
        assignedWorkAreaIds: [],
        role: '',
        slotPluginMap: {},
      });
    } catch {
      // The mutation state renders the bounded application error below.
    }
  }

  if (navigation.isLoading) {
    return (
      <ProjectContextShell
        state="loading"
        title="프로젝트 설정을 확인하는 중..."
        description="접근할 수 있는 팀과 프로젝트 범위를 안전하게 확인하고 있습니다."
        status="프로젝트 설정을 불러오고 있습니다."
      />
    );
  }

  if (navigation.isError) {
    return (
      <ProjectContextShell
        state="retryable-error"
        title="팀 정보를 불러오지 못했습니다"
        description="현재 계정에서 사용할 수 있는 팀 범위를 다시 확인해 주세요."
        error={navigation.error.message}
      >
        <button
          className={projectContextStyles.primaryButton}
          type="button"
          data-slot="primary-action"
          onClick={() => void navigation.refetch()}
        >
          다시 확인
        </button>
      </ProjectContextShell>
    );
  }

  if (teams.length === 0) {
    return (
      <ProjectContextShell
        state="empty"
        title="선택할 수 있는 팀이 없습니다"
        description="현재 계정에 허용된 팀이 없습니다. 팀 관리자에게 프로젝트 접근 권한을 요청해 주세요."
        status={logout.isPending ? '사용자를 전환하고 있습니다.' : undefined}
      >
        <div className={projectContextStyles.emptyState} data-slot="empty-state">
          접근 가능한 팀이 생기면 이 화면에서 프로젝트를 선택할 수 있습니다.
        </div>
        <button
          className={projectContextStyles.secondaryButton}
          type="button"
          data-slot="primary-action"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          {logout.isPending ? '전환 중...' : '다른 사용자'}
        </button>
      </ProjectContextShell>
    );
  }

  if (dashboard.isLoading) {
    return (
      <ProjectContextShell
        state="loading"
        title="프로젝트를 확인하는 중..."
        description="선택한 팀에서 접근할 수 있는 활성 프로젝트를 불러오고 있습니다."
        status="프로젝트 목록을 불러오고 있습니다."
      />
    );
  }

  if (dashboard.isError) {
    return (
      <ProjectContextShell
        state="retryable-error"
        title="프로젝트 정보를 불러오지 못했습니다"
        description="선택한 팀의 프로젝트 범위를 다시 확인해 주세요."
        error={dashboard.error.message}
      >
        <button
          className={projectContextStyles.primaryButton}
          type="button"
          data-slot="primary-action"
          onClick={() => void dashboard.refetch()}
        >
          다시 확인
        </button>
      </ProjectContextShell>
    );
  }

  if (projects.length === 0) {
    return (
      <ProjectContextShell
        state="empty"
        title="선택할 수 있는 프로젝트가 없습니다"
        description="현재 계정이 사용할 수 있는 활성 프로젝트가 없습니다. 다른 팀을 선택하거나 팀 관리자에게 문의해 주세요."
        status={logout.isPending ? '사용자를 전환하고 있습니다.' : undefined}
      >
        <div className={projectContextStyles.projectList} data-slot="project-list">
          <label className={projectContextStyles.field}>
            <span>팀</span>
            <select
              value={selectedTeamId}
              onChange={event => {
                setSelectedTeamId(event.target.value);
                updateSettings.reset();
              }}
            >
              {teams.map(team => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={projectContextStyles.emptyState} data-slot="empty-state">
          선택한 팀에는 접근 가능한 활성 프로젝트가 없습니다.
        </div>
        <button
          className={projectContextStyles.secondaryButton}
          type="button"
          data-slot="primary-action"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          {logout.isPending ? '전환 중...' : '다른 사용자'}
        </button>
      </ProjectContextShell>
    );
  }

  return (
    <ProjectContextShell
      state={updateSettings.isError ? 'retryable-error' : 'success'}
      title="첫 프로젝트 설정"
      description={`${session.user.displayName} 계정으로 사용할 팀과 프로젝트를 선택합니다. 이 설정은 이후 워크스페이스 로딩과 대시보드 범위를 결정합니다.`}
      error={updateSettings.isError ? updateSettings.error.message : undefined}
      status={
        updateSettings.isPending
          ? '프로젝트 설정을 저장하고 있습니다.'
          : logout.isPending
            ? '사용자를 전환하고 있습니다.'
            : undefined
      }
    >
      <div className={projectContextStyles.projectList} data-slot="project-list">
        <label className={projectContextStyles.field}>
          <span>팀</span>
          <select
            value={selectedTeamId}
            disabled={updateSettings.isPending}
            onChange={event => {
              setSelectedTeamId(event.target.value);
              updateSettings.reset();
            }}
          >
            {teams.map(team => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <label className={projectContextStyles.field}>
          <span>프로젝트</span>
          <select
            value={selectedProjectId}
            disabled={updateSettings.isPending}
            onChange={event => {
              setSelectedProjectId(event.target.value);
              updateSettings.reset();
            }}
          >
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={projectContextStyles.actions}>
        <button
          className={projectContextStyles.secondaryButton}
          type="button"
          disabled={logout.isPending || updateSettings.isPending}
          onClick={() => logout.mutate()}
        >
          {logout.isPending ? '전환 중...' : '다른 사용자'}
        </button>
        <button
          className={projectContextStyles.primaryButton}
          type="button"
          data-slot="primary-action"
          disabled={!selectedTeamId || !selectedProjectId || updateSettings.isPending}
          onClick={() => void save()}
        >
          {updateSettings.isPending ? '저장 중...' : '프로젝트 시작'}
        </button>
      </div>
    </ProjectContextShell>
  );
}

// ─── Workspace data loader — mounts at the app root ──────────────────────────

function WorkspaceLoader({ userId }: { userId: string }) {
  useWorkspaceLoader(userId);
  useRevisionPoller();
  return null;
}

// ─── AppBody — NavigatorProvider 내부 레이아웃 ───────────────────────────────

const AppBody = () => {
  const { view } = useNavigator();
  const { prefs, setPref } = useDisplayPrefs();
  const [designOpen, setDesignOpen] = useState(false);
  const requestedSettingsCategory = useMemo(settingsCategoryFromLocation, []);
  const [presetOpen, setPresetOpen] = useState(Boolean(requestedSettingsCategory));
  const setActiveCategory = usePresetStore(state => state.setActiveCategory);
  const storageStatus = useStorageStatusQuery(DIRECT_DASHBOARD_ENABLED);
  const storageSetupPrompted = useRef(false);

  useEffect(() => {
    if (!requestedSettingsCategory) return;
    setActiveCategory(requestedSettingsCategory);
    setPresetOpen(true);
  }, [requestedSettingsCategory, setActiveCategory]);

  useEffect(() => {
    if (
      !DIRECT_DASHBOARD_ENABLED ||
      requestedSettingsCategory ||
      storageSetupPrompted.current ||
      storageStatus.isLoading
    ) {
      return;
    }

    if (!shouldPromptForDirectStorageSetup(storageStatus.data, storageStatus.isError)) return;

    storageSetupPrompted.current = true;
    setActiveCategory('storage');
    setPresetOpen(true);
  }, [
    requestedSettingsCategory,
    setActiveCategory,
    storageStatus.data,
    storageStatus.isError,
    storageStatus.isLoading,
  ]);

  const isFullBleed = ROUTES[view]?.isFullBleed ?? false;

  return (
    <>
      <AppFrame
        isFullBleed={isFullBleed}
        sidebarCollapsed={prefs.sidebarCollapsed}
        sidebar={
          <Sidebar
            collapsed={prefs.sidebarCollapsed}
            onToggleCollapse={() => setPref('sidebarCollapsed', !prefs.sidebarCollapsed)}
            onOpenSettings={() => setPresetOpen(true)}
          />
        }
        topbar={<Topbar onOpenSettings={() => setDesignOpen(true)} />}
        panel={
          <DesignSystemPanel
            open={designOpen}
            onClose={() => setDesignOpen(false)}
            prefs={prefs}
            onPrefChange={setPref}
          />
        }
      >
        <CurrentRoute prefs={prefs} setPref={setPref} />
      </AppFrame>

      <PresetSettingsModal
        open={presetOpen}
        onClose={() => setPresetOpen(false)}
        prefs={prefs}
        onPrefChange={setPref}
      />
      <MutationErrorToast />
    </>
  );
};

function AuthenticatedApp({
  session,
}: {
  session: Extract<AuthSessionDto, { authenticated: true }>;
}) {
  const settings = usePersonalSettingsQuery(session.user.userId);

  if (settings.isLoading) {
    return <GateMessage title="개인 설정을 불러오는 중..." />;
  }

  if (settings.isError && isNotFound(settings.error)) {
    return <ProjectSetupScreen session={session} />;
  }

  if (settings.isError) {
    return (
      <GateMessage
        title="개인 설정을 불러오지 못했습니다"
        description={settings.error.message}
        state="retryable-error"
      />
    );
  }

  return (
    <NavigatorProvider>
      <TeamSelectionProvider>
        <WorkspaceLoader userId={session.user.userId} />
        <AppBody />
      </TeamSelectionProvider>
    </NavigatorProvider>
  );
}

function DirectDashboardApp() {
  const session = useDirectDashboardSession();

  return (
    <NavigatorProvider>
      <TeamSelectionProvider>
        {session.data?.authenticated && <DirectWorkspaceRuntime session={session.data} />}
        <AppBody />
      </TeamSelectionProvider>
    </NavigatorProvider>
  );
}

function DirectWorkspaceRuntime({
  session,
}: {
  session: Extract<AuthSessionDto, { authenticated: true }>;
}) {
  useDirectWorkspaceLoader(session);
  useRevisionPoller();
  return null;
}

export const App = () => {
  if (DIRECT_DASHBOARD_ENABLED) {
    return <DirectDashboardApp />;
  }

  return (
    <StartupGate
      renderAuthenticated={session => <AuthenticatedApp session={session} />}
      renderDevelopmentLogin={() => <LoginScreen />}
    />
  );
};

function settingsCategoryFromLocation(): CategoryId | undefined {
  if (typeof window === 'undefined') return undefined;
  const requested = new URLSearchParams(window.location.search).get('settings');
  if (
    requested === 'team' ||
    requested === 'storage' ||
    requested === 'plugins' ||
    requested === 'tools'
  ) {
    return requested;
  }
  return undefined;
}
