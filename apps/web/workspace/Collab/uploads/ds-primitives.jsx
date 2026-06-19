/* global React */
const { useState } = React;

// ---------- Icon (Lucide stroke style, inline) ----------
const Icon = ({ name, size = 16, color = 'currentColor', strokeWidth = 1.5 }) => {
  const paths = {
    home:      <><path d="M3 10l9-7 9 7"/><path d="M5 9v11h14V9"/></>,
    folder:    <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></>,
    grid:      <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    activity:  <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    file:      <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></>,
    code:      <><path d="M8 6L2 12l6 6"/><path d="M16 6l6 6-6 6"/><path d="M14 4l-4 16"/></>,
    settings:  <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
    search:    <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></>,
    sun:       <><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.93 19.07l1.41-1.41"/><path d="M17.66 6.34l1.41-1.41"/></>,
    moon:      <><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></>,
    plus:      <><path d="M12 5v14"/><path d="M5 12h14"/></>,
    more:      <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    chevron:   <><path d="M9 18l6-6-6-6"/></>,
    chevronDown: <><path d="M6 9l6 6 6-6"/></>,
    send:      <><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></>,
    sparkles:  <><path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="M5.5 5.5l2.5 2.5"/><path d="M16 16l2.5 2.5"/><path d="M5.5 18.5L8 16"/><path d="M16 8l2.5-2.5"/></>,
    attach:    <><path d="M21.4 11l-9.2 9.2a5 5 0 0 1-7.1-7.1l9.2-9.2a3.5 3.5 0 1 1 5 5l-9.2 9.2a2 2 0 1 1-2.8-2.8L15.4 7"/></>,
    check:     <><path d="M5 12l5 5L20 7"/></>,
    x:         <><path d="M6 6l12 12"/><path d="M6 18L18 6"/></>,
    play:      <><path d="M5 3l14 9-14 9z"/></>,
    pause:     <><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></>,
    clock:     <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    users:     <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    image:     <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></>,
    branch:         <><path d="M6 3v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></>,
    list:           <><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></>,
    circle:         <><circle cx="12" cy="12" r="9"/></>,
    'alert-triangle': <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></>,
    link:           <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></>,
    lock:           <><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
    minus:          <><path d="M5 12h14"/></>,
    'chevron-down': <><path d="M6 9l6 6 6-6"/></>,
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none"
         stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
         style={{flexShrink: 0}}>
      {paths[name]}
    </svg>
  );
};

// ---------- Buttons ----------
const Button = ({ children, variant = 'primary', size = 'md', icon, onClick, disabled, style }) => {
  const sizes = {
    sm: { height: 26, padding: '0 8px', fontSize: 12, gap: 5, radius: 6 },
    md: { height: 32, padding: '0 12px', fontSize: 13, gap: 6, radius: 6 },
    lg: { height: 40, padding: '0 16px', fontSize: 14, gap: 8, radius: 8 },
  };
  const variants = {
    primary:   { background: 'var(--primary)', color: 'var(--fg-on-primary)', border: '1px solid var(--primary)' },
    secondary: { background: 'var(--bg-elev-1)', color: 'var(--fg)', border: '1px solid var(--border)' },
    ghost:     { background: 'transparent', color: 'var(--fg)', border: '1px solid transparent' },
    danger:    { background: 'var(--danger)', color: '#fff', border: '1px solid var(--danger)' },
  };
  const s = sizes[size];
  const v = variants[variant];
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        ...v,
        height: s.height, padding: s.padding, fontSize: s.fontSize, gap: s.gap,
        borderRadius: s.radius, fontWeight: 500, fontFamily: 'inherit',
        display: 'inline-flex', alignItems: 'center', cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1, transition: 'all 120ms var(--ease)',
        ...style,
      }}
      onMouseEnter={e => {
        if (disabled) return;
        if (variant === 'primary') e.currentTarget.style.background = 'var(--primary-hover)';
        if (variant === 'secondary') { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }
        if (variant === 'ghost') e.currentTarget.style.background = 'var(--bg-subtle)';
      }}
      onMouseLeave={e => {
        Object.assign(e.currentTarget.style, v);
        e.currentTarget.style.boxShadow = '';
      }}>
      {icon && <Icon name={icon} size={s.fontSize + 1}/>}
      {children}
    </button>
  );
};

// ---------- Tone color map (for inline dot replacements) ----------
const TONE_COL = {
  neutral: 'var(--fg-subtle)',
  success: 'var(--success)',
  warn:    'var(--warn)',
  danger:  'var(--danger)',
  info:    'var(--info)',
  primary: 'var(--primary)',
};

// ---------- Badge ----------
const Badge = ({ children, tone = 'neutral', dot }) => {
  const tones = {
    neutral: { background: 'var(--bg-subtle)', color: 'var(--fg-muted)', dot: 'var(--fg-subtle)' },
    success: { background: 'var(--success-soft)', color: 'var(--success)', dot: 'var(--success)' },
    warn:    { background: 'var(--warn-soft)', color: 'var(--warn)', dot: 'var(--warn)' },
    danger:  { background: 'var(--danger-soft)', color: 'var(--danger)', dot: 'var(--danger)' },
    info:    { background: 'var(--info-soft)', color: 'var(--info)', dot: 'var(--info)' },
    primary: { background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', dot: 'var(--primary)' },
  };
  const t = tones[tone];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      height: 22, padding: '0 8px',
      fontSize: 11, fontWeight: 500, borderRadius: 999,
      background: t.background, color: t.color, fontVariantNumeric: 'tabular-nums',
    }}>
      {dot && <span style={{width: 6, height: 6, borderRadius: '50%', background: t.dot}}/>}
      {children}
    </span>
  );
};

// ---------- Avatar ----------
const Avatar = ({ initials, color = '#6671C7', size = 28, status }) => (
  <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 600, fontSize: size * 0.4,
    }}>{initials}</div>
    {status && (
      <div style={{
        position: 'absolute', bottom: -1, right: -1,
        width: size * 0.35, height: size * 0.35, borderRadius: '50%',
        background: status === 'active' ? 'var(--success)' : status === 'busy' ? 'var(--warn)' : 'var(--fg-subtle)',
        border: '2px solid var(--bg-elev-1)',
      }}/>
    )}
  </div>
);

// ---------- AgentAvatar ----------
const AGENTS = {
  orchestrator: { name: 'Orchestrator', color: '#6671C7', glyph: 'orchestrator' },
  spec:   { name: 'Spec',   color: '#6671C7', glyph: 'spec' },
  code:   { name: 'Code',   color: '#2C7CD1', glyph: 'code' },
  design: { name: 'Design', color: '#B5489E', glyph: 'design' },
  qa:     { name: 'QA',     color: '#1F9D55', glyph: 'qa' },
  doc:    { name: 'Doc',    color: '#6E7682', glyph: 'doc' },
  report: { name: 'Report', color: '#C77700', glyph: 'report' },
};
const AgentGlyph = ({ kind, size = 14 }) => {
  const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const glyphs = {
    orchestrator: <g {...stroke}><circle cx="16" cy="7" r="3"/><circle cx="7" cy="24" r="2.5"/><circle cx="16" cy="24" r="2.5"/><circle cx="25" cy="24" r="2.5"/><path d="M16 10L7 21.5"/><path d="M16 10L16 21.5"/><path d="M16 10L25 21.5"/></g>,
    spec:   <g {...stroke} transform="scale(2)"><rect x="3" y="2.5" width="10" height="11" rx="1.5"/><path d="M6 2v1.5h4V2"/><path d="M5.5 7h5"/><path d="M5.5 9.5h5"/><path d="M5.5 12h3"/></g>,
    code:   <g {...stroke} transform="scale(2)"><path d="M5.5 4.5L2.5 8l3 3.5"/><path d="M10.5 4.5L13.5 8l-3 3.5"/><path d="M9.5 3.5L6.5 12.5"/></g>,
    design: <g {...stroke} transform="scale(2)"><path d="M8 2L13 12.5L8 10.5L3 12.5Z"/><path d="M8 2v8.5"/></g>,
    qa:     <g {...stroke} transform="scale(2)"><circle cx="8" cy="8" r="5.5"/><path d="M5.5 8.3L7.2 10l3.3-3.7"/></g>,
    doc:    <g {...stroke} transform="scale(2)"><path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3"/><path d="M6 8.5h5"/><path d="M6 11h3"/></g>,
    report: <g {...stroke} transform="scale(2)"><path d="M2.5 13.5h11"/><rect x="3.5" y="8.5" width="2.2" height="5"/><rect x="6.9" y="5.5" width="2.2" height="8"/><rect x="10.3" y="9.5" width="2.2" height="4"/></g>,
  };
  return <svg viewBox="0 0 32 32" width={size * 32/16} height={size * 32/16}>{glyphs[kind]}</svg>;
};

const AgentAvatar = ({ kind, size = 28, pulse }) => {
  const a = AGENTS[kind];
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: a.color, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0, position: 'relative',
    }}>
      <div style={{transform: `scale(${size / 32})`, display: 'flex'}}>
        <AgentGlyph kind={a.glyph} size={16}/>
      </div>
      {pulse && (
        <div style={{
          position: 'absolute', inset: -3, borderRadius: '50%',
          border: `2px solid ${a.color}`, opacity: 0.35,
          animation: 'pulse-ring 1.6s ease-out infinite',
        }}/>
      )}
    </div>
  );
};

// ---------- Brand mark ----------
const BrandMark = ({ size = 22 }) => (
  <svg viewBox="0 0 32 32" width={size} height={size}>
    <defs>
      <clipPath id={`bm-a-${size}`}><rect x="3" y="3" width="18" height="18" rx="5"/></clipPath>
    </defs>
    <rect x="3" y="3" width="18" height="18" rx="5" fill="#6671C7"/>
    <rect x="11" y="11" width="18" height="18" rx="5" fill="#8E72C7"/>
    <g clipPath={`url(#bm-a-${size})`}>
      <rect x="11" y="11" width="18" height="18" rx="5" fill="#4751A0"/>
    </g>
  </svg>
);

Object.assign(window, { Icon, Button, Badge, Avatar, AgentAvatar, AgentGlyph, BrandMark, AGENTS, TONE_COL });
