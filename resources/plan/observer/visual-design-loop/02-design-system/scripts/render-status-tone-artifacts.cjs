const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");
const statusDir = path.join(outDir, "status-tone");
const shouldRenderPdf = process.env.STATUS_TONE_RENDER_PDF === "1";

const options = [
  {
    id: "01",
    name: "Text-First Severity",
    intent: "Precise status wording carries the primary signal.",
    best: "Metric summaries, reports, and detail headings",
    risk: "Dense rows can feel flat without a marker",
    className: "textFirst",
  },
  {
    id: "02",
    name: "Marker + Text",
    intent: "Small marker plus explicit text keeps tables scannable.",
    best: "Tables, timelines, and compact status columns",
    risk: "Marker colors need strict semantic reuse",
    className: "markerText",
  },
  {
    id: "03",
    name: "Row Treatment",
    intent: "Rows use a left rail and calm surface changes for priority.",
    best: "Selected rows, critical risk, and focus recovery",
    risk: "Too much row color can become an alert wall",
    className: "rowTreatment",
  },
  {
    id: "04",
    name: "Contextual Copy",
    intent: "Detail panels explain meaning and next action.",
    best: "Recommendations, approval gates, and investigation panes",
    risk: "Needs concise copy rules to avoid long panels",
    className: "contextCopy",
  },
];

const statusRows = [
  ["Runtime source", "live", "Current trace stream connected", "Not workflow health", "green"],
  ["Runtime source", "stale", "Data age may affect judgment", "Not runtime failure", "amber"],
  ["Runtime source", "disconnected", "Source is unavailable", "Not module failure", "red"],
  ["Context readiness", "sufficient", "Context is enough to proceed", "Not zero risk", "green"],
  ["Context readiness", "partial", "Useful context exists with gaps", "Not blocked", "amber"],
  ["Context readiness", "insufficient", "Judgment is risky without more context", "Not tool failure", "orange"],
  ["Execution", "continue", "Execution can proceed", "Not guaranteed success", "green"],
  ["Execution", "degraded", "Proceeding is possible with known risk", "Not blocked", "amber"],
  ["Execution", "blocked", "Cannot proceed without input or approval", "Not merely critical", "red"],
  ["Workflow health", "healthy", "Signals are inside expected range", "Not perfect quality", "green"],
  ["Workflow health", "critical", "Immediate attention is required", "Not always blocked", "red"],
  ["Static quality", "needs-work", "Refactor or test attention is useful", "Not urgent failure", "amber"],
  ["Static quality", "at-risk", "Structure is deteriorating", "Not yet critical", "orange"],
  ["Code maintenance", "deprecated", "Alias or API is planned for removal", "Not broken now", "amber"],
  ["Code maintenance", "generated", "Generated artifact should not drive manual review", "Not invalid data", "muted"],
];

const sampleModules = [
  {
    rank: "1",
    module: "agent-runtime/context-inspection",
    status: "critical",
    statusText: "Critical risk",
    confidence: "45%",
    next: "Review missing context",
    tone: "red",
  },
  {
    rank: "2",
    module: "conversation/routing-observation",
    status: "degraded",
    statusText: "Degraded route",
    confidence: "68%",
    next: "Check selected agents",
    tone: "amber",
  },
  {
    rank: "3",
    module: "workflow/quality-profile",
    status: "sufficient",
    statusText: "Sufficient context",
    confidence: "82%",
    next: "Continue review",
    tone: "green",
  },
];

function baseStyle() {
  return `
    :root {
      color-scheme: light;
      --page: #eef3f8;
      --surface: #ffffff;
      --inset: #eef2f7;
      --text: #0f172a;
      --muted: #64748b;
      --border: #d6dde8;
      --soft-border: #e5edf5;
      --selected: #f4f8ff;
      --selected-line: #93c5fd;
      --focus: #2563eb;
      --green: #059669;
      --green-bg: #edfdf6;
      --amber: #d97706;
      --amber-bg: #fff7ed;
      --orange: #ea580c;
      --orange-bg: #fff4ed;
      --red: #dc2626;
      --red-bg: #fff1f2;
      --muted-status: #64748b;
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
      color: var(--muted);
      line-height: 1.45;
      max-width: 980px;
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
    .grid4 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }
    .card,
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .cardHead {
      min-height: 116px;
      padding: 16px;
      border-bottom: 1px solid var(--soft-border);
    }
    .num {
      display: inline-grid;
      place-items: center;
      width: 30px;
      height: 30px;
      margin-right: 8px;
      border-radius: 7px;
      background: #eaf2ff;
      color: #1d4ed8;
      font-weight: 800;
    }
    h2 {
      display: inline;
      margin: 0;
      font-size: 18px;
      letter-spacing: 0;
    }
    .intent {
      margin-top: 10px;
      color: var(--muted);
      line-height: 1.45;
    }
    .section {
      padding: 16px;
      border-bottom: 1px solid #edf2f7;
    }
    .section:last-child {
      border-bottom: 0;
    }
    .label {
      margin-bottom: 8px;
      color: var(--muted);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .04em;
      text-transform: uppercase;
    }
    .metricRow {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .metric {
      min-height: 74px;
      padding: 12px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .metric .value {
      margin-top: 4px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0;
    }
    .metric .caption,
    .small {
      color: var(--muted);
      font-size: 12px;
      line-height: 1.35;
    }
    .table {
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--surface);
    }
    .row {
      display: grid;
      grid-template-columns: 38px 1.7fr 1.2fr .7fr 1.15fr;
      align-items: center;
      min-height: 44px;
      padding: 0 16px;
      border-top: 1px solid #edf2f7;
      gap: 10px;
      position: relative;
    }
    .row:first-child {
      min-height: 30px;
      border-top: 0;
      background: #f8fafc;
      color: var(--muted);
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: .02em;
    }
    .code {
      font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      font-size: 12px;
    }
    .statusText {
      font-weight: 760;
    }
    .dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      margin-right: 7px;
      border-radius: 999px;
      vertical-align: 1px;
    }
    .tone-green { color: var(--green); }
    .tone-amber { color: var(--amber); }
    .tone-orange { color: var(--orange); }
    .tone-red { color: var(--red); }
    .tone-muted { color: var(--muted-status); }
    .dot.green { background: var(--green); }
    .dot.amber { background: var(--amber); }
    .dot.orange { background: var(--orange); }
    .dot.red { background: var(--red); }
    .dot.muted { background: var(--muted-status); }
    .option.textFirst .dot { display: none; }
    .option.textFirst .table .statusText::after,
    .option.textFirst .metric .statusText::after {
      content: " - action required";
      color: var(--muted);
      font-weight: 500;
    }
    .option.rowTreatment .row.sample.red,
    .option.rowTreatment .metric.red {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .option.rowTreatment .row.sample.amber,
    .option.rowTreatment .metric.amber {
      background: var(--amber-bg);
      box-shadow: inset 3px 0 0 var(--amber);
    }
    .option.rowTreatment .row.sample.green,
    .option.rowTreatment .metric.green {
      background: var(--green-bg);
      box-shadow: inset 3px 0 0 var(--green);
    }
    .detail {
      padding: 20px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--selected);
      box-shadow: inset 0 0 0 1px rgba(15, 23, 42, .04);
      line-height: 20px;
    }
    .contextCopy .detail strong::after {
      content: " Decision: request missing context before proceeding.";
      color: var(--red);
      font-weight: 760;
    }
    .timeline {
      display: grid;
      gap: 8px;
    }
    .event {
      display: grid;
      grid-template-columns: 116px 1fr auto;
      gap: 10px;
      align-items: start;
      padding: 9px 10px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .event .line {
      width: 2px;
      height: 28px;
      margin: 2px auto 0;
      background: #cbd5e1;
    }
    .kv {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 5px 10px;
      color: #334155;
      font-size: 12px;
    }
    .kv b {
      color: var(--text);
      text-align: right;
    }
    .footer {
      display: grid;
      grid-template-columns: 1.2fr 1fr 1fr;
      gap: 14px;
      margin-top: 14px;
    }
    .panel {
      padding: 16px;
    }
    ul {
      margin: 8px 0 0;
      padding-left: 18px;
      color: #334155;
      line-height: 1.5;
    }
    .matrix {
      display: grid;
      grid-template-columns: 1.05fr .8fr 1.45fr 1.15fr 1.35fr;
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      background: var(--surface);
    }
    .cell {
      min-height: 58px;
      padding: 12px 14px;
      border-right: 1px solid #edf2f7;
      border-bottom: 1px solid #edf2f7;
      display: flex;
      align-items: center;
      line-height: 1.4;
    }
    .cell:nth-child(5n) {
      border-right: 0;
    }
    .head {
      min-height: 38px;
      background: #f8fafc;
      color: var(--muted);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .02em;
      text-transform: uppercase;
    }
    .statusName {
      font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      font-size: 12px;
      font-weight: 760;
    }
    .treatmentSample {
      width: 100%;
      padding: 9px 10px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .treatmentSample.red { border-left: 3px solid var(--red); background: var(--red-bg); }
    .treatmentSample.amber { border-left: 3px solid var(--amber); background: var(--amber-bg); }
    .treatmentSample.orange { border-left: 3px solid var(--orange); background: var(--orange-bg); }
    .treatmentSample.green { border-left: 3px solid var(--green); background: var(--green-bg); }
    .treatmentSample.muted { border-left: 3px solid var(--muted-status); background: var(--muted-bg); }
  `;
}

function statusMarkup(status, tone, text) {
  const label = text === "" ? "" : text || status;
  const textPart = label ? `<span class="statusText tone-${tone}">${label}</span>` : "";
  return `<span class="dot ${tone}"></span>${textPart}`;
}

function sampleTable() {
  const body = sampleModules.map((row) => `
    <div class="row sample ${row.tone}">
      <span>${row.rank}</span>
      <span class="code">${row.module}</span>
      <span>${statusMarkup(row.status, row.tone, row.statusText)}</span>
      <span>${row.confidence}</span>
      <span>${row.next}</span>
    </div>
  `).join("");

  return `
    <div class="table">
      <div class="row"><span>Rank</span><span>Module</span><span>Status</span><span>Score</span><span>Next</span></div>
      ${body}
    </div>
  `;
}

function sampleMetrics() {
  return `
    <div class="metricRow">
      <div class="metric red">
        <div class="small">Low confidence</div>
        <div class="value tone-red">18%</div>
        <div class="small">${statusMarkup("critical", "red", "Critical attention")}</div>
      </div>
      <div class="metric amber">
        <div class="small">Context warning</div>
        <div class="value tone-amber">7</div>
        <div class="small">${statusMarkup("partial", "amber", "Partial context")}</div>
      </div>
      <div class="metric green">
        <div class="small">Recovered decisions</div>
        <div class="value tone-green">64%</div>
        <div class="small">${statusMarkup("continue", "green", "Can continue")}</div>
      </div>
    </div>
  `;
}

function sampleTimeline() {
  return `
    <div class="timeline">
      <div class="event"><span>${statusMarkup("critical", "red", "critical")}</span><div><b>Confidence gate failed</b><div class="small">Missing context exceeded review threshold.</div></div><span class="small">09:42</span></div>
      <div class="event"><span>${statusMarkup("partial", "amber", "partial")}</span><div><b>Context inspection complete</b><div class="small">Risky context remains in routing evidence.</div></div><span class="small">09:44</span></div>
      <div class="event"><span>${statusMarkup("required", "orange", "required")}</span><div><b>Approval required</b><div class="small">Control surface requested before running write action.</div></div><span class="small">09:46</span></div>
    </div>
  `;
}

function optionsHtml() {
  const cards = options.map((option) => `
    <article class="card option ${option.className}">
      <div class="cardHead">
        <span class="num">${option.id}</span><h2>${option.name}</h2>
        <div class="intent">${option.intent}</div>
      </div>
      <div class="section">
        <div class="label">Metric summary sample</div>
        ${sampleMetrics()}
      </div>
      <div class="section">
        <div class="label">Table status sample</div>
        ${sampleTable()}
      </div>
      <div class="section">
        <div class="label">Timeline sample</div>
        ${sampleTimeline()}
      </div>
      <div class="section">
        <div class="label">Detail copy sample</div>
        <div class="detail">
          <strong>ContextInspectionReport is risky.</strong>
          Missing context and exceeded budget kinds should be reviewed before the next execution step.
        </div>
      </div>
      <div class="section">
        <div class="label">Decision signal</div>
        <div class="kv">
          <span>Best for</span><b>${option.best}</b>
          <span>Risk</span><b>${option.risk}</b>
        </div>
      </div>
    </article>
  `).join("");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Status Tone Options</title>
  <style>${baseStyle()}</style>
</head>
<body>
  <main class="board">
    <div class="top">
      <div>
        <h1>Status Tone Options</h1>
        <div class="sub">Low-badge status treatment comparison. The same runtime observer samples are repeated so the changed presentation strategy is clear.</div>
      </div>
      <div class="meta">
        <span>Typography<b>Technical Inspector</b></span>
        <span>Color<b>High Clarity</b></span>
        <span>Density<b>Evidence Expanded</b></span>
        <span>Effects<b>Evidence Inset</b></span>
      </div>
    </div>
    <section class="grid4">${cards}</section>
    <section class="footer">
      <div class="panel"><div class="label">Recommended composition</div><ul><li>Tables and timelines: Marker + Text.</li><li>Metrics: Text-First Severity.</li><li>Selected critical rows: Row Treatment.</li><li>Details and recommendations: Contextual Copy.</li></ul></div>
      <div class="panel"><div class="label">Low-badge rule</div><ul><li>No decorative status pills.</li><li>Status must include text, not color alone.</li><li>Functional controls may still use button or segmented-control shapes.</li></ul></div>
      <div class="panel"><div class="label">Decision check</div><ul><li>Can stale and disconnected be separated?</li><li>Can blocked and critical be separated?</li><li>Does row emphasis avoid an alert-wall feeling?</li></ul></div>
    </section>
  </main>
</body>
</html>`;
}

function matrixHtml() {
  const cells = [
    `<div class="cell head">Group</div>`,
    `<div class="cell head">Status</div>`,
    `<div class="cell head">Means</div>`,
    `<div class="cell head">Does not mean</div>`,
    `<div class="cell head">Treatment sample</div>`,
  ];

  statusRows.forEach(([group, status, means, not, tone]) => {
    cells.push(`<div class="cell">${group}</div>`);
    cells.push(`<div class="cell"><span class="statusName tone-${tone}">${statusMarkup(status, tone, status)}</span></div>`);
    cells.push(`<div class="cell">${means}</div>`);
    cells.push(`<div class="cell">${not}</div>`);
    cells.push(`<div class="cell"><div class="treatmentSample ${tone}">${statusMarkup(status, tone, status)}<div class="small">${means}</div></div></div>`);
  });

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Status Tone Matrix</title>
  <style>${baseStyle()}</style>
</head>
<body>
  <main class="board">
    <div class="top">
      <div>
        <h1>Status Tone Semantic Matrix</h1>
        <div class="sub">Status vocabulary draft for runtime, context, coordination, workflow, static quality, and code maintenance. The table focuses on meaning, non-meaning, and low-badge treatment.</div>
      </div>
      <div class="meta">
        <span>Primary primitive<b>StateIndicator + InlineStatusText</b></span>
        <span>Badge policy<b>Decorative pills avoided</b></span>
      </div>
    </div>
    <section class="matrix">${cells.join("")}</section>
    <section class="footer">
      <div class="panel"><div class="label">Semantic distinction</div><ul><li>Critical can still be running.</li><li>Blocked cannot proceed without input or approval.</li><li>Stale is a freshness issue, not a runtime failure.</li><li>Disconnected is source availability, not module quality.</li></ul></div>
      <div class="panel"><div class="label">Component mapping</div><ul><li>Table: marker plus explicit status text.</li><li>Timeline: marker plus event label.</li><li>Detail pane: short rationale and next action.</li><li>Metric card: text-first summary.</li></ul></div>
      <div class="panel"><div class="label">Accessibility check</div><ul><li>Color is never the only signal.</li><li>Focus state remains blue and separate from severity.</li><li>Selected row uses surface and rail, not a badge.</li></ul></div>
    </section>
  </main>
</body>
</html>`;
}

async function renderHtml(page, htmlPath, pngPath, pdfPath) {
  await page.goto(`file://${htmlPath}`);
  await page.screenshot({ path: pngPath, fullPage: true });
  if (shouldRenderPdf && pdfPath) {
    await page.pdf({
      path: pdfPath,
      width: "1760px",
      height: "1120px",
      printBackground: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });
  }
}

async function main() {
  fs.mkdirSync(statusDir, { recursive: true });

  const optionsPath = path.join(statusDir, "status-tone-options.html");
  const matrixPath = path.join(statusDir, "status-tone-matrix.html");

  fs.writeFileSync(optionsPath, optionsHtml());
  fs.writeFileSync(matrixPath, matrixHtml());

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1760, height: 1120 },
    deviceScaleFactor: 2,
  });

  await renderHtml(
    page,
    optionsPath,
    path.join(statusDir, "status-tone-options.png"),
    path.join(statusDir, "status-tone-options.pdf")
  );
  await renderHtml(
    page,
    matrixPath,
    path.join(statusDir, "status-tone-matrix.png"),
    path.join(statusDir, "status-tone-matrix.pdf")
  );

  await browser.close();
  console.log(`Rendered status-tone HTML/PNG artifacts in ${statusDir}`);
  if (shouldRenderPdf) {
    console.log("PDF rendering enabled by STATUS_TONE_RENDER_PDF=1");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
