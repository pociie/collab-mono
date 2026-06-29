import { useState } from 'react';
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

// ─── Workspace data loader — mounts at the app root ──────────────────────────
// Runs the two-step initialization: personal settings → workspace snapshot.
// Populates useProjectWorkspaceStore so selectors can derive UI data.
function WorkspaceLoader() {
  useWorkspaceLoader();
  useRevisionPoller();
  return null;
}

// ─── 인증 화면 ────────────────────────────────────────────────────────────────

const AuthScreen = ({ onEnter }: { onEnter: () => void }) => (
  <div style={{
    height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg)',
  }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>
        Collab<span style={{ color: 'var(--fg-subtle)' }}>.AI</span>
      </div>
      <button
        onClick={onEnter}
        style={{
          height: 36, padding: '0 20px', borderRadius: 8,
          background: 'var(--primary)', color: '#fff', border: 'none',
          fontFamily: 'inherit', fontSize: 13, fontWeight: 500, cursor: 'pointer',
        }}
      >
        시작하기
      </button>
    </div>
  </div>
);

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

// ─── App ─────────────────────────────────────────────────────────────────────

export const App = () => {
  const [authed, setAuthed] = useState(false);

  if (!authed) return <AuthScreen onEnter={() => setAuthed(true)} />;

  return (
    <NavigatorProvider>
      <TeamSelectionProvider>
        <WorkspaceLoader />
        <AppBody />
      </TeamSelectionProvider>
    </NavigatorProvider>
  );
};
