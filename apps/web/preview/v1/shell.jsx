/* global React, Icon, Button, Badge, Avatar, AgentAvatar, BrandMark, AGENTS */
const { useState: useStateShell } = React;

// =============== Brand mark for our app ===============
const CollabMark = ({ size = 22 }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} fill="none">
    {/* Orchestrator glyph: root + 3 children */}
    <circle cx="16" cy="7"  r="3"   fill="var(--primary)"/>
    <circle cx="7"  cy="24" r="2.5" fill="var(--primary)" opacity="0.7"/>
    <circle cx="16" cy="24" r="2.5" fill="var(--primary)" opacity="0.55"/>
    <circle cx="25" cy="24" r="2.5" fill="var(--primary)" opacity="0.4"/>
    <path d="M16 10 L7 21.5"  stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
    <path d="M16 10 L16 21.5" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
    <path d="M16 10 L25 21.5" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
  </svg>
);

// =============== Sidebar ===============
const TEAM_ACCOUNTS = [
  {
    id: 'product',
    name: 'Product Team',
    short: 'PT',
    lang: '한국어',
    accent: '#8E97E8',
    role: 'Product Designer',
    members: [
      { initials: 'JL', name: '이지수', color: '#8E97E8', status: 'active' },
      { initials: 'MK', name: '김민지', color: '#D070BC', status: 'busy' },
      { initials: 'YC', name: '최윤재', color: '#E3A53A' },
    ],
  },
  {
    id: 'platform',
    name: 'Platform API',
    short: 'PA',
    lang: 'English',
    accent: '#2C7CD1',
    role: 'API Reviewer',
    members: [
      { initials: 'PS', name: '박성호', color: '#3BB371', status: 'active' },
      { initials: 'KD', name: '김도현', color: '#2C7CD1', status: 'active' },
      { initials: 'AM', name: 'Alex M.', color: '#6FB5B2' },
    ],
  },
  {
    id: 'global',
    name: 'Global Launch',
    short: 'GL',
    lang: '日本語',
    accent: '#B5489E',
    role: 'Launch Liaison',
    members: [
      { initials: 'HY', name: '한유리', color: '#A78CD6', status: 'active' },
      { initials: 'RS', name: 'Rina S.', color: '#B5489E' },
      { initials: 'TK', name: 'Takumi', color: '#C77700', status: 'busy' },
    ],
  },
];

const NAV = [
  { group: 'TEAM', items: [
    { id: 'collaborate', label: 'Collaborate',    icon: 'users',  badge: '3' },
  ]},
  { group: 'WORKSPACE', items: [
    { id: 'dashboard',  label: '대시 보드',        icon: 'home',     badge: null },
    { id: 'workspace',  label: '내 작업',       icon: 'sparkles', badge: '2' },
    { id: 'subagent',   label: '에이전트 모니터', icon: 'activity', badge: null },
    { id: 'history',    label: '작업 이력',     icon: 'clock',    badge: null },
    { id: 'share',      label: '작업 공유 & 피드백',      icon: 'users',    badge: '3' },
    { id: 'output',     label: '보고서',       icon: 'folder',   badge: '12' },
  ]},
  {
    group: 'SETTING', items: [
      { id: 'preset',     label: '엔지니어링 설정',      icon: 'settings', badge: null },
    ]
  }
];

const PROJECTS = [
  { id: 'p1', name: 'Pebble v2', accent: '#8E97E8', current: true },
  { id: 'p2', name: 'Internal Tools', accent: '#6E7682' },
  { id: 'p3', name: 'Mobile App', accent: '#D070BC' },
];

const TeamSwitcher = ({ activeTeam, onTeam }) => (
  <div style={{margin: '4px 12px 8px'}}>
    <div className="section-title" style={{fontSize: 10, margin: '0 0 7px 2px'}}>Current team</div>
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 10,
      background: 'var(--bg-elev-1)',
      overflow: 'hidden',
    }}>
      <div style={{padding: 10, borderBottom: '1px solid var(--border)'}}>
        <div className="h-stack gap-2" style={{marginBottom: 8}}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: `${activeTeam.accent}22`,
            color: activeTeam.accent,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 800,
          }}>{activeTeam.short}</div>
          <div style={{minWidth: 0, flex: 1}}>
            <div className="u-truncate" style={{fontSize: 13, fontWeight: 700}}>{activeTeam.name}</div>
            <div style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{activeTeam.lang} · {activeTeam.role}</div>
          </div>
          <Icon name="chevronDown" size={13} color="var(--fg-subtle)"/>
        </div>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6}}>
          {['공유 3', '언어 조정'].map(label => (
            <div key={label} style={{
              border: '1px solid var(--border)',
              borderRadius: 7,
              background: 'var(--bg-inset)',
              padding: '6px 7px',
              fontSize: 10.5,
              color: 'var(--fg-muted)',
              textAlign: 'center',
            }}>{label}</div>
          ))}
        </div>
      </div>
      <div style={{padding: 6}}>
        {TEAM_ACCOUNTS.map(team => {
          const active = activeTeam.id === team.id;
          return (
            <button key={team.id} onClick={() => onTeam(team.id)} style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              height: 32,
              border: 'none',
              borderRadius: 7,
              background: active ? 'var(--primary-soft)' : 'transparent',
              color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
              cursor: 'pointer',
              fontFamily: 'inherit',
              padding: '0 7px',
              textAlign: 'left',
            }}>
              <span style={{width: 7, height: 7, borderRadius: 999, background: team.accent, flexShrink: 0}}/>
              <span className="u-truncate" style={{fontSize: 12.5, fontWeight: active ? 700 : 500, flex: 1}}>{team.name}</span>
              <span style={{fontSize: 10.5, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)'}}>{team.lang}</span>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

const Sidebar = ({ view, onView }) => {
  const [activeTeamId, setActiveTeamId] = useStateShell('product');
  const activeTeam = TEAM_ACCOUNTS.find(team => team.id === activeTeamId) || TEAM_ACCOUNTS[0];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <CollabMark size={22}/>
        <div className="word"><b>Collab</b>.AI</div>
      </div>

      <TeamSwitcher activeTeam={activeTeam} onTeam={setActiveTeamId}/>

      {NAV.map(g => (
        <div key={g.group}>
          <div className="sidebar-section">{g.group}</div>
          {g.items.map(item => (
            <div key={item.id}
                 className={`nav-item${view === item.id ? ' is-active' : ''}`}
                 onClick={() => onView(item.id)}>
              <Icon name={item.icon} size={15}/>
              <span>{item.label}</span>
              {item.badge && <span className="count">{item.badge}</span>}
            </div>
          ))}
        </div>
      ))}

      <div style={{marginTop: 12}}>
        <div className="sidebar-section">현재 팀 멤버</div>
        {activeTeam.members.map((p, i) => (
          <div key={i} className="nav-item" style={{cursor: 'default'}}>
            <Avatar initials={p.initials} color={p.color} size={20} status={p.status}/>
            <span style={{fontSize: 12.5}}>{p.name}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <Avatar initials="YS" color="var(--primary)" size={28}/>
        <div style={{flex: 1, minWidth: 0}}>
          <div style={{fontSize: 13, fontWeight: 500}}>유승현</div>
          <div style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{activeTeam.name}</div>
        </div>
        <Icon name="settings" size={15} color="var(--fg-muted)"/>
      </div>
    </aside>
  );
};

// =============== Topbar ===============
const Topbar = ({ view, missionName, preset, onTheme, theme, missionContext }) => {
  const titles = {
    dashboard: ['팀 홈', '팀 프로젝트 현황'],
    workspace: ['내 작업', missionName || '미션 진행 중'],
    subagent:  ['에이전트 모니터', 'Sub-agent 작업 조정'],
    history:   ['작업 이력', 'DOCS inline trace'],
    share:     ['팀 공유', '팀 간 산출물 검토'],
    output:    ['Outputs', '산출물 갤러리'],
    preset:    ['팀 규칙', '언어 · 공유 · AI 협업 규칙 설정'],
    collaborate: ['Collaborate', '팀 간 번역 · 결정 · 공동 작업'],
  };
  const [crumb, sub] = titles[view] || ['', ''];

  return (
    <header className="topbar">
      <div className="crumb">
        Pebble v2
        <span className="sep">/</span>
        <span className="here">{crumb}</span>
      </div>

      {missionContext && (
        <div className="mission-chip" title="현재 미션">
          <span className="glyph"><Icon name="sparkles" size={11}/></span>
          {missionContext}
        </div>
      )}
      {preset && (
        <div className="chip solid" title="적용된 프리셋">
          <Icon name="settings" size={11}/>
          {preset}
        </div>
      )}

      <div className="search">
        <Icon name="search" size={14}/>
        <span>검색 · Team / Workspace / Output…</span>
        <kbd>⌘ K</kbd>
      </div>

      <button className="icon-btn" onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')} title="테마 전환">
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16}/>
      </button>
    </header>
  );
};

Object.assign(window, { Sidebar, Topbar, CollabMark, PROJECTS, NAV, TEAM_ACCOUNTS });
