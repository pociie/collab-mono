const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");
const componentDir = path.join(outDir, "component-foundation");

const modules = [
  {
    rank: 1,
    module: "agent-runtime/context-inspection",
    status: "Critical",
    tone: "red",
    score: 45,
    fanIn: 18,
    fanOut: 42,
    instability: "0.72",
    cycle: "yes",
    hotspot: "high",
    tests: "3 / 12%",
    next: "Review context",
    row: "critical",
  },
  {
    rank: 2,
    module: "conversation/routing-observation",
    status: "Stale",
    tone: "amber",
    score: 68,
    fanIn: 9,
    fanOut: 23,
    instability: "0.54",
    cycle: "no",
    hotspot: "medium",
    tests: "8 / 31%",
    next: "Refresh route evidence",
    row: "stale",
  },
  {
    rank: 3,
    module: "workflow/quality-profile",
    status: "Selected",
    tone: "green",
    score: 82,
    fanIn: 11,
    fanOut: 16,
    instability: "0.38",
    cycle: "no",
    hotspot: "low",
    tests: "12 / 58%",
    next: "Continue review",
    row: "selected",
  },
];

const evidenceEvents = [
  {
    time: "09:42",
    status: "critical",
    tone: "red",
    title: "Confidence gate failed",
    evidence: "ExecutionConfidenceReport.score 0.45 < threshold 0.70",
    ref: "agent-runtime/context-inspection",
    action: "open trace",
  },
  {
    time: "09:44",
    status: "partial",
    tone: "amber",
    title: "Context inspection completed",
    evidence: "missingContext: route contract, approval policy",
    ref: "ContextInspectionReport",
    action: "request context",
  },
  {
    time: "09:45",
    status: "required",
    tone: "orange",
    title: "Routing observation requested context",
    evidence: "RoutingObservation.outcome: context_requested",
    ref: "conversation/routing-observation",
    action: "review route",
  },
  {
    time: "09:46",
    status: "blocked",
    tone: "red",
    title: "Approval gate opened",
    evidence: "CoordinationRequest.controlSurface: workspace approval",
    ref: "workspace approval panel",
    action: "review approval",
  },
  {
    time: "09:48",
    status: "at-risk",
    tone: "amber",
    title: "Static risk correlated",
    evidence: "fan-out 42, instability 0.72, test ratio 12%",
    ref: "module static analysis",
    action: "open module",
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
      --amber: #d97706;
      --orange: #ea580c;
      --red: #dc2626;
      --red-bg: #fff1f2;
      --amber-bg: #fff7ed;
      --orange-bg: #fff4ed;
      --green-bg: #edfdf6;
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
      min-height: 1800px;
      padding: 28px;
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      margin-bottom: 16px;
    }
    h1 {
      margin: 0;
      font-size: 28px;
      line-height: 1.15;
      letter-spacing: 0;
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
    .sub {
      max-width: 1040px;
      margin-top: 6px;
      color: var(--muted);
      line-height: 1.45;
    }
    .meta {
      display: grid;
      grid-auto-flow: column;
      gap: 18px;
      white-space: nowrap;
      color: #334155;
    }
    .meta b {
      display: block;
      color: var(--text);
      margin-top: 2px;
    }
    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 14px;
      padding: 8px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
    }
    .tab {
      height: 32px;
      display: inline-flex;
      align-items: center;
      padding: 0 12px;
      border: 1px solid var(--soft-border);
      border-radius: 7px;
      background: #fff;
      color: var(--text);
      font-weight: 760;
      font-size: 12px;
      text-decoration: none;
    }
    .tab.active {
      border-color: var(--focus);
      background: var(--selected);
      color: #1d4ed8;
      box-shadow: inset 3px 0 0 var(--selected-line);
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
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
    .small {
      color: var(--muted);
      font-size: 12px;
      line-height: 1.4;
    }
    .grid2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      align-items: start;
    }
    .grid3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      align-items: start;
    }
    .grid4 {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    .stack {
      display: grid;
      gap: 14px;
    }
    .component {
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      overflow: hidden;
    }
    .componentHead {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 12px;
      align-items: start;
      padding: 14px 16px;
      border-bottom: 1px solid var(--soft-border);
      background: #fbfdff;
    }
    .componentBody {
      padding: 16px;
    }
    .handleList {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .handle,
    .control {
      display: inline-flex;
      align-items: center;
      min-height: 26px;
      padding: 0 8px;
      border: 1px solid #dbe3ee;
      border-radius: 6px;
      background: #fff;
      font-size: 11px;
      font-weight: 760;
      color: #334155;
    }
    .control.primary {
      border-color: var(--focus);
      background: var(--focus);
      color: #fff;
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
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
    .code {
      font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      font-size: 12px;
    }
    .metricGrid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    .metric {
      min-height: 92px;
      padding: 12px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .metric.critical {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .metric.warning {
      background: var(--amber-bg);
      box-shadow: inset 3px 0 0 var(--amber);
    }
    .value {
      margin-top: 4px;
      font-size: 24px;
      font-weight: 800;
      line-height: 1.1;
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
      grid-template-columns: 36px 1.65fr .75fr .65fr .75fr .85fr .8fr;
      align-items: center;
      gap: 10px;
      padding: 0 14px;
      border-top: 1px solid #edf2f7;
      font-size: 12px;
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
    .row.critical {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .row.stale {
      background: var(--amber-bg);
      box-shadow: inset 3px 0 0 var(--amber);
    }
    .row.selected {
      background: var(--selected);
      box-shadow: inset 3px 0 0 var(--selected-line);
    }
    .split {
      display: grid;
      grid-template-columns: 1.2fr .8fr;
      gap: 12px;
    }
    .miniPanel,
    .detail,
    .trace,
    .recommendation {
      padding: 14px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .detail {
      background: var(--selected);
      border-color: var(--border);
      line-height: 20px;
    }
    .trace {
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
      display: grid;
      grid-template-columns: 64px 112px 1fr 150px 96px;
      gap: 10px;
      align-items: start;
      min-height: 62px;
      padding: 10px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .event.red {
      background: var(--red-bg);
      box-shadow: inset 3px 0 0 var(--red);
    }
    .event.amber {
      background: var(--amber-bg);
      box-shadow: inset 3px 0 0 var(--amber);
    }
    .event.orange {
      background: var(--orange-bg);
      box-shadow: inset 3px 0 0 var(--orange);
    }
    .chart {
      min-height: 214px;
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 10px;
      align-items: end;
      padding: 14px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .barWrap {
      display: grid;
      gap: 6px;
      align-items: end;
      height: 170px;
    }
    .bar {
      border: 1px solid #bfdbfe;
      border-radius: 6px 6px 0 0;
      background: #dbeafe;
      min-height: 28px;
      position: relative;
    }
    .bar.risk {
      border-color: #fecaca;
      background: #fee2e2;
    }
    .refList {
      display: grid;
      gap: 8px;
    }
    .ref {
      display: grid;
      grid-template-columns: 120px 1fr auto;
      gap: 10px;
      align-items: center;
      min-height: 36px;
      padding: 8px 10px;
      border: 1px solid var(--soft-border);
      border-radius: 7px;
      background: #fff;
    }
    .queue {
      display: grid;
      gap: 10px;
    }
    .recommendation {
      background: #fbfdff;
    }
    .recommendation.primaryRec {
      background: var(--selected);
      box-shadow: inset 3px 0 0 var(--selected-line);
    }
    .kv {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6px 12px;
      color: #334155;
      font-size: 12px;
    }
    .kv b {
      color: var(--text);
      text-align: right;
    }
    .sampleScreens {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .screenMap {
      padding: 14px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .screenRow {
      display: grid;
      grid-template-columns: 120px 1fr;
      gap: 10px;
      min-height: 34px;
      align-items: center;
      padding: 8px 10px;
      border: 1px solid #edf2f7;
      border-radius: 7px;
      background: #fff;
      margin-top: 8px;
    }
    .tuningGrid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    .tuning {
      min-height: 112px;
      padding: 12px;
      border: 1px solid var(--soft-border);
      border-radius: 8px;
      background: #fbfdff;
    }
    .scale {
      height: 8px;
      border-radius: 999px;
      background: #e2e8f0;
      margin-top: 12px;
      position: relative;
    }
    .scale::after {
      content: "";
      position: absolute;
      left: 48%;
      top: -4px;
      width: 16px;
      height: 16px;
      border-radius: 999px;
      background: var(--focus);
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

function component(title, usedIn, purpose, handles, body) {
  return `
    <article class="component">
      <div class="componentHead">
        <div>
          <h3>${title}</h3>
          <div class="small">${purpose}</div>
          <div class="handleList">${handles.map((h) => `<span class="handle">${h}</span>`).join("")}</div>
        </div>
        <span class="handle">${usedIn}</span>
      </div>
      <div class="componentBody">${body}</div>
    </article>
  `;
}

function runtimeDecisionStrip() {
  return component(
    "RuntimeDecisionStrip",
    "Synth E1 top layer",
    "Compress execution trust into a first five-second decision.",
    ["strip density", "severity balance", "metric wording"],
    `
      <div class="metricGrid">
        <div class="metric critical">
          <div class="small">Execution confidence</div>
          <div class="value red">0.45</div>
          <div>${status("blocked", "red")} <span class="small">threshold 0.70</span></div>
        </div>
        <div class="metric warning">
          <div class="small">Context health</div>
          <div class="value amber">partial</div>
          <div class="small">route contract, approval policy missing</div>
        </div>
        <div class="metric">
          <div class="small">Coordination</div>
          <div class="value orange">required</div>
          <div>${status("approval gate", "orange")}</div>
        </div>
        <div class="metric">
          <div class="small">Trace freshness</div>
          <div class="value green">live</div>
          <div class="small">manifest snapshot current</div>
        </div>
      </div>
    `
  );
}

function modulePriorityTable() {
  const rows = modules.map((m) => `
    <div class="row ${m.row}">
      <span>${m.rank}</span>
      <span class="code">${m.module}</span>
      <span>${status(m.status, m.tone)}</span>
      <span>${m.score}</span>
      <span>${m.fanIn}/${m.fanOut}</span>
      <span>${m.tests}</span>
      <span>${m.next}</span>
    </div>
  `).join("");

  return component(
    "ModulePriorityTable",
    "Synth E1 primary work surface",
    "Shows refactor priority from runtime and static evidence.",
    ["row hierarchy", "column density", "rail strength"],
    `
      <div class="controls" style="margin-bottom:10px">
        <span class="control">All modules</span>
        <span class="control">At risk</span>
        <span class="control">Missing context</span>
        <span class="small">24 results, sorted by priority</span>
      </div>
      <div class="table">
        <div class="row"><span>Rank</span><span>Module</span><span>Status</span><span>Score</span><span>Fan</span><span>Tests</span><span>Next</span></div>
        ${rows}
      </div>
    `
  );
}

function runtimeStaticCorrelationPanel() {
  return component(
    "RuntimeStaticCorrelationPanel",
    "Synth E1 support layer",
    "Connects runtime confidence failures to static module risk.",
    ["chart restraint", "label clarity", "evidence link visibility"],
    `
      <div class="split">
        <div class="chart">
          ${[82, 48, 122, 70, 96, 38].map((h, i) => `
            <div class="barWrap">
              <div class="bar ${i === 2 ? "risk" : ""}" style="height:${h}px"></div>
              <div class="small">M${i + 1}</div>
            </div>
          `).join("")}
        </div>
        <div class="miniPanel">
          <h3>Correlation note</h3>
          <div class="small">Critical runtime confidence overlaps with high fan-out and low test ratio.</div>
          <div style="height:12px"></div>
          <div class="kv">
            <span>Runtime risk</span><b class="red">high</b>
            <span>Static risk</span><b class="amber">at-risk</b>
            <span>Evidence</span><b>5 linked refs</b>
          </div>
        </div>
      </div>
    `
  );
}

function architectureSignalSummary() {
  return component(
    "ArchitectureSignalSummary",
    "Synth E1 support layer",
    "Summarizes static structure quality without hiding runtime diagnosis.",
    ["metric density", "severity restraint", "threshold copy"],
    `
      <div class="grid4">
        <div class="miniPanel"><div class="small">Cycles</div><div class="value red">3</div><div>${status("critical", "red")}</div></div>
        <div class="miniPanel"><div class="small">Hotspots</div><div class="value amber">7</div><div>${status("at-risk", "amber")}</div></div>
        <div class="miniPanel"><div class="small">Wrappers</div><div class="value">2</div><div class="small">compatibility</div></div>
        <div class="miniPanel"><div class="small">Layer files</div><div class="value">9/14/21</div><div class="small">domain/app/adapter</div></div>
      </div>
    `
  );
}

function selectedModuleDetail() {
  return component(
    "SelectedModuleDetail",
    "Synth E2 header",
    "Explains selected module risk, evidence, and next action.",
    ["detail density", "evidence readability", "action prominence"],
    `
      <div class="detail">
        <h3>agent-runtime/context-inspection</h3>
        <div>${status("critical", "red")} <span class="small">module score 45, fan-out 42, instability 0.72</span></div>
        <div style="height:10px"></div>
        <div>Missing route contract and unresolved approval policy created a blocked confidence decision. Static analysis shows high fan-out and low test ratio, making the context-inspection path the top refactor candidate.</div>
        <div style="height:12px"></div>
        <div class="controls">
          <span class="control primary">Request context</span>
          <span class="control">Open source refs</span>
          <span class="control">Open trace</span>
        </div>
      </div>
    `
  );
}

function contextPanels() {
  return component(
    "ContextInspectionPanel + ContextSufficiencyPanel",
    "Synth E2 evidence",
    "Shows missing context, budget pressure, sufficiency verdict, and reviewed sources.",
    ["grouping", "budget display", "rationale length"],
    `
      <div class="grid2">
        <div class="miniPanel">
          <h3>ContextInspectionReport</h3>
          <div class="kv">
            <span>Status</span><b class="amber">partial</b>
            <span>Missing</span><b>route contract, test evidence</b>
            <span>Risky</span><b>stale manifest snapshot</b>
            <span>Budget</span><b class="amber">sourceRefs 82%</b>
          </div>
        </div>
        <div class="miniPanel">
          <h3>ContextSufficiencyVerdict</h3>
          <div>${status("insufficient", "red")}</div>
          <div class="small" style="margin-top:8px">Execution confidence is below threshold and required approval is unresolved.</div>
          <div class="handleList"><span class="handle">run trace</span><span class="handle">manifest snapshot</span><span class="handle">workflow profile</span></div>
        </div>
      </div>
    `
  );
}

function confidenceDecisionPanel() {
  return component(
    "ConfidenceDecisionPanel",
    "Synth E1/E2 trust decision",
    "Explains score, threshold, missing context, risks, agents, and approvals.",
    ["threshold display", "risk list", "approval clarity"],
    `
      <div class="split">
        <div class="miniPanel">
          <div class="small">Score / threshold</div>
          <div class="value red">0.45 / 0.70</div>
          <div>${status("decision: blocked", "red")}</div>
        </div>
        <div class="miniPanel">
          <div class="kv">
            <span>Missing context</span><b>route contract, approval policy</b>
            <span>Risks</span><b>context insufficient</b>
            <span>Agents</span><b>context-reviewer, boundary-reviewer</b>
            <span>Approval</span><b class="orange">workspace write</b>
          </div>
        </div>
      </div>
    `
  );
}

function evidenceTimeline() {
  return component(
    "EvidenceTimeline",
    "Synth E2 evidence stream",
    "Combines runtime events, context review, coordination, and static analysis evidence.",
    ["event row density", "marker prominence", "time column width", "evidence note length", "source reference visibility"],
    `
      <div class="controls" style="margin-bottom:10px">
        <span class="control">runtime</span>
        <span class="control">context</span>
        <span class="control">static</span>
        <span class="control">coordination</span>
      </div>
      <div class="timeline">
        ${evidenceEvents.map((event) => `
          <div class="event ${event.tone}">
            <span class="code">${event.time}</span>
            <span>${status(event.status, event.tone)}</span>
            <div><b>${event.title}</b><div class="small">${event.evidence}</div></div>
            <span class="code">${event.ref}</span>
            <span class="control">${event.action}</span>
          </div>
        `).join("")}
      </div>
    `
  );
}

function recommendationQueue() {
  return component(
    "RecommendationQueue + RecommendationCard",
    "Synth E1/E2 action layer",
    "Turns runtime/static diagnosis into ranked actions.",
    ["queue density", "impact display", "evidence links", "button prominence"],
    `
      <div class="queue">
        <div class="recommendation primaryRec">
          <div class="split">
            <div>
              <h3>Split context budget policy from inspection report assembly</h3>
              <div class="small">target: <span class="code">agent-runtime/context-inspection</span></div>
              <div style="height:8px"></div>
              <div>Runtime confidence and context budget warnings correlate with high fan-out and low test ratio.</div>
            </div>
            <div class="kv">
              <span>Impact</span><b class="red">high</b>
              <span>Effort</span><b>medium</b>
              <span>Confidence</span><b>0.76</b>
              <span>Approval</span><b class="orange">architecture boundary</b>
            </div>
          </div>
          <div class="handleList"><span class="handle">ExecutionConfidenceReport</span><span class="handle">ContextInspectionReport</span><span class="handle">static analysis</span><span class="control primary">Open recommendation</span></div>
        </div>
        <div class="recommendation">
          <b>Move approval policy references into coordination request panel.</b>
          <div class="small">Reduces misplaced context and clarifies control surface ownership.</div>
        </div>
      </div>
    `
  );
}

function coordinationAndAgentPanels() {
  return component(
    "CoordinationRequestPanel + AgentRecommendationPanel",
    "Synth E2 action review",
    "Shows approval gate, control surface, proposed agent change, evidence, and confidence.",
    ["required-action emphasis", "control surface clarity", "evidence emphasis"],
    `
      <div class="grid2">
        <div class="miniPanel">
          <h3>CoordinationRequest</h3>
          <div class="kv">
            <span>Kind</span><b>approval_gate</b>
            <span>Status</span><b class="orange">required</b>
            <span>Action</span><b>review workspace write approval</b>
            <span>Control surface</span><b>workspace approval panel</b>
            <span>Responses</span><b>pending reviewer response</b>
          </div>
          <div style="height:10px"></div>
          <span class="control primary">Review approval</span>
        </div>
        <div class="miniPanel">
          <h3>AgentConfigurationRecommendation</h3>
          <div class="kv">
            <span>Target</span><b>context-reviewer</b>
            <span>Change</span><b>require route contract evidence</b>
            <span>Confidence</span><b>0.76</b>
            <span>Evidence</span><b>3 refs</b>
          </div>
          <div style="height:10px"></div>
          <span class="control">Open evidence</span>
        </div>
      </div>
    `
  );
}

function rawTraceDrawer() {
  return component(
    "RawTraceDrawer",
    "Synth E2 progressive disclosure",
    "Shows JSON/log detail without making raw trace the main canvas.",
    ["monospace density", "inset depth", "copy action", "source refs"],
    `
      <div class="split">
        <div class="trace">{
  "event": "confidence_gate_failed",
  "score": 0.45,
  "threshold": 0.70,
  "decision": "blocked",
  "missingContext": ["route contract", "approval policy"],
  "requiredApprovals": ["workspace write approval"]
}</div>
        <div class="refList">
          <div class="ref"><span>trace</span><span class="code">runTraceEvent#184</span><span class="control">open</span></div>
          <div class="ref"><span>source</span><span class="code">context-inspection.ts</span><span class="control">open</span></div>
          <div class="ref"><span>policy</span><span class="code">approval-gate.md</span><span class="control">open</span></div>
        </div>
      </div>
    `
  );
}

function feedbackStates() {
  return component(
    "Feedback And Recovery States",
    "All screens",
    "Keeps loading, empty, stale, disconnected, and error states useful without decoration.",
    ["copy clarity", "layout rhythm", "recovery action"],
    `
      <div class="grid4">
        <div class="miniPanel"><h3>LoadingState</h3><div class="small">Skeleton preserves row and panel size.</div></div>
        <div class="miniPanel"><h3>EmptyState</h3><div class="small">No matching runtime events. Adjust filters or refresh the manifest snapshot.</div></div>
        <div class="miniPanel"><h3>StaleDataNotice</h3><div>${status("stale", "amber")}</div><div class="small">Freshness issue, not runtime failure.</div></div>
        <div class="miniPanel"><h3>DisconnectedState</h3><div>${status("disconnected", "red")}</div><div class="small">Source unavailable, not module quality failure.</div></div>
      </div>
    `
  );
}

function targetScreens() {
  return `
    <section class="panel" id="target-screens">
      <div class="section">
        <div class="label">Target screen mapping</div>
        <div class="sampleScreens">
          <div class="screenMap">
            <h3>Main Overview / Synth E1</h3>
            <div class="small">Runtime trust first, module refactor priority second.</div>
            <div class="screenRow"><b>Top</b><span>GlobalCommandBar, RuntimeDecisionStrip</span></div>
            <div class="screenRow"><b>Primary</b><span>ModulePriorityTable, RuntimeStaticCorrelationPanel</span></div>
            <div class="screenRow"><b>Support</b><span>ArchitectureSignalSummary, RecommendationQueue</span></div>
          </div>
          <div class="screenMap">
            <h3>Investigation Workbench / Synth E2</h3>
            <div class="small">Evidence-first selected module and action review.</div>
            <div class="screenRow"><b>Header</b><span>SelectedModuleDetail, ConfidenceDecisionPanel</span></div>
            <div class="screenRow"><b>Evidence</b><span>ContextInspectionPanel, EvidenceTimeline</span></div>
            <div class="screenRow"><b>Action</b><span>RecommendationCard, RawTraceDrawer</span></div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function tuningSurface() {
  const items = [
    ["Timeline Density", "event row height, time column width, evidence note length"],
    ["Row Treatment", "rail strength, selected fill, critical surface"],
    ["Trust Strip", "metric wording, status emphasis, warning balance"],
    ["Table Scan", "column density, score visibility, action clarity"],
    ["Trace Tone", "inset depth, monospace density, source refs"],
    ["Recommendation Action", "button prominence, impact/effort rhythm"],
    ["Chart Restraint", "axis labels, evidence links, visual quietness"],
    ["Recovery Clarity", "stale/disconnected/error copy and action"],
  ];

  return `
    <section class="panel" id="tuning">
      <div class="section">
        <div class="label">Tuning surface for vibe-coding</div>
        <div class="tuningGrid">
          ${items.map(([name, desc]) => `
            <div class="tuning">
              <h3>${name}</h3>
              <div class="small">${desc}</div>
              <div class="scale"></div>
            </div>
          `).join("")}
        </div>
      </div>
    </section>
  `;
}

function workbenchHtml() {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Component Workbench</title>
  <style>${baseStyle()}</style>
</head>
<body>
  <main class="board">
    <div class="top">
      <div>
        <h1>Component Workbench</h1>
        <div class="sub">Living component surface for Option E / Synth E1 / Synth E2. Level 1 components are rendered as realistic UI samples with runtime, context, static, coordination, recommendation, and trace data so they can be adjusted through vibe-coding.</div>
      </div>
      <div class="meta">
        <span>Direction<b>Option E</b></span>
        <span>Main view<b>Synth E1</b></span>
        <span>Workbench<b>Synth E2</b></span>
        <span>Status<b>Row Treatment</b></span>
      </div>
    </div>
    <nav class="tabs" aria-label="Workbench sections">
      <a class="tab active" href="#target-screens">Target Screens</a>
      <a class="tab" href="#runtime">Runtime</a>
      <a class="tab" href="#refactor">Refactor</a>
      <a class="tab" href="#evidence">Evidence</a>
      <a class="tab" href="#actions">Actions</a>
      <a class="tab" href="#tuning">Tuning</a>
    </nav>
    ${targetScreens()}
    <div style="height:14px"></div>
    <section class="grid2" id="runtime">
      ${runtimeDecisionStrip()}
      ${confidenceDecisionPanel()}
    </section>
    <div style="height:14px"></div>
    <section class="grid2" id="refactor">
      ${modulePriorityTable()}
      <div class="stack">
        ${runtimeStaticCorrelationPanel()}
        ${architectureSignalSummary()}
      </div>
    </section>
    <div style="height:14px"></div>
    <section class="grid2" id="evidence">
      <div class="stack">
        ${selectedModuleDetail()}
        ${contextPanels()}
      </div>
      <div class="stack">
        ${evidenceTimeline()}
        ${rawTraceDrawer()}
      </div>
    </section>
    <div style="height:14px"></div>
    <section class="grid2" id="actions">
      ${recommendationQueue()}
      <div class="stack">
        ${coordinationAndAgentPanels()}
        ${feedbackStates()}
      </div>
    </section>
    <div style="height:14px"></div>
    ${tuningSurface()}
  </main>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(componentDir, { recursive: true });

  const htmlPath = path.join(componentDir, "component-workbench.html");
  const pngPath = path.join(componentDir, "component-workbench.png");

  fs.writeFileSync(htmlPath, workbenchHtml());

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1760, height: 1600 },
    deviceScaleFactor: 2,
  });

  await page.goto(`file://${htmlPath}`);
  await page.screenshot({ path: pngPath, fullPage: true });

  await browser.close();
  console.log(`Rendered component workbench in ${componentDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
