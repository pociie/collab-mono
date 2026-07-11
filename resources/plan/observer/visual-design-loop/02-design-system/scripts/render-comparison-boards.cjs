const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");
const densityDir = path.join(outDir, "density-spacing");
const styleDir = path.join(outDir, "style-effects");
const shouldRenderPdf = process.env.DESIGN_RENDER_PDF === "1";

const densityOptions = [
  {
    name: "Compact Scan",
    intent: "Fast triage, maximum visible rows",
    row: 28,
    cellX: 8,
    panel: 12,
    gap: 8,
    detailLine: 16,
    rawPad: 8,
    best: "module priority scanning",
    risk: "evidence reading feels compressed",
  },
  {
    name: "Balanced Operations",
    intent: "Default dashboard rhythm",
    row: 36,
    cellX: 12,
    panel: 16,
    gap: 12,
    detailLine: 18,
    rawPad: 12,
    best: "daily operation and review",
    risk: "fewer rows than compact mode",
  },
  {
    name: "Evidence Expanded",
    intent: "Investigation and report reading",
    row: 44,
    cellX: 16,
    panel: 20,
    gap: 16,
    detailLine: 20,
    rawPad: 16,
    best: "selected module detail",
    risk: "slower table triage",
  },
  {
    name: "Split Density",
    intent: "Compact table, expanded detail",
    row: 30,
    cellX: 8,
    panel: 16,
    gap: 12,
    detailLine: 20,
    rawPad: 16,
    best: "table + detail workbench",
    risk: "requires clear density rules",
  },
];

const styleOptions = [
  {
    name: "Linework Minimal",
    intent: "Borders and whitespace only",
    border: "#dbe3ee",
    selected: "#f3f7ff",
    selectedBorder: "#9bbcfb",
    focus: "#2563eb",
    shadow: "none",
    inset: "#f8fafc",
    rowFx: "left rail 2px",
    risk: "subtle selection",
  },
  {
    name: "Layered Surfaces",
    intent: "Panel depth and section separation",
    border: "#cbd5e1",
    selected: "#eef6ff",
    selectedBorder: "#60a5fa",
    focus: "#1d4ed8",
    shadow: "0 8px 24px rgba(15,23,42,.08)",
    inset: "#f1f5f9",
    rowFx: "surface lift",
    risk: "can become card-heavy",
  },
  {
    name: "Focused Selection",
    intent: "Strong keyboard and row state",
    border: "#bfdbfe",
    selected: "#eaf2ff",
    selectedBorder: "#2563eb",
    focus: "#1d4ed8",
    shadow: "0 0 0 2px rgba(37,99,235,.16)",
    inset: "#f8fafc",
    rowFx: "2px focus ring",
    risk: "selection can dominate",
  },
  {
    name: "Evidence Inset",
    intent: "Trace and evidence surfaces first",
    border: "#d6dde8",
    selected: "#f4f8ff",
    selectedBorder: "#93c5fd",
    focus: "#2563eb",
    shadow: "inset 0 0 0 1px rgba(15,23,42,.06)",
    inset: "#eef2f7",
    rowFx: "inset detail well",
    risk: "less dramatic hover",
  },
];

function baseStyle() {
  return `
    :root { color-scheme: light; }
    body { margin: 0; background: #eef3f8; color: #0f172a; font: 14px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .board { width: 1760px; min-height: 1080px; margin: 0; padding: 28px; box-sizing: border-box; }
    .top { display: flex; justify-content: space-between; gap: 24px; align-items: flex-start; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 28px; letter-spacing: 0; }
    .sub { color: #64748b; margin-top: 6px; }
    .meta { display: grid; grid-auto-flow: column; gap: 18px; align-items: center; color: #334155; }
    .meta b { display:block; color:#0f172a; margin-top:2px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
    .card { background: #fff; border: 1px solid #dbe3ee; border-radius: 12px; overflow: hidden; }
    .cardHead { padding: 16px; border-bottom: 1px solid #e5edf5; min-height: 92px; }
    .num { display: inline-grid; place-items:center; width: 28px; height: 28px; border-radius: 7px; background: #eaf2ff; color:#1d4ed8; font-weight: 800; margin-right:8px; }
    h2 { display: inline; margin: 0; font-size: 18px; }
    .intent { margin-top: 8px; color:#64748b; line-height:1.45; }
    .section { padding: 14px 16px; border-bottom: 1px solid #edf2f7; }
    .label { font-size: 11px; font-weight: 800; color:#64748b; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 8px; }
    .kv { display:grid; grid-template-columns: 1fr auto; gap: 4px 8px; font-size: 12px; color:#334155; }
    .kv b { color:#0f172a; }
    .toolbar { display:flex; gap:8px; align-items:center; }
    .btn, .select { height: 30px; border: 1px solid #cbd5e1; background:#fff; border-radius:7px; padding: 0 10px; display:inline-flex; align-items:center; gap:7px; font-size:12px; color:#0f172a; }
    .table { border:1px solid #e2e8f0; border-radius:8px; overflow:hidden; background:#fff; }
    .row { display:grid; grid-template-columns: 34px 1.7fr .9fr .7fr .7fr; align-items:center; border-top:1px solid #edf2f7; font-size:12px; }
    .row:first-child { border-top:0; background:#f8fafc; color:#64748b; font-size:11px; font-weight:700; }
    .code { font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace; }
    .critical { color:#dc2626; font-weight:700; }
    .degraded { color:#d97706; font-weight:700; }
    .sufficient { color:#059669; font-weight:700; }
    .dot { display:inline-block; width:6px; height:6px; border-radius:50%; margin-right:6px; vertical-align:middle; }
    .detail { border:1px solid #e2e8f0; border-radius:8px; background:#fff; }
    .trace { font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; font-size: 11px; color:#334155; border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; }
    .footer { margin-top: 14px; display:grid; grid-template-columns: 1.3fr 1fr 1fr; gap:14px; }
    .panel { background:#fff; border:1px solid #dbe3ee; border-radius:12px; padding:16px; }
    .bars { display:flex; align-items:end; gap:12px; height:90px; }
    .bar { width:42px; background:#cfe1ff; border:1px solid #9cc2ff; border-radius:5px 5px 0 0; position:relative; }
    .bar span { position:absolute; top:100%; margin-top:6px; left:50%; transform:translateX(-50%); font-size:12px; font-weight:700; }
    ul { margin: 8px 0 0; padding-left: 18px; color:#334155; line-height:1.5; }
  `;
}

function densityHtml() {
  const cards = densityOptions.map((o, i) => `
    <article class="card">
      <div class="cardHead"><span class="num">${String(i + 1).padStart(2, "0")}</span><h2>${o.name}</h2><div class="intent">${o.intent}</div></div>
      <div class="section">
        <div class="label">Measured tokens</div>
        <div class="kv">
          <span>Row height</span><b>${o.row}px</b>
          <span>Cell padding X</span><b>${o.cellX}px</b>
          <span>Panel padding</span><b>${o.panel}px</b>
          <span>Section gap</span><b>${o.gap}px</b>
          <span>Detail line-height</span><b>${o.detailLine}px</b>
          <span>Raw trace padding</span><b>${o.rawPad}px</b>
        </div>
      </div>
      <div class="section">
        <div class="label">Toolbar rhythm</div>
        <div class="toolbar" style="gap:${Math.max(6, o.gap - 2)}px">
          <div class="btn">☰</div><div class="select">All modules ▾</div><div class="btn">⌕</div><div class="btn">Filter</div><div class="btn">↻</div>
        </div>
      </div>
      <div class="section">
        <div class="label">Same table, density changed</div>
        <div class="table">
          ${["Rank|Module|Risk|Confidence|Tests", "1|vite:proxy /socket|Critical|45%|12%", "2|vite:proxy /rewrite|Degraded|68%|24%", "3|vite:proxy /middleware|Sufficient|72%|55%"].map((r, idx) => {
            const parts = r.split("|");
            const cls = idx === 1 ? "critical" : idx === 2 ? "degraded" : idx === 3 ? "sufficient" : "";
            return `<div class="row" style="height:${idx === 0 ? 26 : o.row}px; padding:0 ${o.cellX}px"><span>${parts[0]}</span><span class="code">${parts[1]}</span><span class="${cls}">${idx ? `<i class='dot' style='background:${idx===1?"#dc2626":idx===2?"#d97706":"#059669"}'></i>` : ""}${parts[2]}</span><span>${parts[3]}</span><span>${parts[4]}</span></div>`;
          }).join("")}
        </div>
      </div>
      <div class="section">
        <div class="label">Selected row → detail gap</div>
        <div class="row" style="height:${o.row}px; padding:0 ${o.cellX}px; border:1px solid #93c5fd; border-radius:8px; background:#f3f7ff; grid-template-columns:34px 1.7fr .9fr .7fr .7fr"><span>1</span><span class="code">vite:proxy /socket</span><span class="critical">Critical</span><span>45%</span><span>12%</span></div>
        <div style="height:${o.gap}px"></div>
        <div class="detail" style="padding:${o.panel}px; line-height:${o.detailLine}px">
          <b>Why this module?</b><br>
          High coordination impact and low confidence indicate refactor priority. Evidence links remain readable at this density.
        </div>
      </div>
      <div class="section">
        <div class="label">Raw trace preview</div>
        <div class="trace" style="padding:${o.rawPad}px; line-height:${o.detailLine}px">{ "event": "context_inspection", "module": "vite:proxy/socket", "confidence": 0.45 }</div>
      </div>
      <div class="section">
        <div class="label">Decision signal</div>
        <div class="kv"><span>Best for</span><b>${o.best}</b><span>Risk</span><b>${o.risk}</b></div>
      </div>
    </article>
  `).join("");

  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyle()}</style></head><body><main class="board">
    <div class="top">
      <div><h1>Density & Spacing Decision Matrix</h1><div class="sub">Low-badge, table-first comparison. Each option repeats the same UI with measured token changes.</div></div>
      <div class="meta"><span>Typography<b>Technical Inspector</b></span><span>Color<b>High Clarity</b></span><span>Base unit<b>4px / 8px</b></span></div>
    </div>
    <section class="grid">${cards}</section>
    <section class="footer">
      <div class="panel"><div class="label">Spacing scale</div><div class="bars">${[4,8,12,16,24,32].map(v => `<div class="bar" style="height:${v*2}px"><span>${v}</span></div>`).join("")}</div></div>
      <div class="panel"><div class="label">What to choose by workflow</div><ul><li>Scanning many modules: Compact Scan or Split Density.</li><li>Daily default: Balanced Operations.</li><li>Audit and rationale reading: Evidence Expanded.</li></ul></div>
      <div class="panel"><div class="label">Selection question</div><ul><li>How many rows must be visible before scrolling?</li><li>Should detail use a different density than tables?</li><li>Where does mobile switch from table to stacked cards?</li></ul></div>
    </section>
  </main></body></html>`;
}

function styleHtml() {
  const cards = styleOptions.map((o, i) => `
    <article class="card">
      <div class="cardHead"><span class="num">${String(i + 1).padStart(2, "0")}</span><h2>${o.name}</h2><div class="intent">${o.intent}</div></div>
      <div class="section">
        <div class="label">Effect tokens</div>
        <div class="kv"><span>Border</span><b>${o.border}</b><span>Selected fill</span><b>${o.selected}</b><span>Selected line</span><b>${o.selectedBorder}</b><span>Focus</span><b>${o.focus}</b><span>Shadow</span><b>${o.shadow === "none" ? "none" : "restrained"}</b><span>Inset</span><b>${o.inset}</b></div>
      </div>
      <div class="section">
        <div class="label">Rows: default / hover / selected / active</div>
        <div class="table" style="border-color:${o.border}; box-shadow:${o.shadow}">
          ${["default", "hover", "selected", "active"].map((state, idx) => {
            const bg = state === "selected" ? o.selected : state === "hover" ? "#f8fafc" : state === "active" ? "#eef2ff" : "#fff";
            const border = state === "selected" ? `2px solid ${o.selectedBorder}` : "0";
            const rail = state === "selected" ? `<span style="position:absolute;left:0;top:0;bottom:0;width:3px;background:${o.selectedBorder}"></span>` : "";
            return `<div class="row" style="position:relative;height:38px;padding:0 12px;background:${bg};border:${border};grid-template-columns:70px 1.5fr .8fr .8fr .7fr"><span>${state}</span>${rail}<span class="code">vite:proxy /socket</span><span class="critical">Critical</span><span>45%</span><span>12%</span></div>`;
          }).join("")}
        </div>
      </div>
      <div class="section">
        <div class="label">Focus ring on functional control</div>
        <div class="btn" style="height:34px;width:max-content;border-color:${o.focus};box-shadow:0 0 0 3px ${o.focus}26">Filter modules</div>
      </div>
      <div class="section">
        <div class="label">Inline severity, no badge</div>
        <div style="display:grid;gap:8px;line-height:18px">
          <span><i class="dot" style="background:#dc2626"></i><b class="critical">Critical</b> High coordination impact detected</span>
          <span><i class="dot" style="background:#d97706"></i><b class="degraded">Degraded</b> Confidence below threshold</span>
          <span><i class="dot" style="background:#059669"></i><b class="sufficient">Sufficient</b> No immediate issue detected</span>
        </div>
      </div>
      <div class="section">
        <div class="label">Raw trace / evidence surface</div>
        <div class="trace" style="padding:12px;line-height:18px;background:${o.inset};border-color:${o.border};box-shadow:${o.shadow}">{ "event": "confidence_update", "threshold": 0.75, "score": 0.45 }</div>
      </div>
      <div class="section">
        <div class="label">Chart line style</div>
        <svg width="100%" height="70" viewBox="0 0 260 70" role="img" aria-label="sparkline sample"><polyline points="8,45 36,38 64,43 92,31 120,36 148,26 176,30 204,22 252,35" fill="none" stroke="#047857" stroke-width="${i === 2 ? 3 : 2}"/><g fill="#047857">${[8,36,64,92,120,148,176,204,252].map((x,idx)=>`<circle cx="${x}" cy="${[45,38,43,31,36,26,30,22,35][idx]}" r="${i===2?4:3}"/>`).join("")}</g></svg>
      </div>
      <div class="section">
        <div class="label">Decision signal</div>
        <div class="kv"><span>Best for</span><b>${o.intent}</b><span>Risk</span><b>${o.risk}</b><span>Row effect</span><b>${o.rowFx}</b></div>
      </div>
    </article>
  `).join("");

  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyle()}</style></head><body><main class="board">
    <div class="top">
      <div><h1>Style Effects Difference Matrix</h1><div class="sub">Same UI repeated. Only border, surface, selection, focus, inset, and shadow variables change.</div></div>
      <div class="meta"><span>Typography<b>Technical Inspector</b></span><span>Color<b>High Clarity</b></span><span>Badge policy<b>Low-badge</b></span></div>
    </div>
    <section class="grid">${cards}</section>
    <section class="footer">
      <div class="panel"><div class="label">Compare by looking at</div><ul><li>Can you see selected row in one glance?</li><li>Is focus visible without looking decorative?</li><li>Does evidence/code feel separate from the table?</li></ul></div>
      <div class="panel"><div class="label">Implementation tokens</div><ul><li>border.default / border.strong</li><li>surface.inset / surface.selected</li><li>focus.ring / row.selected.rail</li></ul></div>
      <div class="panel"><div class="label">Avoid</div><ul><li>Chip or pill status containers.</li><li>Heavy shadows across repeated panels.</li><li>Severity colors replacing interaction states.</li></ul></div>
    </section>
  </main></body></html>`;
}

function stateSequenceHtml() {
  const states = ["Default", "Hover", "Selected", "Focus", "Active", "Loading"];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyle()}
  .sequence { display:grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
  .frame { background:#fff; border:1px solid #dbe3ee; border-radius:12px; padding:14px; }
  .sample { height:54px; display:grid; grid-template-columns: 1fr auto auto; align-items:center; gap:14px; padding:0 12px; border:1px solid #e2e8f0; border-radius:8px; position:relative; }
  .frame:nth-child(2) .sample { background:#f8fafc; }
  .frame:nth-child(3) .sample { background:#eaf2ff; border:2px solid #2563eb; }
  .frame:nth-child(3) .sample::before { content:""; position:absolute; left:0; top:0; bottom:0; width:4px; background:#2563eb; }
  .frame:nth-child(4) .sample { box-shadow:0 0 0 3px rgba(37,99,235,.22); border-color:#2563eb; }
  .frame:nth-child(5) .sample { background:#eef2ff; transform: translateY(1px); }
  .skeleton { height:10px; border-radius:6px; background:#e2e8f0; }
  </style></head><body><main class="board" style="min-height:auto">
    <div class="top"><div><h1>Style Effects State Sequence</h1><div class="sub">Use this static sequence when a GIF is unavailable. It shows the same row moving through interaction states.</div></div><div class="meta"><span>Artifact<b>Static sequence strip</b></span><span>GIF fallback<b>Optional later</b></span></div></div>
    <section class="sequence">
      ${states.map((s, i) => `<div class="frame"><div class="label">${i + 1}. ${s}</div><div class="sample">${s === "Loading" ? `<div><div class="skeleton" style="width:120px"></div><div class="skeleton" style="width:80px;margin-top:8px"></div></div><div class="skeleton" style="width:44px"></div><div class="skeleton" style="width:34px"></div>` : `<div><b class="code">vite:proxy /socket</b><div style="color:#64748b;font-size:12px">row state example</div></div><span class="critical">Critical</span><span>45%</span>`}</div><ul><li>${["baseline surface","subtle background change","selected fill + left rail","visible focus ring","pressed surface","skeleton preserves rhythm"][i]}</li></ul></div>`).join("")}
    </section>
  </main></body></html>`;
}

function writeHtml(filePath, html) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, html);
}

async function renderPng(filePath, html, viewport, scale = 2) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.screenshot({ path: filePath, fullPage: true });
  await browser.close();
}

async function renderPdf(filePath, html, viewport) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.pdf({
    path: filePath,
    printBackground: true,
    width: `${viewport.width}px`,
    height: `${viewport.height}px`,
  });
  await browser.close();
}

(async () => {
  fs.mkdirSync(densityDir, { recursive: true });
  fs.mkdirSync(styleDir, { recursive: true });

  const density = densityHtml();
  const style = styleHtml();
  const sequence = stateSequenceHtml();
  const densityViewport = { width: 1816, height: 1220 };
  const styleViewport = { width: 1816, height: 1220 };
  const sequenceViewport = { width: 1816, height: 360 };

  writeHtml(path.join(densityDir, "density-spacing-options.html"), density);
  writeHtml(path.join(styleDir, "style-effects-options.html"), style);
  writeHtml(path.join(styleDir, "style-effects-state-sequence.html"), sequence);

  await renderPng(path.join(outDir, "density-spacing-decision-matrix.png"), density, densityViewport, 1);
  await renderPng(path.join(outDir, "style-effects-difference-matrix.png"), style, styleViewport, 1);
  await renderPng(path.join(outDir, "style-effects-state-sequence.png"), sequence, sequenceViewport, 1);

  await renderPng(path.join(densityDir, "density-spacing-options.png"), density, densityViewport, 2);

  await renderPng(path.join(styleDir, "style-effects-options.png"), style, styleViewport, 2);
  await renderPng(path.join(styleDir, "style-effects-state-sequence.png"), sequence, sequenceViewport, 2);

  if (shouldRenderPdf) {
    await renderPdf(path.join(densityDir, "density-spacing-options.pdf"), density, densityViewport);
    await renderPdf(path.join(styleDir, "style-effects-options.pdf"), style, styleViewport);
    await renderPdf(path.join(styleDir, "style-effects-state-sequence.pdf"), sequence, sequenceViewport);
  }
})();
