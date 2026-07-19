const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");
const componentDir = path.join(outDir, "component-foundation");

const primitives = [
  {
    family: "Status And State",
    items: [
      ["StateIndicator", "marker plus accessible label"],
      ["InlineStatusText", "explicit status wording"],
      ["StatusRowTreatment", "row surface and left rail"],
      ["StatusDetailCopy", "meaning and next action"],
    ],
  },
  {
    family: "Data And Metrics",
    items: [
      ["MetricCard", "value, trend, and status summary"],
      ["MetricDelta", "change since previous run"],
      ["DataTable", "module and workflow comparison"],
      ["TableRow", "status, score, action, evidence"],
    ],
  },
  {
    family: "Controls",
    items: [
      ["Button", "explicit command"],
      ["IconButton", "tool command"],
      ["Toolbar", "controls near data"],
      ["FilterControl", "functional filter state"],
    ],
  },
  {
    family: "Investigation Workspace",
    items: [
      ["DetailPane", "selected entity evidence"],
      ["EvidenceTimeline", "ordered execution events"],
      ["RecommendationCard", "proposal and rationale"],
      ["RawTraceDrawer", "inspectable runtime trace"],
    ],
  },
];

const states = [
  {
    name: "Default",
    desc: "Neutral row, card, and control surfaces.",
    className: "default",
  },
  {
    name: "Hover",
    desc: "Quiet surface change, weaker than selection.",
    className: "hover",
  },
  {
    name: "Focus",
    desc: "Visible keyboard focus, separate from severity.",
    className: "focus",
  },
  {
    name: "Selected",
    desc: "Evidence inset surface and selected rail.",
    className: "selected",
  },
  {
    name: "Critical",
    desc: "Immediate attention, still may be running.",
    className: "critical",
  },
  {
    name: "Blocked",
    desc: "Cannot proceed without input or approval.",
    className: "blocked",
  },
  {
    name: "Stale",
    desc: "Freshness issue, not runtime failure.",
    className: "stale",
  },
  {
    name: "Disconnected",
    desc: "Source unavailable, not module failure.",
    className: "disconnected",
  },
  {
    name: "Loading",
    desc: "Skeleton preserves row and panel rhythm.",
    className: "loading",
  },
  {
    name: "Empty",
    desc: "Helpful recovery copy, no decorative illustration.",
    className: "empty",
  },
];

function baseStyle() {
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
      --green-bg: #edfdf6;
      --amber: #d97706;
      --amber-bg: #fff7ed;
      --orange: #ea580c;
      --orange-bg: #fff4ed;
      --red: #dc2626;
      --red-bg: #fff1f2;
      --muted-bg: #f8fafc;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--page);
      color: var(--text);
      font: 14px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .board {
      width: 1760px;
      min-height: 1120px;
      padding: 28px;
    }
    .top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 18px;
    }
    h1 {
      margin: 0;
      font-size: 28px;
      line-height: 1.15;
      letter-spacing: 0;
    }
    .sub {
      margin-top: 6px;
      max-width: 980px;
      color: var(--muted);
      line-height: 1.45;
    }
    .meta {
      display: grid;
      grid-auto-flow: column;
      gap: 18px;
      color: #334155;
      white-space: nowrap;
    }
    .meta b {
      display: block;
      color: var(--text);
      margin-top: 2px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1.1fr 1.45fr;
      gap: 14px;
    }
    .panel,
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .panel {
      padding: 16px;
    }
    .section {
      padding: 16px;
      border-bottom: 1px solid #edf2f7;
    }
    .section:last-child { border-bottom: 0; }
    .label {
      margin-bottom: 8px;
      color: var(--muted);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .04em;
      text-transform: uppercase;
    }
    h2 {
      margin: 0 0 10px;
      font-size: 18px;
      letter-spacing: 0;
    }
    h3 {
      margin: 0 0 8px;
      font-size: 14px;
      letter-spacing: 0;
    }
    .primitiveGrid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .primitive {
      min-height: 98px;
      padding: 14px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .primitive b {
      display: block;
      margin-bottom: 4px;
      font-size: 14px;
    }
    .small {
      color: var(--muted);
      font-size: 12px;
      line-height: 1.35;
    }
    .dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      margin-right: 7px;
      border-radius: 999px;
      vertical-align: 1px;
    }
    .red { color: var(--red); }
    .amber { color: var(--amber); }
    .orange { color: var(--orange); }
    .green { color: var(--green); }
    .dot.red { background: var(--red); }
    .dot.amber { background: var(--amber); }
    .dot.orange { background: var(--orange); }
    .dot.green { background: var(--green); }
    .toolbar {
      display: flex;
      gap: 8px;
      align-items: center;
      padding: 10px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .button,
    .iconButton,
    .seg {
      height: 32px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      background: #fff;
      color: var(--text);
      font-weight: 700;
      font-size: 12px;
    }
    .iconButton {
      width: 32px;
      padding: 0;
      font-size: 15px;
    }
    .primary {
      border-color: var(--focus);
      background: var(--focus);
      color: #fff;
    }
    .table {
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--surface);
    }
    .row {
      min-height: 44px;
      display: grid;
      grid-template-columns: 42px 1.8fr 1.15fr .8fr 1.2fr;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      border-top: 1px solid #edf2f7;
      position: relative;
    }
    .row:first-child {
      min-height: 30px;
      border-top: 0;
      background: var(--surface-muted);
      color: var(--muted);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .02em;
      text-transform: uppercase;
    }
    .row.selected,
    .state.selected .sampleRow {
      background: var(--selected);
      box-shadow: inset 3px 0 0 var(--selected-line);
    }
    .row.critical,
    .state.critical .sampleRow {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .row.blocked,
    .state.blocked .sampleRow {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .row.stale,
    .state.stale .sampleRow {
      background: var(--amber-bg);
      box-shadow: inset 3px 0 0 var(--amber);
    }
    .row.disconnected,
    .state.disconnected .sampleRow {
      background: #f8fafc;
      box-shadow: inset 3px 0 0 #64748b;
    }
    .row.focus,
    .state.focus .sampleRow {
      outline: 3px solid rgba(37, 99, 235, .22);
      outline-offset: 2px;
      border-color: var(--focus);
    }
    .code {
      font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      font-size: 12px;
    }
    .metricGrid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .metric {
      min-height: 88px;
      padding: 14px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .value {
      margin-top: 3px;
      font-size: 24px;
      line-height: 1.1;
      font-weight: 800;
    }
    .detailGrid {
      display: grid;
      grid-template-columns: 1.1fr 1fr;
      gap: 12px;
    }
    .detail {
      padding: 20px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--selected);
      box-shadow: inset 0 0 0 1px rgba(15, 23, 42, .04);
      line-height: 20px;
    }
    .trace {
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-inset);
      color: #334155;
      font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      font-size: 11px;
      line-height: 20px;
      white-space: pre-wrap;
    }
    .timeline {
      display: grid;
      gap: 8px;
    }
    .event {
      min-height: 44px;
      display: grid;
      grid-template-columns: 120px 1fr auto;
      align-items: center;
      gap: 10px;
      padding: 9px 10px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .stateGrid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .state {
      min-height: 202px;
      padding: 14px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
    }
    .sampleRow {
      min-height: 44px;
      display: grid;
      grid-template-columns: 1fr auto auto;
      align-items: center;
      gap: 12px;
      padding: 0 14px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fff;
      position: relative;
    }
    .state.hover .sampleRow { background: #f8fafc; }
    .state.disabled { opacity: .58; }
    .state.loading .sampleRow {
      grid-template-columns: 1fr .5fr .35fr;
    }
    .skeleton {
      display: block;
      height: 10px;
      border-radius: 999px;
      background: #dbe3ee;
    }
    .emptyBox {
      padding: 16px;
      border: 1px dashed #cbd5e1;
      border-radius: 8px;
      background: #fbfdff;
      color: var(--muted);
      line-height: 1.45;
    }
    .footer {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      margin-top: 14px;
    }
    ul {
      margin: 8px 0 0;
      padding-left: 18px;
      color: #334155;
      line-height: 1.5;
    }
  `;
}

function status(text, tone) {
  return `<span><span class="dot ${tone}"></span><b class="${tone}">${text}</b></span>`;
}

function overviewHtml() {
  const primitiveCards = primitives.map((group) => `
    <section class="card">
      <div class="section">
        <h2>${group.family}</h2>
        <div class="primitiveGrid">
          ${group.items.map(([name, desc]) => `
            <div class="primitive">
              <b>${name}</b>
              <div class="small">${desc}</div>
            </div>
          `).join("")}
        </div>
      </div>
    </section>
  `).join("");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Component Foundation Overview</title>
  <style>${baseStyle()}</style>
</head>
<body>
  <main class="board">
    <div class="top">
      <div>
        <h1>Component Foundation Overview</h1>
        <div class="sub">Reusable primitives for Agent Runtime Observer. The board translates selected design decisions into components that can serve overview, investigation, coordination, and raw trace review.</div>
      </div>
      <div class="meta">
        <span>Status<b>Row Treatment</b></span>
        <span>Density<b>Evidence Expanded</b></span>
        <span>Effects<b>Evidence Inset</b></span>
        <span>Badge policy<b>Low-badge</b></span>
      </div>
    </div>

    <section class="grid">
      <div>
        ${primitiveCards}
      </div>
      <div>
        <section class="card">
          <div class="section">
            <div class="label">Toolbar and controls</div>
            <div class="toolbar">
              <button class="iconButton" aria-label="Refresh">R</button>
              <button class="button">All modules</button>
              <button class="button">At risk</button>
              <button class="button">Missing context</button>
              <button class="button primary">Request review</button>
            </div>
          </div>
          <div class="section">
            <div class="label">Metric cards</div>
            <div class="metricGrid">
              <div class="metric">
                <div class="small">Low confidence ratio</div>
                <div class="value red">18%</div>
                <div class="small">${status("Critical attention", "red")}</div>
              </div>
              <div class="metric">
                <div class="small">Context budget warning</div>
                <div class="value amber">7</div>
                <div class="small">${status("Partial context", "amber")}</div>
              </div>
              <div class="metric">
                <div class="small">Recovered decisions</div>
                <div class="value green">64%</div>
                <div class="small">${status("Can continue", "green")}</div>
              </div>
            </div>
          </div>
          <div class="section">
            <div class="label">Data table and row treatment</div>
            <div class="table">
              <div class="row"><span>Rank</span><span>Module</span><span>Status</span><span>Score</span><span>Next</span></div>
              <div class="row critical"><span>1</span><span class="code">agent-runtime/context-inspection</span><span>${status("Critical", "red")}</span><span>45%</span><span>Review missing context</span></div>
              <div class="row stale"><span>2</span><span class="code">conversation/routing-observation</span><span>${status("Stale", "amber")}</span><span>68%</span><span>Refresh route evidence</span></div>
              <div class="row selected"><span>3</span><span class="code">workflow/quality-profile</span><span>${status("Selected", "green")}</span><span>82%</span><span>Continue review</span></div>
            </div>
          </div>
          <div class="section">
            <div class="label">Investigation workspace primitives</div>
            <div class="detailGrid">
              <div class="detail">
                <b>ContextInspectionReport is risky.</b><br>
                Missing context and exceeded budget kinds should be reviewed before the next execution step.
                <div style="height:16px"></div>
                <button class="button primary">Request context</button>
              </div>
              <div class="trace">{ "event": "context_inspection", "status": "critical", "missingContext": ["route contract", "approval policy"] }</div>
            </div>
          </div>
          <div class="section">
            <div class="label">Evidence timeline</div>
            <div class="timeline">
              <div class="event"><span>${status("critical", "red")}</span><b>Confidence gate failed</b><span class="small">09:42</span></div>
              <div class="event"><span>${status("partial", "amber")}</span><b>Context inspection complete</b><span class="small">09:44</span></div>
              <div class="event"><span>${status("required", "orange")}</span><b>Approval required</b><span class="small">09:46</span></div>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="footer">
      <div class="panel"><div class="label">Contract rule</div><ul><li>Use primitives before feature-specific components.</li><li>Do not introduce a default StatusPill.</li><li>Map names directly to implementation files.</li></ul></div>
      <div class="panel"><div class="label">State rule</div><ul><li>Focus is separate from severity.</li><li>Selected row can combine with critical rail.</li><li>Loading preserves row and panel size.</li></ul></div>
      <div class="panel"><div class="label">Layout rule</div><ul><li>Row height 44px.</li><li>Panel padding 20px.</li><li>Raw trace padding 16px.</li></ul></div>
    </section>
  </main>
</body>
</html>`;
}

function stateSample(state) {
  if (state.className === "loading") {
    return `
      <div class="sampleRow">
        <span><span class="skeleton" style="width:180px"></span><span class="skeleton" style="width:120px;margin-top:8px"></span></span>
        <span class="skeleton" style="width:72px"></span>
        <span class="skeleton" style="width:42px"></span>
      </div>
    `;
  }

  if (state.className === "empty") {
    return `
      <div class="emptyBox">
        <b>No matching runtime events.</b><br>
        Adjust filters or refresh the selected manifest snapshot.
      </div>
    `;
  }

  const tone = state.className === "critical" || state.className === "blocked" || state.className === "disconnected"
    ? "red"
    : state.className === "stale"
      ? "amber"
      : "green";
  const label = state.className === "blocked"
    ? "Blocked"
    : state.className === "disconnected"
      ? "Disconnected"
      : state.name;

  return `
    <div class="sampleRow">
      <span><b class="code">agent-runtime/context-inspection</b><br><span class="small">${state.desc}</span></span>
      <span>${status(label, tone)}</span>
      <span>45%</span>
    </div>
  `;
}

function stateMatrixHtml() {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Component State Matrix</title>
  <style>${baseStyle()}</style>
</head>
<body>
  <main class="board">
    <div class="top">
      <div>
        <h1>Component State Matrix</h1>
        <div class="sub">State comparison for row treatment, status text, controls, and recovery surfaces. Static states are enough here; animation timing belongs to the motion stage.</div>
      </div>
      <div class="meta">
        <span>Primary sample<b>TableRow</b></span>
        <span>Focus rule<b>Separate from severity</b></span>
        <span>Artifact<b>HTML + PNG</b></span>
      </div>
    </div>

    <section class="stateGrid">
      ${states.map((state, index) => `
        <article class="state ${state.className}">
          <div class="label">${String(index + 1).padStart(2, "0")} ${state.name}</div>
          ${stateSample(state)}
          <div style="height:12px"></div>
          <div class="small">${state.desc}</div>
          <div style="height:12px"></div>
          <div class="toolbar">
            <button class="button">Inspect</button>
            <button class="button ${state.className === "blocked" ? "primary" : ""}">${state.className === "blocked" ? "Approve" : "Open detail"}</button>
            <button class="iconButton" aria-label="More">...</button>
          </div>
        </article>
      `).join("")}
    </section>

    <section class="footer">
      <div class="panel"><div class="label">Must remain distinct</div><ul><li>Focus vs selected.</li><li>Critical vs blocked.</li><li>Stale vs disconnected.</li></ul></div>
      <div class="panel"><div class="label">Low-badge check</div><ul><li>Status has text and marker.</li><li>No decorative chips or status pills.</li><li>Controls keep functional shapes.</li></ul></div>
      <div class="panel"><div class="label">Implementation check</div><ul><li>Each state maps to a variant.</li><li>Loading and empty preserve rhythm.</li><li>Row treatment remains token-driven.</li></ul></div>
    </section>
  </main>
</body>
</html>`;
}

async function renderHtml(page, htmlPath, pngPath) {
  await page.goto(`file://${htmlPath}`);
  await page.screenshot({ path: pngPath, fullPage: true });
}

async function main() {
  fs.mkdirSync(componentDir, { recursive: true });

  const overviewPath = path.join(componentDir, "component-foundation-overview.html");
  const statePath = path.join(componentDir, "component-state-matrix.html");

  fs.writeFileSync(overviewPath, overviewHtml());
  fs.writeFileSync(statePath, stateMatrixHtml());

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1760, height: 1120 },
    deviceScaleFactor: 2,
  });

  await renderHtml(
    page,
    overviewPath,
    path.join(componentDir, "component-foundation-overview.png")
  );

  await renderHtml(
    page,
    statePath,
    path.join(componentDir, "component-state-matrix.png")
  );

  await browser.close();
  console.log(`Rendered component-foundation HTML/PNG artifacts in ${componentDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
