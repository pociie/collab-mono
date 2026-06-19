/* global React, ReactDOM, Sidebar, Topbar, Dashboard, Workspace, Monitor, SubagentMonitor,
          Share, Preset, Collaborate, CollabSetup, Output, PlansTab, AuthFlow, WorkHistory,
          useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakSelect, TweakColor, TweakToggle */
const { useState: useStateApp, useEffect: useEffectApp } = React;

const TWEAKS_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dashboardLayout": "notion",
  "workspaceLayout": "default",
  "accent": "#8E97E8",
  "density": "regular"
}/*EDITMODE-END*/;

// Keyed by primary hex
const ACCENT_OPTIONS = {
  '#8E97E8': { hover: '#A1A9EE', press: '#7A83D8', soft: 'rgba(142,151,232,0.14)', softFg: '#B6BCEF' },
  '#A78CD6': { hover: '#B89FE0', press: '#9779C6', soft: 'rgba(167,140,214,0.14)', softFg: '#CFB8EE' },
  '#8E9BB3': { hover: '#A0ACC2', press: '#7B89A2', soft: 'rgba(142,155,179,0.16)', softFg: '#B5C0D2' },
  '#6FB5B2': { hover: '#83C1BE', press: '#5DA29F', soft: 'rgba(111,181,178,0.14)', softFg: '#9CCFCD' },
};

const App = () => {
  const [view, setView] = useStateApp('dashboard');
  const [collabPhase, setCollabPhase] = useStateApp('setup'); // 'setup' | 'room'
  const [collabDoc, setCollabDoc] = useStateApp(null);
  const [theme, setTheme] = useStateApp('dark');
  const [tweaks, setTweak] = useTweaks(TWEAKS_DEFAULTS);

  useEffectApp(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Apply accent
  useEffectApp(() => {
    const primary = tweaks.accent;
    const a = ACCENT_OPTIONS[primary] || ACCENT_OPTIONS['#8E97E8'];
    const root = document.documentElement;
    root.style.setProperty('--primary', primary);
    root.style.setProperty('--primary-hover', a.hover);
    root.style.setProperty('--primary-press', a.press);
    root.style.setProperty('--primary-soft', a.soft);
    root.style.setProperty('--primary-soft-fg', a.softFg);
    root.style.setProperty('--gradient-orchestrator', `linear-gradient(90deg, ${primary} 0%, ${a.hover} 100%)`);
  }, [tweaks.accent]);

  // Apply density
  useEffectApp(() => {
    const map = { compact: '20px 24px', regular: '28px 32px', comfy: '36px 40px' };
    document.documentElement.style.setProperty('--workspace-pad', map[tweaks.density] || map.regular);
    const styleEl = document.getElementById('density-style') || (() => {
      const el = document.createElement('style'); el.id = 'density-style'; document.head.appendChild(el); return el;
    })();
    styleEl.textContent = `.workspace-body { padding: ${map[tweaks.density] || map.regular}; }`;
  }, [tweaks.density]);

  // View renderers
  const renderView = () => {
    switch (view) {
      case 'dashboard': return <Dashboard variant={tweaks.dashboardLayout} onNewMission={() => setView('workspace')} onCollaborate={(docId) => { setCollabDoc(docId || null); setCollabPhase('setup'); setView('collaborate'); }}/>;
      case 'workspace': return <Workspace variant={tweaks.workspaceLayout} onShare={() => setView('share')} onOutput={() => setView('output')}/>;
      case 'plans':     return <PlansTab/>;
      case 'subagent':  return <Monitor/>;
      case 'history':   return <WorkHistory/>;
      case 'output':    return <Output/>;
      case 'share':     return <Share/>;
      case 'preset':       return <Preset/>;
      case 'collaborate':  return collabPhase === 'room'
        ? <Collaborate onOpenWorkspace={() => setView('workspace')}/>
        : <CollabSetup launchDocId={collabDoc} onCancel={() => setView('dashboard')} onStart={() => setCollabPhase('room')}/>;
      default:          return <Dashboard variant={tweaks.dashboardLayout}/>;
    }
  };

  // Workspace-style production surfaces use the full canvas (no compact agent rail)
  const isFullBleed = view === 'workspace' || view === 'subagent' || view === 'output';

  return (
    <div className="app" data-screen-label={`Collab · ${view}`}
         style={{ gridTemplateColumns: 'var(--sidebar-w) 1fr' }}>
      <Sidebar view={view} onView={(v) => { if (v === 'collaborate') setCollabPhase('setup'); setView(v); }}/>

      <main className="workspace">
        <Topbar
          view={view}
          theme={theme}
          onTheme={setTheme}
          missionContext={view === 'workspace' || view === 'subagent' ? 'M-1042 · 결제 모듈 PRD' : null}
          preset={null}
        />
        {isFullBleed
          ? <div style={{flex: 1, minHeight: 0, overflow: 'hidden'}}>{renderView()}</div>
          : <div className="workspace-body" style={{minHeight: 0}}>{renderView()}</div>}
      </main>

      <TweaksPanel title="Tweaks">
        <TweakSection label="Dashboard"/>
        <TweakSelect label="Layout" value={tweaks.dashboardLayout}
          options={[
            { value: 'notion',   label: 'Notion 문서형 (Mission 추출)' },
            { value: 'summary',  label: 'Summary · 요약 통계' },
            { value: 'timeline', label: 'Timeline · 스프린트 진행' },
            { value: 'kanban',   label: 'Kanban · 상태별 보드' },
          ]}
          onChange={v => setTweak('dashboardLayout', v)}/>

        <TweakSection label="Workspace"/>
        <TweakRadio label="Layout" value={tweaks.workspaceLayout}
          options={[
            { value: 'default',  label: '60/40' },
            { value: 'focus',    label: 'Focus' },
            { value: 'three-up', label: '3-up' },
          ]}
          onChange={v => setTweak('workspaceLayout', v)}/>

        <TweakSection label="Theme"/>
        <TweakColor label="Accent" value={tweaks.accent}
          options={['#8E97E8', '#A78CD6', '#8E9BB3', '#6FB5B2']}
          onChange={v => setTweak('accent', v)}/>
        <TweakRadio label="Density" value={tweaks.density}
          options={['compact', 'regular', 'comfy']}
          onChange={v => setTweak('density', v)}/>
      </TweaksPanel>
    </div>
  );
};

// Color tweak fallback — TweakColor only accepts hex / hex-array values; we pass
// string ids. Fall back to TweakRadio if TweakColor refuses.
// Actually for safety let me inline a small custom color-key picker.

const Root = () => {
  const [authed, setAuthed] = useStateApp(false);
  if (!authed) return <AuthFlow onEnter={() => setAuthed(true)} />;
  return <App />;
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Root/>);
