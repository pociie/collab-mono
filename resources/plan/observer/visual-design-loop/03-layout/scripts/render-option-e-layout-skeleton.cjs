const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");

const modules = [
  ["1", "vite:proxy /socket", "Critical", "45%", "0%", "2", "12", "34", "1", "8", "12%", "High", "Refactor now", "critical"],
  ["2", "vite:proxy /rewrite", "High", "68%", "0%", "1", "9", "21", "0", "5", "24%", "High", "Refactor", ""],
  ["3", "vite:proxy /middleware", "High", "72%", "25%", "1", "15", "27", "2", "7", "18%", "High", "Split boundary", ""],
  ["4", "vite:server /plugin", "High", "55%", "0%", "0", "8", "16", "1", "4", "31%", "Medium", "Refactor", ""],
  ["5", "vite:dev /hmr", "Medium", "80%", "50%", "0", "6", "14", "0", "3", "45%", "Medium", "Improve", ""],
  ["6", "vite:config /resolve", "Medium", "88%", "60%", "0", "10", "18", "0", "2", "62%", "Medium", "Modularize", ""],
  ["7", "vite:build /manifest", "Low", "95%", "80%", "0", "4", "7", "0", "1", "78%", "Low", "Keep", ""],
  ["8", "vite:deps /optimizer", "Low", "96%", "85%", "0", "3", "6", "0", "1", "81%", "Low", "Keep", ""],
];

const timeline = [
  ["Runtime Risk", "09:41", "Confidence below threshold", "Execution confidence 0% (threshold 75% below)", "danger"],
  ["Coordination", "09:37", "Open coordination request", "Question open and waiting (1 item)", "warning"],
  ["Static Analysis", "09:35", "Cycle detected", "vite:proxy/socket -> vite:proxy/middleware -> vite:proxy/socket", "danger"],
  ["Test Coverage", "09:30", "Low test ratio", "Test ratio 12% (recommended 70%+)", "danger"],
  ["Code Metrics", "09:28", "High complexity", "Cyclomatic score 18.7", "info"],
];

function css() {
  return `
    :root {
      color-scheme: light;
      --page: #eef3f8;
      --surface: #ffffff;
      --surface-muted: #f8fafc;
      --surface-inset: #eef2f7;
      --selected: #f4f8ff;
      --selected-line: #93c5fd;
      --text: #0f172a;
      --muted: #64748b;
      --border: #d6dde8;
      --soft-border: #e5edf5;
      --focus: #2563eb;
      --green: #059669;
      --amber: #d97706;
      --orange: #ea580c;
      --red: #dc2626;
      --red-bg: #fff1f2;
      --amber-bg: #fff7ed;
      --green-bg: #edfdf6;
      --nav: #022c32;
      --nav-strong: #073f46;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--page);
      color: var(--text);
      font: 13px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .app {
      width: 1536px;
      min-height: 1024px;
      display: grid;
      grid-template-columns: 206px 1fr;
      background: var(--page);
    }
    .sidebar {
      background: linear-gradient(180deg, #042f36 0%, #05272f 100%);
      color: #e5f5f6;
      padding: 16px 10px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 800;
      letter-spacing: 0;
      font-size: 13px;
      padding: 0 4px 12px;
    }
    .navSection {
      display: grid;
      gap: 4px;
    }
    .navLabel {
      color: #90b5ba;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .04em;
      text-transform: uppercase;
      padding: 8px 4px 4px;
    }
    .navItem {
      min-height: 31px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 10px;
      color: #d7eff2;
      border-radius: 7px;
      font-size: 12px;
    }
    .navItem.active {
      background: rgba(20, 184, 166, .18);
      box-shadow: inset 3px 0 0 #5eead4;
      color: #fff;
      font-weight: 760;
    }
    .navItem.sub {
      padding-left: 28px;
      color: #c4dadd;
    }
    .mainShell {
      min-width: 0;
      display: grid;
      grid-template-rows: 45px 1fr;
    }
    .topbar {
      display: grid;
      grid-template-columns: auto auto auto auto 1fr auto auto auto;
      gap: 12px;
      align-items: center;
      padding: 8px 22px;
      background: #fff;
      border-bottom: 1px solid var(--border);
    }
    .control,
    .button {
      height: 30px;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 0 10px;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      background: #fff;
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    .search {
      justify-self: end;
      width: 250px;
      color: var(--muted);
      font-weight: 500;
    }
    .avatar {
      width: 30px;
      height: 30px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: #16323a;
      color: #fff;
      font-weight: 800;
      font-size: 12px;
    }
    .canvas {
      padding: 18px 20px 20px;
      display: grid;
      gap: 12px;
    }
    .pageHeader {
      display: flex;
      justify-content: space-between;
      align-items: end;
      gap: 16px;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      line-height: 1.1;
      letter-spacing: 0;
    }
    .subtitle {
      margin-top: 4px;
      color: var(--muted);
      font-size: 12px;
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
    }
    .panelHeader {
      min-height: 36px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 11px 0;
      color: #0f766e;
      font-weight: 800;
      font-size: 12px;
      text-transform: uppercase;
    }
    .riskOverview {
      display: grid;
      grid-template-columns: 1.15fr repeat(5, 1fr) 1.15fr;
      gap: 12px;
    }
    .metricCard {
      min-height: 82px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: #fff;
    }
    .metricCard.danger {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .metricCard.warning {
      background: var(--amber-bg);
    }
    .metricLabel {
      color: #475569;
      font-size: 11px;
      font-weight: 700;
    }
    .metricValue {
      margin-top: 4px;
      font-size: 21px;
      font-weight: 850;
      line-height: 1;
    }
    .red { color: var(--red); }
    .amber { color: var(--amber); }
    .green { color: var(--green); }
    .muted { color: var(--muted); }
    .spark {
      height: 18px;
      margin-top: 8px;
      border-bottom: 2px solid currentColor;
      opacity: .75;
      clip-path: polygon(0 70%, 12% 58%, 22% 72%, 35% 46%, 50% 54%, 63% 35%, 76% 55%, 89% 42%, 100% 60%, 100% 100%, 0 100%);
    }
    .intelligenceGrid {
      display: grid;
      grid-template-columns: 1.6fr .74fr .52fr;
      gap: 12px;
      align-items: stretch;
    }
    .modulePanel {
      min-height: 350px;
    }
    .filters {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
    }
    .filter {
      min-height: 26px;
      display: inline-flex;
      align-items: center;
      padding: 0 10px;
      border: 1px solid #dbe3ee;
      border-radius: 7px;
      background: #fff;
      color: #334155;
      font-size: 11px;
      font-weight: 700;
    }
    .table {
      margin: 0 10px 10px;
      border: 1px solid var(--soft-border);
      border-radius: 7px;
      overflow: hidden;
      background: #fff;
    }
    .row {
      min-height: 34px;
      display: grid;
      grid-template-columns: 28px 1.45fr .7fr .65fr .65fr .55fr .55fr .55fr .55fr .65fr .75fr .7fr .9fr;
      align-items: center;
      gap: 7px;
      padding: 0 10px;
      border-top: 1px solid #edf2f7;
      font-size: 10px;
    }
    .row:first-child {
      min-height: 28px;
      border-top: 0;
      background: var(--surface-muted);
      color: var(--muted);
      font-weight: 800;
      text-transform: uppercase;
      font-size: 9px;
    }
    .row.critical {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .code {
      font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      font-size: 10px;
      line-height: 1.25;
    }
    .statusText {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 800;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      display: inline-block;
      background: currentColor;
    }
    .miniBar {
      height: 2px;
      width: 28px;
      background: currentColor;
      display: inline-block;
      vertical-align: middle;
    }
    .chartPanel,
    .signalsPanel {
      min-height: 350px;
    }
    .scatter {
      margin: 8px 12px;
      height: 214px;
      border-left: 1px solid #cbd5e1;
      border-bottom: 1px solid #cbd5e1;
      position: relative;
      background-image: linear-gradient(#edf2f7 1px, transparent 1px), linear-gradient(90deg, #edf2f7 1px, transparent 1px);
      background-size: 52px 42px;
    }
    .point {
      width: 13px;
      height: 13px;
      position: absolute;
      border-radius: 50%;
      background: var(--amber);
      opacity: .9;
    }
    .point.red { background: var(--red); width: 17px; height: 17px; }
    .tooltip {
      position: absolute;
      right: 18px;
      top: 58px;
      width: 145px;
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: #fff;
      box-shadow: 0 8px 20px rgba(15,23,42,.08);
      font-size: 11px;
    }
    .insights {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 0 12px 12px;
    }
    .insight,
    .signal,
    .statusItem {
      padding: 10px;
      border: 1px solid var(--soft-border);
      border-radius: 7px;
      background: #fbfdff;
    }
    .signals {
      display: grid;
      gap: 9px;
      padding: 8px 10px 10px;
    }
    .signal {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
      min-height: 48px;
      align-items: center;
    }
    .investigationGrid {
      display: grid;
      grid-template-columns: .9fr 1.02fr 1fr;
      gap: 12px;
      align-items: stretch;
    }
    .detailPanel,
    .timelinePanel,
    .recommendPanel {
      min-height: 312px;
    }
    .detailBody {
      padding: 8px 10px 10px;
      display: grid;
      gap: 8px;
    }
    .tabs {
      display: flex;
      gap: 12px;
      border-bottom: 1px solid var(--soft-border);
      padding-bottom: 7px;
      color: var(--muted);
      font-size: 11px;
    }
    .tabActive {
      color: #0f766e;
      font-weight: 800;
      border-bottom: 2px solid #0f766e;
    }
    .facts,
    .issues {
      border: 1px solid var(--soft-border);
      border-radius: 7px;
      overflow: hidden;
      background: #fff;
    }
    .fact {
      min-height: 24px;
      display: grid;
      grid-template-columns: 92px 1fr;
      align-items: center;
      gap: 8px;
      padding: 0 9px;
      border-top: 1px solid #edf2f7;
      font-size: 11px;
    }
    .fact:first-child { border-top: 0; }
    .issue {
      padding: 6px 9px;
      border-top: 1px solid #edf2f7;
      font-size: 11px;
    }
    .issue:first-child { border-top: 0; }
    .timelineRows {
      padding: 8px 10px 10px;
      display: grid;
      gap: 0;
    }
    .event {
      min-height: 50px;
      display: grid;
      grid-template-columns: 90px 58px 1fr;
      gap: 10px;
      align-items: center;
      padding: 8px 10px;
      border: 1px solid #f3d7d7;
      background: #fff7f7;
      border-bottom: 0;
      font-size: 11px;
    }
    .event:last-child { border-bottom: 1px solid #f3d7d7; border-radius: 0 0 7px 7px; }
    .event:first-child { border-radius: 7px 7px 0 0; }
    .event.warning { background: #fffaf0; border-color: #f5dfb8; }
    .event.info { background: #f8fbff; border-color: #dbeafe; }
    .recommendations {
      padding: 8px 10px 10px;
      display: grid;
      gap: 10px;
    }
    .rec {
      min-height: 72px;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 12px;
      padding: 11px;
      border: 1px solid var(--soft-border);
      border-radius: 7px;
      background: #fbfdff;
    }
    .statusStrip {
      display: grid;
      grid-template-columns: 1.4fr 1fr 1.2fr 1fr 1.4fr;
      gap: 0;
      min-height: 64px;
    }
    .statusItem {
      border-radius: 0;
      border-top: 0;
      border-bottom: 0;
      border-left: 0;
      display: grid;
      align-content: center;
    }
    .statusItem:first-child { border-left: 0; }
    .label {
      color: var(--muted);
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .small {
      color: var(--muted);
      font-size: 10px;
      line-height: 1.35;
    }
  `;
}

function status(text, tone) {
  return `<span class="statusText ${tone}"><span class="dot"></span>${text}</span>`;
}

function riskOverview() {
  const cards = [
    ["Overall runtime risk", "High", "red", "Affected modules 14 / 72"],
    ["Context Readiness", "92%", "green", "unknown"],
    ["Execution Confidence", "0%", "red", "threshold below"],
    ["Coordination Blockers", "3", "", "open requests"],
    ["Workflow Health", "64%", "amber", "degraded"],
    ["Runtime Error Rate", "7.2%", "red", "above baseline"],
    ["Recent Impact", "Medium", "amber", "6 modules impacted"],
  ];
  return `<section class="riskOverview">${cards.map(([label, value, tone, help], index) => `
    <div class="metricCard ${tone === "red" ? "danger" : tone === "amber" && index === 6 ? "warning" : ""}">
      <div class="metricLabel">${label}</div>
      <div class="metricValue ${tone}">${value}</div>
      <div class="small">${help}</div>
      ${index > 0 && index < 6 ? `<div class="spark ${tone}"></div>` : ""}
    </div>
  `).join("")}</section>`;
}

function moduleTable() {
  const header = ["Rank", "Module", "Risk", "Context", "Conf.", "Block", "Fan-in", "Fan-out", "Cycles", "Hotspot", "Tests", "Debt", "Action"];
  return `<section class="panel modulePanel">
    <div class="panelHeader"><span>Module Priority <span class="muted">(Refactor Rank)</span></span></div>
    <div class="filters"><span class="filter">All 72</span><span class="filter">High 14</span><span class="filter">Medium 20</span><span class="filter">Low 38</span></div>
    <div class="table">
      <div class="row">${header.map((h) => `<span>${h}</span>`).join("")}</div>
      ${modules.map((row) => `<div class="row ${row[13]}">${row.slice(0, 13).map((cell, i) => {
        if (i === 1) return `<span class="code">${cell}</span>`;
        if (i === 2) return `<span class="${cell === "Critical" ? "red" : cell === "High" ? "red" : cell === "Medium" ? "amber" : "green"}">${cell}</span>`;
        if (i === 10) return `<span class="${Number.parseInt(cell) < 30 ? "red" : "green"}">${cell} <span class="miniBar"></span></span>`;
        return `<span>${cell}</span>`;
      }).join("")}</div>`).join("")}
    </div>
  </section>`;
}

function correlationPanel() {
  return `<section class="panel chartPanel">
    <div class="panelHeader"><span>Runtime + Static Correlation</span></div>
    <div class="scatter">
      <span class="point" style="left:16%;bottom:20%"></span>
      <span class="point" style="left:26%;bottom:36%"></span>
      <span class="point" style="left:38%;bottom:45%"></span>
      <span class="point" style="left:54%;bottom:52%"></span>
      <span class="point" style="left:64%;bottom:68%"></span>
      <span class="point red" style="left:76%;bottom:64%"></span>
      <span class="point red" style="left:86%;bottom:76%"></span>
      <div class="tooltip"><b>vite:proxy /socket</b><div class="small">Runtime Risk: Critical<br>Module Risk: Critical<br>Confidence: 0%<br>Context: 45%</div></div>
    </div>
    <div class="insights"><div class="insight"><b>High correlation (0.71)</b><div class="small">Runtime weakness and static risk overlap.</div></div><div class="insight"><b>Top Right</b><div class="small">18 modules in high risk quadrant.</div></div></div>
  </section>`;
}

function architectureSignals() {
  const signals = [["Circular dependencies", "7", "severe includes 2"], ["High fan-in", "18", "fan-in > 15"], ["Duplicate hotspots", "23", "complexity > 15"], ["Low test ratio", "17", "test ratio < 30%"], ["Migration debt", "High", "action required"]];
  return `<section class="panel signalsPanel"><div class="panelHeader"><span>Architecture Signals</span></div><div class="signals">${signals.map(([a,b,c]) => `<div class="signal"><span><b>${a}</b><div class="small">${c}</div></span><b class="${b === "High" ? "red" : ""}">${b}</b></div>`).join("")}<button class="button">Open architecture dashboard</button></div></section>`;
}

function selectedDetail() {
  const facts = [["Path", "packages/vite/src/node/server/proxy/socket.ts"], ["Owner", "@vite/proxy-team"], ["Recent changes", "28 commits / 3 weeks"], ["Code lines", "1,248 LOC"], ["Fan-out", "18.7 High"], ["Test ratio", "12%"], ["Migration debt", "High"]];
  return `<section class="panel detailPanel"><div class="panelHeader"><span>Selected Module Detail</span></div><div class="detailBody"><h3>vite:proxy /socket <span class="red">Critical</span></h3><div class="tabs"><span class="tabActive">Overview</span><span>Dependencies</span><span>Code metrics</span><span>History</span></div><div class="facts">${facts.map(([a,b]) => `<div class="fact"><span class="muted">${a}</span><b class="${b.includes("High") || b.includes("12%") ? "red" : ""}">${b}</b></div>`).join("")}</div><div class="issues">${["Context readiness 45%", "Execution confidence 0%", "Open coordination request", "Test ratio below threshold", "Migration debt high"].map((x) => `<div class="issue">${status(x, "red")}</div>`).join("")}</div></div></section>`;
}

function evidenceTimeline() {
  return `<section class="panel timelinePanel"><div class="panelHeader"><span>Evidence Timeline</span><span class="filters" style="padding:0"><span class="filter">All signals</span><span class="filter">Runtime</span><span class="filter">Static</span></span></div><div class="timelineRows">${timeline.map(([kind,time,title,summary,tone]) => `<div class="event ${tone === "warning" ? "warning" : tone === "info" ? "info" : ""}"><span>${status(kind, tone === "danger" ? "red" : tone === "warning" ? "amber" : "green")}</span><span class="code">${time}</span><span><b>${title}</b><div class="small">${summary}</div></span></div>`).join("")}</div></section>`;
}

function recommendations() {
  const recs = [["vite:proxy /socket module split", "Large", "High"], ["Remove circular dependency", "Medium", "High"], ["Improve tests", "Medium", "High"]];
  return `<section class="panel recommendPanel"><div class="panelHeader"><span>Refactor Recommendations</span><span>AI proposed</span></div><div class="recommendations">${recs.map(([title,effort,impact]) => `<div class="rec"><span><b>${title}</b><div class="small">Evidence-based refactor recommendation.</div><div class="small">Impact ${impact} · Effort ${effort}</div></span><button class="button">Create task</button></div>`).join("")}<div class="small" style="text-align:center">View all recommendations -></div></div></section>`;
}

function statusStrip() {
  const items = [["Data Source", "Socket", "Connected · 09:41:55"], ["Ingestion Rate", "1,250", "events/s healthy"], ["Trace Storage", "3.2 GB / 50 GB", "6% used"], ["Inspection Status", "Complete", "09:41:50"], ["Active Alerts", "3 danger · 5 warning · 2 info", "review queue"]];
  return `<section class="panel"><div class="statusStrip">${items.map(([a,b,c]) => `<div class="statusItem"><div class="label">${a}</div><b>${b}</b><div class="small">${c}</div></div>`).join("")}</div></section>`;
}

function html() {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Option E Layout Skeleton</title><style>${css()}</style></head><body><main class="app">
    <aside class="sidebar">
      <div class="brand">⌂ Agent Runtime Observer</div>
      <div class="navSection"><div class="navItem active">Overview</div></div>
      <div class="navSection"><div class="navLabel">Runtime Quality</div><div class="navItem">Context Readiness</div><div class="navItem">Execution Confidence</div><div class="navItem">Coordination</div><div class="navItem">Workflow Health</div><div class="navItem">Runtime Trace</div></div>
      <div class="navSection"><div class="navLabel">Architecture Health</div><div class="navItem active">Refactor Intelligence</div><div class="navItem sub">Module Priority</div><div class="navItem sub">Dependency Graph</div><div class="navItem sub">Cycle Detection</div><div class="navItem sub">Hotspots</div><div class="navItem sub">Test Coverage</div><div class="navItem sub">Migration Debt</div></div>
      <div class="navSection"><div class="navLabel">AI Inspection</div><div class="navItem">Risk Overview</div><div class="navItem">Recommendations</div><div class="navItem">Budget / Queue</div></div>
      <div style="margin-top:auto" class="navItem">Settings</div>
    </aside>
    <section class="mainShell">
      <div class="topbar"><span class="muted">Project</span><span class="control">Vite Proxy</span><span class="muted">Environment</span><span class="control">Production</span><span class="control">${status("Live", "green")} 09:42:18</span><span class="control search">Search modules, services, traces...</span><span class="control">?</span><span class="avatar">SO</span></div>
      <div class="canvas">
        <header class="pageHeader"><div><h1>Refactor Intelligence Board</h1><div class="subtitle">Runtime health and static analysis combine to propose refactor priority.</div></div><div><span class="muted">Last update: 09:42:18</span> <button class="button">Refresh</button></div></header>
        ${riskOverview()}
        <section class="intelligenceGrid">${moduleTable()}${correlationPanel()}${architectureSignals()}</section>
        <section class="investigationGrid">${selectedDetail()}${evidenceTimeline()}${recommendations()}</section>
        ${statusStrip()}
      </div>
    </section>
  </main></body></html>`;
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const htmlPath = path.join(outDir, "option-e-layout-skeleton.html");
  const pngPath = path.join(outDir, "option-e-layout-skeleton.png");
  fs.writeFileSync(htmlPath, html());

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1536, height: 1024 },
    deviceScaleFactor: 2,
  });
  await page.goto(`file://${htmlPath}`);
  await page.screenshot({ path: pngPath, fullPage: true });
  await browser.close();
  console.log(`Rendered ${pngPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
