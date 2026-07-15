import { useEffect, useMemo, useState, type CSSProperties } from 'react';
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
import { useWorkspaceLoader } from '@/application/queries/use-project-workspace-query';
import { useRevisionPoller } from '@/application/queries/use-revision-poller';
import { useNavigationQuery } from '@/application/queries/use-navigation-query';
import {
  usePersonalSettingsQuery,
  useUpdatePersonalSettings,
} from '@/application/queries/use-personal-settings-query';
import { useTeamDashboardSummaryQuery } from '@/application/queries/use-team-dashboard-summary-query';
import {
  useAuthUsersQuery,
  useLoginMutation,
  useLogoutMutation,
  useSessionQuery,
  type AuthSessionDto,
} from '@/application/queries/use-session-query';
import { AppError } from '@/application/errors/app-error';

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

function GateMessage({ title, description }: { title: string; description?: string }) {
  return (
    <div style={gateShell}>
      <section style={gateCard}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>
          Collab<span style={{ color: 'var(--fg-subtle)' }}>.AI</span>
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 18 }}>{title}</h1>
          {description && (
            <p style={{ margin: '8px 0 0', color: 'var(--fg-muted)', lineHeight: 1.55 }}>
              {description}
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

function ProjectSetupScreen({
  session,
}: {
  session: Extract<AuthSessionDto, { authenticated: true }>;
}) {
  const navigation = useNavigationQuery();
  const settings = usePersonalSettingsQuery(session.user.userId);
  const updateSettings = useUpdatePersonalSettings(session.user.userId);
  const logout = useLogoutMutation();

  const teams = navigation.data?.teams ?? [];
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
    await updateSettings.mutateAsync({
      userId: session.user.userId,
      activeTeamId: selectedTeamId,
      activeProjectId: selectedProjectId,
      assignedWorkAreaIds: [],
      role: '',
      slotPluginMap: {},
    });
  }

  if (navigation.isLoading || settings.isLoading) {
    return <GateMessage title="프로젝트 설정을 확인하는 중..." />;
  }

  if (navigation.isError) {
    return (
      <GateMessage title="팀 정보를 불러오지 못했습니다" description={navigation.error.message} />
    );
  }

  if (dashboard.isError) {
    return (
      <GateMessage
        title="프로젝트 정보를 불러오지 못했습니다"
        description={dashboard.error.message}
      />
    );
  }

  return (
    <div style={gateShell}>
      <section style={gateCard} aria-labelledby="setup-title">
        <div>
          <h1 id="setup-title" style={{ margin: 0, fontSize: 18 }}>
            첫 프로젝트 설정
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--fg-muted)', lineHeight: 1.55 }}>
            {session.user.displayName} 계정으로 사용할 팀과 프로젝트를 선택합니다. 이 설정은 이후
            워크스페이스 로딩과 대시보드 범위를 결정합니다.
          </p>
        </div>
        <label style={{ display: 'grid', gap: 6, fontSize: 12, fontWeight: 700 }}>
          팀
          <select
            value={selectedTeamId}
            onChange={event => setSelectedTeamId(event.target.value)}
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
            {teams.map(team => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 6, fontSize: 12, fontWeight: 700 }}>
          프로젝트
          <select
            value={selectedProjectId}
            disabled={dashboard.isLoading || projects.length === 0}
            onChange={event => setSelectedProjectId(event.target.value)}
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
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
        {settings.isError && !isNotFound(settings.error) && (
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{settings.error.message}</div>
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
          <button
            type="button"
            style={{
              ...gateButton,
              background: 'transparent',
              color: 'var(--fg)',
              borderColor: 'var(--border)',
            }}
            onClick={() => logout.mutate()}
          >
            다른 사용자
          </button>
          <button
            type="button"
            style={gateButton}
            disabled={!selectedTeamId || !selectedProjectId || updateSettings.isPending}
            onClick={() => void save()}
          >
            {updateSettings.isPending ? '저장 중...' : '프로젝트 시작'}
          </button>
        </div>
      </section>
    </div>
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
  const [presetOpen, setPresetOpen] = useState(false);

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
      <GateMessage title="개인 설정을 불러오지 못했습니다" description={settings.error.message} />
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

export const App = () => {
  const session = useSessionQuery();

  if (session.isLoading) {
    return <GateMessage title="세션을 확인하는 중..." />;
  }

  if (session.isError) {
    return <GateMessage title="세션을 확인하지 못했습니다" description={session.error.message} />;
  }

  if (!session.data?.authenticated) {
    return <LoginScreen />;
  }

  return <AuthenticatedApp session={session.data} />;
};
