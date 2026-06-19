// ============================================================
// Collab.AI → Figma Export Plugin
// Run via: Figma > Plugins > Development > New Plugin (Console)
// Paste this entire file into the console and run:  run()
// ============================================================

// ─── Helpers ────────────────────────────────────────────────
function hex(h, a = 1) {
  const r = parseInt(h.slice(1, 3), 16) / 255;
  const g = parseInt(h.slice(3, 5), 16) / 255;
  const b = parseInt(h.slice(5, 7), 16) / 255;
  return { r, g, b, a };
}
function solid(h, a = 1) { return [{ type: 'SOLID', color: hex(h), opacity: a }]; }
function rgba(r, g, b, a) { return [{ type: 'SOLID', color: { r: r/255, g: g/255, b: b/255 }, opacity: a }]; }
async function loadFont(f = 'Inter', s = 'Regular') {
  await figma.loadFontAsync({ family: f, style: s });
}

// ─── Design tokens (dark theme — app default) ───────────────
const T = {
  bg:          '#1A1D24',
  bgElev1:     '#22262F',
  bgElev2:     '#2B303A',
  bgSubtle:    '#1F232B',
  bgInset:     '#181B22',
  fg:          '#E2E5EA',
  fgStrong:    '#F5F6F8',
  fgMuted:     '#A6ADBA',
  fgSubtle:    '#7A8090',
  border:      '#FFFFFF1A',   // rgba white 10%
  borderStrong:'#FFFFFF2E',
  primary:     '#8B8BFF',
  primaryHover:'#9D9DFF',
  primaryPress:'#7878F0',
  primarySoft: '#2A2D45',
  primarySoftFg:'#B6B6FF',
  success:     '#3BB371',
  successSoft: '#133024',
  warn:        '#E3A53A',
  warnSoft:    '#322516',
  danger:      '#E26666',
  dangerSoft:  '#341E1E',
  info:        '#4D9BE6',
  infoSoft:    '#122533',
  agentSpec:   '#7B7BFF',
  agentCode:   '#4D9BE6',
  agentDesign: '#D070BC',
  agentQA:     '#3BB371',
  agentDoc:    '#9AA3B2',
  agentReport: '#E3A53A',
};

// ─── Page setup ─────────────────────────────────────────────
function getOrCreatePage(name) {
  let p = figma.root.children.find(c => c.name === name);
  if (!p) { p = figma.createPage(); p.name = name; }
  return p;
}

// ─── Frame builder ──────────────────────────────────────────
function frame(name, w, h, bg = null) {
  const f = figma.createFrame();
  f.name = name;
  f.resize(w, h);
  if (bg && bg !== 'transparent' && bg !== 'none') f.fills = solid(bg);
  else f.fills = [];
  f.clipsContent = true;
  return f;
}

// ─── Auto-layout helper ─────────────────────────────────────
function autoLayout(f, dir = 'HORIZONTAL', gap = 8, padH = 0, padV = 0) {
  f.layoutMode = dir;
  f.itemSpacing = gap;
  f.paddingLeft = padH; f.paddingRight = padH;
  f.paddingTop = padV;  f.paddingBottom = padV;
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'AUTO';
}

// ─── Text helper ────────────────────────────────────────────
async function text(content, size = 13, weight = 400, color = T.fg, opts = {}) {
  const style = weight >= 700 ? 'Bold' : weight >= 600 ? 'SemiBold' : weight >= 500 ? 'Medium' : 'Regular';
  await loadFont('Inter', style);
  const t = figma.createText();
  t.fontName = { family: 'Inter', style };
  t.fontSize = size;
  t.characters = content;
  t.fills = solid(color);
  if (opts.opacity !== undefined) t.opacity = opts.opacity;
  if (opts.name) t.name = opts.name;
  return t;
}

// ─── Rectangle helper ───────────────────────────────────────
function rect(w, h, bg, radius = 0, name = 'Rect') {
  const r = figma.createRectangle();
  r.name = name; r.resize(w, h);
  r.fills = solid(bg);
  if (radius) r.cornerRadius = radius;
  return r;
}

// ─── Circle helper ──────────────────────────────────────────
function circle(d, bg) {
  const e = figma.createEllipse();
  e.resize(d, d); e.fills = solid(bg); return e;
}

// ─── Divider ────────────────────────────────────────────────
function divider(w) {
  const r = figma.createRectangle();
  r.name = 'Divider'; r.resize(w, 1);
  r.fills = [{ type: 'SOLID', color: hex('#FFFFFF'), opacity: 0.10 }];
  return r;
}

// ═══════════════════════════════════════════════════════════════
// COMPONENT BUILDERS
// ═══════════════════════════════════════════════════════════════

// ── Button Component ────────────────────────────────────────
async function buildButton(variant, size, x, y) {
  const cfg = {
    sm: { h: 26, padH: 8,  fs: 12, gap: 5, r: 6 },
    md: { h: 32, padH: 12, fs: 13, gap: 6, r: 6 },
    lg: { h: 40, padH: 16, fs: 14, gap: 8, r: 8 },
  }[size];

  const colors = {
    primary:   { bg: T.primary,   fg: T.bg,      border: T.primary  },
    secondary: { bg: T.bgElev1,   fg: T.fg,      border: T.border   },
    ghost:     { bg: 'none',      fg: T.fg,      border: 'none'     },
    danger:    { bg: T.danger,    fg: '#FFFFFF',  border: T.danger   },
  }[variant];

  const label = { primary:'Primary', secondary:'Secondary', ghost:'Ghost', danger:'Danger' }[variant];
  const sizeLabel = { sm:'SM', md:'MD', lg:'LG' }[size];

  const comp = figma.createComponent();
  comp.name = `Button/${variant}/${size}`;
  comp.resize(1, 1);
  autoLayout(comp, 'HORIZONTAL', cfg.gap, cfg.padH, 0);
  comp.primaryAxisAlignItems = 'CENTER';
  comp.counterAxisAlignItems = 'CENTER';
  comp.minHeight = cfg.h;
  comp.primaryAxisSizingMode = 'AUTO';
  comp.counterAxisSizingMode = 'FIXED';
  comp.resize(1, cfg.h);

  if (colors.bg !== 'none') comp.fills = solid(colors.bg);
  else comp.fills = [];

  if (colors.border !== 'none') {
    comp.strokes = [{ type: 'SOLID', color: hex(colors.border), opacity: colors.border === T.border ? 0.1 : 1 }];
    comp.strokeWeight = 1;
    comp.strokeAlign = 'INSIDE';
  }
  comp.cornerRadius = cfg.r;

  const lbl = await text(`${label} ${sizeLabel}`, cfg.fs, 500, colors.fg);
  comp.appendChild(lbl);

  comp.x = x; comp.y = y;
  return comp;
}

// ── Badge Component ─────────────────────────────────────────
async function buildBadge(tone, x, y) {
  const colors = {
    neutral: { bg: T.bgSubtle,   fg: T.fgMuted   },
    success: { bg: T.successSoft, fg: T.success   },
    warn:    { bg: T.warnSoft,   fg: T.warn       },
    danger:  { bg: T.dangerSoft, fg: T.danger     },
    info:    { bg: T.infoSoft,   fg: T.info       },
    primary: { bg: T.primarySoft, fg: T.primarySoftFg },
  }[tone];

  const label = tone.charAt(0).toUpperCase() + tone.slice(1);
  const comp = figma.createComponent();
  comp.name = `Badge/${tone}`;
  autoLayout(comp, 'HORIZONTAL', 5, 8, 0);
  comp.primaryAxisAlignItems = 'CENTER';
  comp.counterAxisAlignItems = 'CENTER';
  comp.minHeight = 22;
  comp.counterAxisSizingMode = 'FIXED';
  comp.primaryAxisSizingMode = 'AUTO';
  comp.resize(1, 22);
  comp.fills = solid(colors.bg);
  comp.cornerRadius = 999;

  // Dot
  const dot = figma.createEllipse();
  dot.name = 'dot'; dot.resize(6, 6);
  dot.fills = solid(colors.fg);
  comp.appendChild(dot);

  const lbl = await text(label, 11, 500, colors.fg);
  comp.appendChild(lbl);

  comp.x = x; comp.y = y;
  return comp;
}

// ── Avatar Component ────────────────────────────────────────
async function buildAvatar(x, y) {
  const comp = figma.createComponent();
  comp.name = 'Avatar/Default';
  comp.resize(32, 32);
  comp.fills = solid(T.primary);
  comp.cornerRadius = 999;

  await loadFont('Inter', 'SemiBold');
  const initials = figma.createText();
  initials.fontName = { family: 'Inter', style: 'SemiBold' };
  initials.fontSize = 12;
  initials.characters = 'JL';
  initials.fills = solid('#FFFFFF');
  initials.textAlignHorizontal = 'CENTER';
  initials.textAlignVertical = 'CENTER';
  comp.appendChild(initials);
  initials.x = (32 - initials.width) / 2;
  initials.y = (32 - initials.height) / 2;

  comp.x = x; comp.y = y;
  return comp;
}

// ── AgentAvatar Component ───────────────────────────────────
async function buildAgentAvatar(kind, x, y) {
  const agentColors = {
    orchestrator: T.primary,
    spec:   '#7B7BFF',
    code:   T.agentCode,
    design: T.agentDesign,
    qa:     T.agentQA,
    doc:    T.agentDoc,
    report: T.agentReport,
  };

  const color = agentColors[kind] || T.primary;
  const comp = figma.createComponent();
  comp.name = `AgentAvatar/${kind}`;
  comp.resize(32, 32);
  comp.fills = solid(color);
  comp.cornerRadius = 999;

  await loadFont('Inter', 'Bold');
  const lbl = figma.createText();
  lbl.fontName = { family: 'Inter', style: 'Bold' };
  lbl.fontSize = 9;
  lbl.characters = kind.slice(0, 2).toUpperCase();
  lbl.fills = solid('#FFFFFF');
  comp.appendChild(lbl);
  lbl.x = (32 - lbl.width) / 2;
  lbl.y = (32 - lbl.height) / 2;

  comp.x = x; comp.y = y;
  return comp;
}

// ── NavItem Component ────────────────────────────────────────
async function buildNavItem(label, badge, active, x, y) {
  const comp = figma.createComponent();
  comp.name = `NavItem/${active ? 'Active' : 'Default'}`;
  autoLayout(comp, 'HORIZONTAL', 10, 12, 7);
  comp.primaryAxisAlignItems = 'CENTER';
  comp.counterAxisAlignItems = 'CENTER';
  comp.fills = active ? solid(T.primarySoft) : [];
  comp.cornerRadius = 6;

  // Icon placeholder
  const iconBg = rect(16, 16, active ? T.primarySoftFg : T.fgMuted, 3, 'Icon');
  iconBg.fills = []; // stroke only
  iconBg.strokes = solid(active ? T.primarySoftFg : T.fgMuted);
  iconBg.strokeWeight = 1.5;
  comp.appendChild(iconBg);

  const lbl = await text(label, 13, 500, active ? T.primarySoftFg : T.fgMuted);
  comp.appendChild(lbl);

  if (badge) {
    // grow spacer
    const spacer = figma.createFrame();
    spacer.name = 'Spacer'; spacer.resize(1, 1); spacer.fills = [];
    spacer.layoutGrow = 1;
    comp.appendChild(spacer);

    const bdg = await text(badge, 11, 400, active ? T.primarySoftFg : T.fgSubtle);
    comp.appendChild(bdg);
  }

  comp.counterAxisSizingMode = 'FIXED';
  comp.resize(220, comp.height);
  comp.x = x; comp.y = y;
  return comp;
}

// ── ChatMessage Component ────────────────────────────────────
async function buildChatMsg(role, content, x, y) {
  const comp = figma.createComponent();
  comp.name = `ChatMessage/${role}`;
  autoLayout(comp, 'HORIZONTAL', 10, 0, 0);
  comp.counterAxisAlignItems = 'MIN';
  if (role === 'user') comp.primaryAxisAlignItems = 'MAX';

  // Avatar circle
  const av = figma.createEllipse();
  av.name = 'Avatar'; av.resize(26, 26);
  av.fills = solid(role === 'user' ? T.primary : T.bgSubtle);
  comp.appendChild(av);

  // Bubble
  const bubble = figma.createFrame();
  bubble.name = 'Bubble';
  autoLayout(bubble, 'VERTICAL', 0, 12, 9);
  bubble.fills = solid(role === 'user' ? T.primarySoft : T.bgSubtle);
  bubble.cornerRadius = role === 'user' ? 10 : 10;
  if (role === 'user') {
    bubble.topRightRadius = 2;
  } else {
    bubble.bottomLeftRadius = 2;
  }

  const msg = await text(content, 13, 400, role === 'user' ? T.primarySoftFg : T.fg);
  msg.textAutoResize = 'WIDTH_AND_HEIGHT';
  bubble.appendChild(msg);
  comp.appendChild(bubble);

  comp.x = x; comp.y = y;
  return comp;
}

// ── BrandMark ────────────────────────────────────────────────
function buildBrandMark(x, y) {
  const comp = figma.createComponent();
  comp.name = 'BrandMark';
  comp.resize(32, 32);
  comp.fills = [];

  const r1 = rect(18, 18, '#6671C7', 5, 'Square 1');
  comp.appendChild(r1);

  const r2 = rect(18, 18, '#8E72C7', 5, 'Square 2');
  r2.x = 8; r2.y = 8;
  comp.appendChild(r2);

  const r3 = rect(18, 18, '#4751A0', 5, 'Square 3');
  r3.x = 8; r3.y = 8;
  r3.opacity = 0.8;
  comp.appendChild(r3);

  comp.x = x; comp.y = y;
  return comp;
}

// ─── TaskRow Component ───────────────────────────────────────
async function buildTaskRow(status, label, agent, x, y) {
  const statusColors = {
    done:    T.success,
    active:  T.primary,
    pending: T.fgSubtle,
  };

  const comp = figma.createComponent();
  comp.name = `TaskRow/${status}`;
  autoLayout(comp, 'HORIZONTAL', 10, 0, 8);
  comp.counterAxisAlignItems = 'CENTER';
  comp.fills = [];

  // Status dot
  const dot = figma.createEllipse();
  dot.name = 'StatusDot'; dot.resize(8, 8);
  dot.fills = solid(statusColors[status] || T.fgSubtle);
  comp.appendChild(dot);

  // Label
  const lbl = await text(label, 13, 400, status === 'active' ? T.fg : status === 'done' ? T.fgMuted : T.fgSubtle);
  comp.appendChild(lbl);

  // Agent badge
  const agentColors = { spec: '#7B7BFF', design: T.agentDesign, code: T.agentCode, qa: T.agentQA };
  const agentBadge = figma.createFrame();
  agentBadge.name = 'AgentBadge';
  autoLayout(agentBadge, 'HORIZONTAL', 4, 6, 3);
  agentBadge.fills = solid(agentColors[agent] || T.bgSubtle);
  agentBadge.cornerRadius = 999;
  agentBadge.opacity = 0.18;
  const agentLbl = await text(agent, 11, 500, agentColors[agent] || T.fgMuted);
  agentBadge.fills = solid(T.bgSubtle);
  agentBadge.appendChild(agentLbl);
  comp.appendChild(agentBadge);

  comp.x = x; comp.y = y;
  return comp;
}

// ═══════════════════════════════════════════════════════════════
// SCREEN BUILDERS
// ═══════════════════════════════════════════════════════════════

async function buildSidebar(parent) {
  const sidebar = frame('Sidebar', 240, 900, T.bg);
  parent.appendChild(sidebar);

  let sy = 0; // tracked y position

  // ── Brand row ────────────────────────────────────────────────
  const brand = frame('Brand', 240, 60, T.bg);
  brand.x = 0; brand.y = sy; sy += 60;
  sidebar.appendChild(brand);

  const mark = buildBrandMark(16, 14);
  brand.appendChild(mark);

  await loadFont('Inter', 'Bold');
  const brandName = figma.createText();
  brandName.fontName = { family: 'Inter', style: 'Bold' };
  brandName.fontSize = 16;
  brandName.characters = 'Collab.AI';
  brandName.fills = solid(T.fg);
  brandName.x = 56; brandName.y = 20;
  brand.appendChild(brandName);

  // ── Divider ──────────────────────────────────────────────────
  const div1 = divider(240);
  div1.x = 0; div1.y = sy; sy += 1;
  sidebar.appendChild(div1);
  sy += 4;

  // ── Team section label ───────────────────────────────────────
  const secHeader = await text('CURRENT TEAM', 10, 500, T.fgSubtle);
  secHeader.x = 14; secHeader.y = sy; sy += secHeader.height + 6;
  sidebar.appendChild(secHeader);

  // ── Team card ────────────────────────────────────────────────
  const teamCard = frame('TeamCard', 216, 68, T.bgElev1);
  teamCard.cornerRadius = 10;
  teamCard.x = 12; teamCard.y = sy; sy += 68 + 12;
  sidebar.appendChild(teamCard);

  const teamName2 = await text('Product Team', 13, 700, T.fg);
  teamName2.x = 10; teamName2.y = 12;
  teamCard.appendChild(teamName2);

  const teamSub = await text('한국어 · Product Designer', 11, 400, T.fgSubtle);
  teamSub.x = 10; teamSub.y = 34;
  teamCard.appendChild(teamSub);

  // ── Section label: WORKSPACE ─────────────────────────────────
  const wsLabel = await text('WORKSPACE', 10, 500, T.fgSubtle);
  wsLabel.x = 14; wsLabel.y = sy; sy += wsLabel.height + 6;
  sidebar.appendChild(wsLabel);

  // ── Nav items ────────────────────────────────────────────────
  const navItemDefs = [
    { label: '대시 보드',       badge: null,  active: true  },
    { label: '내 작업',         badge: '2',   active: false },
    { label: '에이전트 모니터', badge: null,  active: false },
    { label: '작업 이력',       badge: null,  active: false },
    { label: '작업 공유',       badge: '3',   active: false },
    { label: '보고서',          badge: '12',  active: false },
  ];

  for (const item of navItemDefs) {
    const ni = frame(`NavItem/${item.active ? 'Active' : 'Default'}`, 216, 36);
    if (item.active) ni.fills = solid(T.primarySoft);
    ni.cornerRadius = 6;
    ni.x = 12; ni.y = sy; sy += 38;
    sidebar.appendChild(ni);

    const dot = figma.createEllipse();
    dot.resize(7, 7);
    dot.fills = solid(item.active ? T.primarySoftFg : T.fgMuted);
    dot.x = 12; dot.y = 14;
    ni.appendChild(dot);

    const lbl = await text(item.label, 13, 500, item.active ? T.primarySoftFg : T.fgMuted);
    lbl.x = 29; lbl.y = (36 - lbl.height) / 2;
    ni.appendChild(lbl);

    if (item.badge) {
      const bdg = await text(item.badge, 11, 400, item.active ? T.primarySoftFg : T.fgSubtle);
      bdg.x = 216 - 24 - bdg.width; bdg.y = (36 - bdg.height) / 2;
      ni.appendChild(bdg);
    }
  }

  // ── Bottom divider + footer ───────────────────────────────────
  const div2 = divider(240);
  div2.x = 0; div2.y = 900 - 56 - 1;
  sidebar.appendChild(div2);

  const footer = frame('Footer', 240, 56, T.bg);
  footer.x = 0; footer.y = 900 - 56;
  sidebar.appendChild(footer);

  const av = figma.createEllipse();
  av.resize(28, 28); av.fills = solid(T.primary);
  av.x = 12; av.y = 14;
  footer.appendChild(av);

  const footerName = await text('이지수', 13, 500, T.fg);
  footerName.x = 48; footerName.y = (56 - footerName.height) / 2;
  footer.appendChild(footerName);

  return sidebar;
}

async function buildTopbar(parent, title) {
  const topbar = frame('Topbar', 1200, 56, T.bg);
  topbar.strokes = [{ type: 'SOLID', color: hex('#FFFFFF'), opacity: 0.06 }];
  topbar.strokeWeight = 1;
  topbar.strokeAlign = 'OUTSIDE';
  parent.appendChild(topbar);

  // Breadcrumb at x=24
  const crumbText = await text('Collab.AI  /  ', 13, 400, T.fgMuted);
  crumbText.x = 24; crumbText.y = (56 - crumbText.height) / 2;
  topbar.appendChild(crumbText);

  const crumbHere = await text(title, 13, 500, T.fg);
  crumbHere.x = 24 + crumbText.width; crumbHere.y = (56 - crumbHere.height) / 2;
  topbar.appendChild(crumbHere);

  // Search bar at right: x = 1200 - 280 - 12 - 32 - 8
  const search = frame('Search', 280, 32, T.bgSubtle);
  search.cornerRadius = 8;
  search.x = 1200 - 280 - 56; search.y = (56 - 32) / 2;
  topbar.appendChild(search);

  const searchText = await text('검색...', 13, 400, T.fgSubtle);
  searchText.x = 12; searchText.y = (32 - searchText.height) / 2;
  search.appendChild(searchText);

  // Theme toggle
  const toggle = frame('ThemeToggle', 32, 32, T.bgSubtle);
  toggle.cornerRadius = 6;
  toggle.x = 1200 - 44; toggle.y = (56 - 32) / 2;
  topbar.appendChild(toggle);

  return topbar;
}

async function buildDashboardScreen(page) {
  const screen = frame('Dashboard', 1440, 900, T.bg);
  page.appendChild(screen);

  // Sidebar
  const sidebar = await buildSidebar(screen);

  // Main content area
  const main = frame('Main', 1200, 900, T.bg);
  main.x = 240;
  screen.appendChild(main);

  // Topbar
  await buildTopbar(main, '대시 보드');

  // Body
  const body = frame('Body', 1200, 844, T.bg);
  body.y = 56;
  autoLayout(body, 'VERTICAL', 24, 28, 24);
  main.appendChild(body);

  // Page title row
  const titleRow = figma.createFrame();
  titleRow.name = 'TitleRow';
  autoLayout(titleRow, 'HORIZONTAL', 12, 0, 0);
  titleRow.counterAxisAlignItems = 'CENTER';
  titleRow.fills = [];

  const pageTitle = await text('대시 보드', 22, 600, T.fgStrong);
  titleRow.appendChild(pageTitle);

  const todayBadge = frame('TodayBadge', 80, 24, T.bgSubtle);
  todayBadge.cornerRadius = 6;
  const todayText = await text('5월 27일 월', 11, 400, T.fgMuted);
  todayText.x = 8; todayText.y = 4;
  todayBadge.appendChild(todayText);
  titleRow.appendChild(todayBadge);

  body.appendChild(titleRow);

  // Stats row
  const statsRow = figma.createFrame();
  statsRow.name = 'StatsRow';
  autoLayout(statsRow, 'HORIZONTAL', 16, 0, 0);
  statsRow.fills = [];
  statsRow.primaryAxisSizingMode = 'FIXED';
  statsRow.resize(1144, statsRow.height || 1);

  const statItems = [
    { label: '진행 중 미션', value: '3', tone: 'primary' },
    { label: '완료된 미션',  value: '4', tone: 'success' },
    { label: '대기 중',      value: '2', tone: 'warn'    },
    { label: '활성 에이전트', value: '6', tone: 'info'   },
  ];

  for (const stat of statItems) {
    const card = frame(`Stat/${stat.label}`, 270, 80, T.bgElev1);
    card.cornerRadius = 10;
    card.strokes = [{ type:'SOLID', color: hex('#FFFFFF'), opacity: 0.1 }];
    card.strokeWeight = 1;
    card.strokeAlign = 'INSIDE';
    autoLayout(card, 'VERTICAL', 4, 16, 14);

    const statVal = await text(stat.value, 28, 700, T.fgStrong);
    card.appendChild(statVal);

    const statLbl = await text(stat.label, 12, 400, T.fgMuted);
    card.appendChild(statLbl);

    statsRow.appendChild(card);
  }
  body.appendChild(statsRow);

  // Missions section
  const missionsLabel = await text('미션 목록', 11, 500, T.fgSubtle);
  body.appendChild(missionsLabel);

  const missions = [
    { id:'M-1042', title:'결제 모듈 PRD 작성',     status:'progress', due:'5월 28일' },
    { id:'M-1041', title:'로그인 화면 디자인 3안',  status:'done',     due:'5월 26일' },
    { id:'M-1040', title:'결제 검증 QA 시나리오',   status:'progress', due:'5월 30일' },
    { id:'M-1039', title:'API 스펙 문서화 (v2.1)',  status:'wait',     due:'6월 03일' },
  ];

  for (const m of missions) {
    const missionRow = frame(`Mission/${m.id}`, 1144, 60, T.bgElev1);
    missionRow.cornerRadius = 8;
    missionRow.strokes = [{ type:'SOLID', color: hex('#FFFFFF'), opacity: 0.08 }];
    missionRow.strokeWeight = 1;
    missionRow.strokeAlign = 'INSIDE';
    autoLayout(missionRow, 'HORIZONTAL', 12, 16, 0);
    missionRow.counterAxisAlignItems = 'CENTER';
    missionRow.primaryAxisSizingMode = 'FIXED';
    missionRow.counterAxisSizingMode = 'FIXED';

    // Status dot
    const statusColor = m.status === 'progress' ? T.primary : m.status === 'done' ? T.success : T.fgSubtle;
    const dot = figma.createEllipse();
    dot.resize(8, 8); dot.fills = solid(statusColor);
    missionRow.appendChild(dot);

    const mTitle = await text(m.title, 13, 500, T.fg);
    missionRow.appendChild(mTitle);

    const mId = await text(m.id, 12, 400, T.fgSubtle);
    missionRow.appendChild(mId);

    const spacer = figma.createFrame();
    spacer.name = 'Spacer'; spacer.resize(1, 1); spacer.fills = [];
    spacer.layoutGrow = 1;
    missionRow.appendChild(spacer);

    const dueText = await text(m.due, 12, 400, T.fgMuted);
    missionRow.appendChild(dueText);

    body.appendChild(missionRow);
  }

  return screen;
}

async function buildWorkspaceScreen(page) {
  const screen = frame('Workspace (내 작업)', 1440, 900, T.bg);
  screen.x = 1480;
  page.appendChild(screen);

  // Sidebar (reused)
  const sidebar = await buildSidebar(screen);
  // Mark workspace as active
  // (simplified: just draw it)

  // Main
  const main = frame('Main', 1200, 900, T.bg);
  main.x = 240;
  screen.appendChild(main);

  await buildTopbar(main, '결제 모듈 PRD 작성 · M-1042');

  const body = frame('Body', 1200, 844, T.bg);
  body.y = 56;
  main.appendChild(body);

  // Left: Orchestrator chat (720px)
  const chatPane = frame('OrchestratorChat', 720, 844, T.bgElev1);
  chatPane.x = 0;
  body.appendChild(chatPane);

  // Chat header
  const chatHeader = frame('ChatHeader', 720, 56, T.bgElev1);
  chatHeader.y = 0;
  autoLayout(chatHeader, 'HORIZONTAL', 10, 16, 0);
  chatHeader.counterAxisAlignItems = 'CENTER';
  chatHeader.primaryAxisSizingMode = 'FIXED';
  chatHeader.counterAxisSizingMode = 'FIXED';

  const orchDot = figma.createEllipse();
  orchDot.resize(8, 8); orchDot.fills = solid(T.primary);
  chatHeader.appendChild(orchDot);

  const orchTitle = await text('Orchestrator', 14, 600, T.fg);
  chatHeader.appendChild(orchTitle);
  chatPane.appendChild(chatHeader);
  chatPane.appendChild(divider(720));

  // Chat messages
  const chatBody = frame('ChatBody', 720, 710, T.bgElev1);
  chatBody.y = 57;
  autoLayout(chatBody, 'VERTICAL', 14, 16, 16);
  chatBody.clipsContent = true;

  // User message
  const userMsg = frame('UserMsg', 688, 56, T.primarySoft);
  userMsg.cornerRadius = 10;
  userMsg.topRightRadius = 2;
  autoLayout(userMsg, 'VERTICAL', 0, 12, 9);
  const userText = await text('결제 모듈 PRD를 작성해줘. Stripe와 토스페이먼츠 둘 다 고려해야 해. 국내 사용자 비중이 높으니 토스 메인으로 가는 게 맞을 것 같아.', 13, 400, T.primarySoftFg);
  userText.textAutoResize = 'HEIGHT';
  userText.resize(664, userText.height);
  userMsg.appendChild(userText);
  chatBody.appendChild(userMsg);

  // Assistant plan card
  const planCard = frame('PlanCard', 688, 180, T.bgSubtle);
  planCard.cornerRadius = 10;
  autoLayout(planCard, 'VERTICAL', 8, 12, 12);

  const planTitle = await text('결제 모듈 PRD 작성', 13, 600, T.fg);
  planCard.appendChild(planTitle);

  const planDesc = await text('토스페이먼츠 메인 / Stripe fallback 구조로 결제 모듈 전체 PRD를 작성합니다.', 12, 400, T.fgMuted);
  planDesc.textAutoResize = 'HEIGHT';
  planDesc.resize(664, planDesc.height);
  planCard.appendChild(planDesc);

  // Task list in plan
  const tasks = [
    { label:'컨텍스트 수집 · Stripe + 토스 SDK 분석', status:'done'    },
    { label:'PRD 섹션 1–2 · 개요 · 결제 흐름 정의',   status:'done'    },
    { label:'PRD 섹션 3 · 에러 케이스',                status:'active'  },
    { label:'결제 화면 와이어프레임 · 3안',            status:'done'    },
    { label:'최종 검토 · 일관성 점검',                 status:'pending' },
  ];

  for (const t of tasks) {
    const taskRow = figma.createFrame();
    taskRow.name = `Task/${t.label}`;
    autoLayout(taskRow, 'HORIZONTAL', 8, 0, 2);
    taskRow.counterAxisAlignItems = 'CENTER';
    taskRow.fills = [];

    const statusColor = t.status === 'done' ? T.success : t.status === 'active' ? T.primary : T.fgSubtle;
    const sdot = figma.createEllipse();
    sdot.resize(6, 6); sdot.fills = solid(statusColor);
    taskRow.appendChild(sdot);

    const tlbl = await text(t.label, 12, 400, t.status === 'active' ? T.fg : T.fgMuted);
    taskRow.appendChild(tlbl);
    planCard.appendChild(taskRow);
  }
  chatBody.appendChild(planCard);
  chatPane.appendChild(chatBody);

  // Composer
  const composer = frame('Composer', 720, 76, T.bgElev1);
  composer.y = 768;
  autoLayout(composer, 'VERTICAL', 0, 12, 12);
  const composerBox = frame('ComposerBox', 696, 52, T.bgElev2);
  composerBox.cornerRadius = 10;
  composerBox.strokes = [{ type:'SOLID', color: hex('#FFFFFF'), opacity: 0.1 }];
  composerBox.strokeWeight = 1;
  composerBox.strokeAlign = 'INSIDE';
  const composerText = await text('메시지 입력...', 13, 400, T.fgSubtle);
  composerText.x = 12; composerText.y = 14;
  composerBox.appendChild(composerText);
  composer.appendChild(composerBox);
  chatPane.appendChild(composer);

  // Right: Task detail (480px)
  const detailPane = frame('TaskDetail', 480, 844, T.bg);
  detailPane.x = 720;
  body.appendChild(detailPane);

  const detailHeader = frame('DetailHeader', 480, 56, T.bg);
  autoLayout(detailHeader, 'HORIZONTAL', 12, 24, 0);
  detailHeader.counterAxisAlignItems = 'CENTER';
  detailHeader.primaryAxisSizingMode = 'FIXED';
  detailHeader.counterAxisSizingMode = 'FIXED';

  const detailTitle = await text('PRD 섹션 3 · 에러 케이스', 14, 600, T.fg);
  detailPane.appendChild(detailHeader);
  detailHeader.appendChild(detailTitle);

  detailPane.appendChild(divider(480));

  // Detail content
  const detailBody = frame('DetailBody', 480, 788, T.bg);
  detailBody.y = 57;
  autoLayout(detailBody, 'VERTICAL', 16, 24, 20);

  const agentRow = figma.createFrame();
  agentRow.name = 'AgentRow';
  autoLayout(agentRow, 'HORIZONTAL', 8, 0, 0);
  agentRow.counterAxisAlignItems = 'CENTER';
  agentRow.fills = [];

  const agentAv = await buildAgentAvatar('spec', 0, 0);
  agentRow.appendChild(agentAv);
  const agentLabel = await text('Spec Agent', 12, 500, T.fgMuted);
  agentRow.appendChild(agentLabel);
  const agentStatus = await text('작성 중...', 12, 400, T.primary);
  agentRow.appendChild(agentStatus);
  detailBody.appendChild(agentRow);

  const sectionTitle = await text('에러 케이스 · 예외 처리 정의', 13, 600, T.fg);
  detailBody.appendChild(sectionTitle);

  const sectionContent = await text('네트워크 타임아웃, 잔액 부족, 중복 결제, 취소/환불 기준에 대한 에러 케이스를 정의합니다. 각 케이스에 대해 사용자 메시지와 시스템 처리 방식을 명시합니다.', 13, 400, T.fgMuted);
  sectionContent.textAutoResize = 'HEIGHT';
  sectionContent.resize(432, sectionContent.height);
  detailBody.appendChild(sectionContent);

  detailPane.appendChild(detailBody);

  return screen;
}

// ═══════════════════════════════════════════════════════════════
// MAIN ENTRY
// ═══════════════════════════════════════════════════════════════

async function run() {
  // ── Components page ─────────────────────────────────────────
  const compPage = getOrCreatePage('Components');
  await figma.setCurrentPageAsync(compPage);

  let cx = 0, cy = 0;
  const GAP_X = 48, GAP_Y = 80;

  // Section: BrandMark
  const bm = buildBrandMark(cx, cy);
  compPage.appendChild(bm);
  cx += 80;

  // Section: Buttons
  cx = 0; cy = 100;
  const btnVariants = ['primary', 'secondary', 'ghost', 'danger'];
  const btnSizes = ['sm', 'md', 'lg'];
  for (const size of btnSizes) {
    cx = 0;
    for (const variant of btnVariants) {
      const btn = await buildButton(variant, size, cx, cy);
      compPage.appendChild(btn);
      cx += 200;
    }
    cy += 60;
  }

  // Section: Badges
  cx = 0; cy += GAP_Y;
  const badgeTones = ['neutral', 'success', 'warn', 'danger', 'info', 'primary'];
  for (const tone of badgeTones) {
    const badge = await buildBadge(tone, cx, cy);
    compPage.appendChild(badge);
    cx += 140;
  }

  // Section: Avatars
  cx = 0; cy += GAP_Y;
  const av = await buildAvatar(cx, cy);
  compPage.appendChild(av);
  cx += 80;

  // Section: AgentAvatars
  const agentKinds = ['orchestrator', 'spec', 'code', 'design', 'qa', 'doc', 'report'];
  for (const kind of agentKinds) {
    const aa = await buildAgentAvatar(kind, cx, cy);
    compPage.appendChild(aa);
    cx += 56;
  }

  // Section: NavItems
  cx = 0; cy += GAP_Y;
  const ni1 = await buildNavItem('대시 보드', null, true, cx, cy);
  compPage.appendChild(ni1);
  cy += 50;
  const ni2 = await buildNavItem('내 작업', '2', false, cx, cy);
  compPage.appendChild(ni2);
  cy += 50;

  // Section: ChatMessages
  cx = 0; cy += 30;
  const userMsgComp = await buildChatMsg('user', '결제 모듈 PRD를 작성해줘.', cx, cy);
  compPage.appendChild(userMsgComp);
  cy += 80;
  const assistantMsgComp = await buildChatMsg('assistant', '계획을 수립하겠습니다.', cx, cy);
  compPage.appendChild(assistantMsgComp);

  // Section: TaskRow
  cy += 80;
  cx = 0;
  const taskStatuses = [
    { status: 'done',    label: '컨텍스트 수집 완료',   agent: 'spec'   },
    { status: 'active',  label: 'PRD 섹션 3 작성 중',   agent: 'spec'   },
    { status: 'pending', label: 'QA 시나리오 대기 중',  agent: 'qa'     },
  ];
  for (const ts of taskStatuses) {
    const tr = await buildTaskRow(ts.status, ts.label, ts.agent, cx, cy);
    compPage.appendChild(tr);
    cy += 44;
  }

  // ── Screens page ─────────────────────────────────────────────
  const screenPage = getOrCreatePage('Screens');
  await figma.setCurrentPageAsync(screenPage);

  await buildDashboardScreen(screenPage);
  await buildWorkspaceScreen(screenPage);

  // Scroll to fit
  if (figma.viewport && screenPage.children.length > 0) {
    figma.viewport.scrollAndZoomIntoView(screenPage.children);
  }

  figma.notify('✅ Collab.AI 디자인 생성 완료! Components + Screens 페이지를 확인하세요.');
}

return run();
