const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");
const { Server } = require("socket.io");

const root = process.cwd();
const appDir = path.join(root, "apps/web/agent-runtime-observer");
const outputDir = path.join(root, "resources/plan/observer/visual-design-loop/07-browser-review");
const refactorReportPath = path.join(root, "apps/web/metrix-observer/public/metrics/refactor-coupling-report.json");
const port = Number(process.env.AGENT_RUNTIME_OBSERVER_PORT || 5181);
const socketPort = Number(process.env.AGENT_RUNTIME_OBSERVER_SOCKET_PORT || 5291);
const url = `http://127.0.0.1:${port}/`;
const socketUrl = `http://127.0.0.1:${socketPort}/chat`;

const fixture = {
  traces: [
    {
      id: "trace-context-inspection-1",
      runId: "run-option-e-validation",
      ts: Date.now() - 260000,
      type: "context_inspection",
      status: "failed",
      summary: "Context inspection found risky runtime scope for apps/web/agent-runtime-observer/src/runtime-gateway.ts",
      detail: {
        status: "needs_review",
        missingContext: [{ code: "missing-runtime-fixture", message: "Socket gateway event fixture is not attached." }],
        riskyContext: [{ code: "broad-adapter-scope", message: "Adapter and runtime concerns are mixed in one module." }],
        misplacedContext: [{ code: "ui-runtime-coupling", message: "Runtime socket state is referenced from the UI surface." }],
        budget: { usedByKind: { source: 4, trace: 8, static: 6 }, exceededKinds: ["trace"] },
        recommendations: ["Attach runtime event fixture before generating refactor task."],
      },
    },
    {
      id: "trace-context-sufficiency-1",
      runId: "run-option-e-validation",
      ts: Date.now() - 220000,
      type: "context_sufficiency",
      status: "failed",
      summary: "Context sufficiency verdict is insufficient for runtime gateway refactor.",
      detail: { status: "insufficient", missingContextCandidates: ["runtime gateway contract"], reviewed: true },
    },
    {
      id: "trace-confidence-1",
      runId: "run-option-e-validation",
      ts: Date.now() - 180000,
      type: "confidence",
      status: "failed",
      summary: "Execution confidence below threshold for runtime-gateway refactor.",
      detail: {
        score: 0.42,
        threshold: 0.75,
        decision: "request_context",
        missingContext: ["runtime gateway test fixture"],
        risks: ["low test ratio", "coordination blocker"],
        recommendedAgents: ["static-analysis", "test-writer"],
        requiredApprovals: ["Approve gateway boundary change"],
      },
    },
    {
      id: "trace-routing-1",
      runId: "run-option-e-validation",
      ts: Date.now() - 140000,
      type: "routing_decision",
      status: "running",
      summary: "Routing selected static-analysis and test-writer agents.",
      detail: {
        contract: {
          routeKind: "multi_agent",
          topology: "fanout_review",
          selectedAgentIds: ["static-analysis", "test-writer"],
          trace: { confidence: 0.68 },
        },
        policyAdjustmentCount: 2,
        outcome: "context_requested",
      },
    },
    {
      id: "trace-evidence-runtime-gateway",
      runId: "run-option-e-validation",
      ts: Date.now() - 70000,
      type: "verification",
      status: "failed",
      summary: "apps/web/agent-runtime-observer/src/runtime-gateway.ts has low characterization coverage.",
      detail: { evidenceRefs: ["module-runtime-gateway"], moduleId: "runtime-gateway" },
    },
  ],
  manifestSnapshots: [
    {
      id: "manifest-option-e-validation",
      runId: "run-option-e-validation",
      providerId: "openai",
      model: "gpt-5-codex",
      toolPolicy: "browser-validation-only",
      skills: [{ name: "frontend-design-review-gate", source: "resources/skills/design" }],
    },
  ],
  coordinationRequests: [
    {
      id: "coord-runtime-gateway",
      kind: "context_request",
      status: "open",
      title: "Runtime gateway boundary approval",
      summary: "Need owner confirmation before moving socket adapter responsibilities.",
      recommendedAction: "Review adapter split proposal",
      responses: [],
      createdAt: Date.now() - 300000,
      updatedAt: Date.now() - 120000,
    },
  ],
  staticModules: [
    {
      id: "runtime-gateway",
      name: "runtime-gateway",
      path: "apps/web/agent-runtime-observer/src/runtime-gateway.ts",
      fanIn: 14,
      fanOut: 21,
      instability: 0.82,
      hasCycle: true,
      hotspot: 7,
      testFileCount: 1,
      testRatio: 0.18,
      fitnessStatus: "critical",
      compatibilityWrapperCount: 3,
      deprecatedAliasCount: 2,
      domainFileCount: 2,
      applicationFileCount: 5,
      adapterFileCount: 11,
    },
    {
      id: "observer-model",
      name: "observer-model",
      path: "apps/web/agent-runtime-observer/src/observerModel.ts",
      fanIn: 8,
      fanOut: 10,
      instability: 0.48,
      hasCycle: false,
      hotspot: 4,
      testFileCount: 3,
      testRatio: 0.44,
      fitnessStatus: "watch",
      compatibilityWrapperCount: 1,
      deprecatedAliasCount: 0,
      domainFileCount: 9,
      applicationFileCount: 7,
      adapterFileCount: 3,
    },
    {
      id: "component-surface",
      name: "component-surface",
      path: "apps/web/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx",
      fanIn: 5,
      fanOut: 8,
      instability: 0.36,
      hasCycle: false,
      hotspot: 3,
      testFileCount: 4,
      testRatio: 0.72,
      fitnessStatus: "healthy",
      compatibilityWrapperCount: 0,
      deprecatedAliasCount: 0,
      domainFileCount: 1,
      applicationFileCount: 8,
      adapterFileCount: 2,
    },
  ],
  qualityProfiles: [
    {
      urgentSignals: [
        { metricId: "workflow.low_confidence_ratio", status: "warn", currentValue: 0.36, threshold: "< 0.20", trend: "rising" },
        { metricId: "workflow.evidence_missing_refs_ratio", status: "fail", currentValue: 0.58, threshold: "< 0.30", trend: "rising" },
      ],
      pendingProposals: [
        {
          id: "proposal-runtime-gateway-tests",
          targetKind: "characterization-test",
          rationale: "Add gateway fixture coverage before refactoring the socket adapter boundary.",
          confidence: 82,
        },
      ],
    },
  ],
};

const pass = (name, details = {}) => ({ name, status: "pass", details });
const fail = (name, details = {}) => ({ name, status: "fail", details });

function liveTrace(overrides = {}) {
  return {
    id: `live-trace-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    runId: "live-run-validation",
    ts: Date.now(),
    type: "confidence",
    status: "failed",
    summary: "Live socket confidence event below threshold for live-socket-adapter.",
    detail: {
      score: 0.38,
      threshold: 0.75,
      decision: "request_context",
      missingContext: ["live socket event contract"],
      risks: ["live gateway not fully verified"],
      recommendedAgents: ["runtime-contract-review"],
      requiredApprovals: ["Approve live socket adapter contract"],
    },
    ...overrides,
  };
}

function liveSnapshot() {
  return {
    now: new Date().toISOString(),
    activeOrchestratorRuns: [
      {
        id: "live-orchestrator-run",
        requestRefId: "live-request",
        userInstruction: "Validate populated run snapshot rendering for Agent Runtime Observer.",
        status: "running",
        contextRefs: [],
        subAgentRunIds: ["live-sub-agent-run"],
        createdAt: Date.now() - 45000,
        startedAt: Date.now() - 42000,
        boundFlowIds: ["observer-validation-flow"],
      },
    ],
    activeSubAgentRuns: [
      {
        id: "live-sub-agent-run",
        orchestratorRunId: "live-orchestrator-run",
        label: "Observer contract validation",
        purpose: "Verify run status arrays become visible evidence in the observer.",
        instruction: "Inspect populated RunStatusSnapshot and live run update events.",
        status: "running",
        contextRefs: [],
        providerId: "openai",
        model: "gpt-5-codex-live",
        flowId: "observer-validation-flow",
        createdAt: Date.now() - 40000,
        startedAt: Date.now() - 39000,
      },
    ],
    recentCompletedOrchestratorRuns: [],
    recentCompletedSubAgentRuns: [],
    recentFailedRuns: [],
    tracesByRunId: {
      "live-run-validation": [
        liveTrace({
          id: "live-context-inspection",
          type: "context_inspection",
          summary: "Live context inspection found missing adapter evidence for live-socket-adapter.",
          detail: {
            status: "live_needs_review",
            missingContext: [{ code: "live-contract", message: "Live socket namespace contract needs verification." }],
            riskyContext: [],
            misplacedContext: [],
            budget: { usedByKind: { live: 3, trace: 2 }, exceededKinds: [] },
            recommendations: ["Keep live socket validation in the browser review gate."],
          },
        }),
        liveTrace({ id: "live-confidence", type: "confidence" }),
      ],
    },
    manifestsById: {
      "live-manifest": {
        id: "live-manifest",
        runId: "live-run-validation",
        providerId: "openai",
        model: "gpt-5-codex-live",
        toolPolicy: "live-socket-validation",
      },
    },
    activeCoordinations: [
      {
        id: "live-coordination",
        orchestratorRunId: "live-run-validation",
        subAgentRunIds: [],
        requestRefId: "live-request",
        kind: "context_request",
        status: "open",
        title: "Live socket adapter contract",
        summary: "Validate that /chat namespace emits runtime events consumed by the observer.",
        requiredDecision: "user",
        proposals: [],
        responses: [],
        recommendedAction: "review",
        createdAt: Date.now() - 30000,
        updatedAt: Date.now() - 10000,
      },
    ],
    recentResolvedCoordinations: [],
    activeNegotiationSessions: [],
    recentResolvedNegotiationSessions: [],
    quality: {
      profiles: [
        {
          urgentSignals: [
            { metricId: "workflow.context_budget_warning_rate", status: "warn", currentValue: 0.2, threshold: "< 0.10", trend: "rising" },
          ],
          pendingProposals: [
            {
              id: "live-proposal",
              targetKind: "live-socket-contract-test",
              rationale: "Keep a live socket namespace contract check in Phase 9.",
              confidence: 78,
            },
          ],
        },
      ],
    },
    staticModules: [
      {
        id: "live-socket-adapter",
        name: "live-socket-adapter",
        path: "apps/web/agent-runtime-observer/src/live-socket-adapter.ts",
        fanIn: 7,
        fanOut: 16,
        instability: 0.67,
        hasCycle: false,
        hotspot: 5,
        testFileCount: 1,
        testRatio: 0.22,
        fitnessStatus: "live-contract-risk",
        compatibilityWrapperCount: 2,
        deprecatedAliasCount: 0,
        domainFileCount: 2,
        applicationFileCount: 4,
        adapterFileCount: 8,
      },
    ],
  };
}

async function createLiveGateway() {
  const io = new Server(socketPort, { cors: { origin: "*" } });
  const namespace = io.of("/chat");
  const sockets = new Set();
  const stats = {
    connections: 0,
    requestRunStatus: 0,
    emittedTrace: 0,
    emittedManifest: 0,
    emittedCoordination: 0,
    emittedApproval: 0,
  };
  namespace.on("connection", (socket) => {
    sockets.add(socket);
    stats.connections += 1;
    socket.emit("connected", { socketId: socket.id });
    socket.on("disconnect", () => {
      sockets.delete(socket);
    });
    socket.on("request_run_status", () => {
      stats.requestRunStatus += 1;
      socket.emit("run_status_snapshot", { snapshot: liveSnapshot() });
      setTimeout(() => {
        socket.emit("runtime_manifest_snapshot", {
          manifest: {
            id: "live-manifest-push",
            runId: "live-run-validation",
            providerId: "openai",
            model: "gpt-5-codex-push",
            toolPolicy: "live-pushed-manifest",
          },
        });
        stats.emittedManifest += 1;
        socket.emit("orchestrator_run_started", {
          run: {
            id: "live-orchestrator-run-pushed",
            requestRefId: "live-request-pushed",
            userInstruction: "Pushed orchestrator run update for observer validation.",
            status: "running",
            contextRefs: [],
            subAgentRunIds: ["live-sub-agent-run-pushed"],
            createdAt: Date.now() - 5000,
            startedAt: Date.now() - 4000,
          },
        });
        socket.emit("sub_agent_run_started", {
          run: {
            id: "live-sub-agent-run-pushed",
            orchestratorRunId: "live-orchestrator-run-pushed",
            label: "Pushed observer sub-agent",
            purpose: "Validate direct sub_agent_run_started handling.",
            instruction: "Confirm pushed run update appears as evidence.",
            status: "running",
            contextRefs: [],
            providerId: "openai",
            model: "gpt-5-codex-push",
            createdAt: Date.now() - 3500,
            startedAt: Date.now() - 3000,
          },
        });
        socket.emit("run_trace_event", {
          event: liveTrace({
            id: "live-pushed-evidence",
            type: "verification",
            summary: "live-socket-adapter emitted a pushed verification event.",
            detail: { evidenceRefs: ["live-socket-adapter"], moduleId: "live-socket-adapter" },
          }),
        });
        stats.emittedTrace += 1;
        socket.emit("coordination_requested", {
          coordination: {
            id: "live-coordination-pushed",
            orchestratorRunId: "live-run-validation",
            subAgentRunIds: [],
            requestRefId: "live-request-pushed",
            kind: "context_request",
            status: "open",
            title: "Pushed live coordination",
            summary: "Observer received coordination_requested from fake gateway.",
            requiredDecision: "user",
            proposals: [],
            responses: [],
            recommendedAction: "review",
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        });
        stats.emittedCoordination += 1;
        socket.emit("approval_requested", {
          approval: {
            id: "live-approval",
            title: "Approve live observer validation",
            summary: "Fake gateway approval request for app validation.",
            status: "pending",
            requestedAt: Date.now(),
          },
        });
        stats.emittedApproval += 1;
      }, 100);
    });
  });
  return {
    stats,
    disconnectAll: () => {
      for (const socket of sockets) {
        socket.disconnect(true);
      }
    },
    close: () => new Promise((resolve) => io.close(resolve)),
  };
}

function waitForHttp(target, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const request = http.get(target, (response) => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });
      request.on("error", retry);
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Timed out waiting for ${target}`));
        return;
      }
      setTimeout(attempt, 250);
    };
    attempt();
  });
}

async function importFixture(page) {
  await importJson(page, fixture);
}

async function importJson(page, value) {
  await page.locator(".import-drawer summary").click();
  const json = JSON.stringify(value, null, 2);
  await page.locator(".json-field textarea").evaluate((textarea, nextValue) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(textarea, nextValue);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }, json);
  await page.getByRole("button", { name: "Import" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Import" }).click();
  await page.waitForFunction(() => {
    const rows = [...document.querySelectorAll(".module-table tbody tr")];
    const cards = [...document.querySelectorAll(".module-card")];
    return [...rows, ...cards].some((node) => node.getBoundingClientRect().height > 0);
  });
  await page.evaluate(() => {
    document.querySelector(".import-drawer")?.removeAttribute("open");
  });
}

async function inspectViewports(page) {
  const viewports = [
    { name: "desktop", width: 1440, height: 1100 },
    { name: "tablet", width: 820, height: 1100 },
    { name: "mobile", width: 390, height: 900 },
  ];
  const results = [];
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.waitForTimeout(120);
    const result = await page.evaluate((name) => {
      const sectionTop = (selector) => document.querySelector(selector)?.getBoundingClientRect().top ?? -1;
      return {
        name,
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        runtimeBeforeModule: sectionTop("#runtime-risk") <= sectionTop("#module-priority"),
        recommendationsBeforeEvidenceOnMobile: name !== "mobile" || sectionTop("#refactor-recommendations") <= sectionTop("#evidence-timeline"),
        visiblePanelCount: document.querySelectorAll(".panel, .runtime-risk-overview, .system-status-strip").length,
        moduleTableVisible: getComputedStyle(document.querySelector(".module-table-wrap")).display !== "none",
        moduleCardCount: [...document.querySelectorAll(".module-card")].filter((node) => node.getBoundingClientRect().height > 0).length,
        selectedModuleCardPressed: document.querySelector(".module-card-button[aria-pressed='true']")?.getAttribute("aria-label") ?? "",
      };
    }, viewport.name);
    results.push(result);
  }
  return results;
}

async function inspectApp(page) {
  const sectionIds = [
    "runtime-risk",
    "module-priority",
    "runtime-static-correlation",
    "architecture-signals",
    "selected-module-detail",
    "evidence-timeline",
    "refactor-recommendations",
    "system-status",
  ];
  return page.evaluate((sectionIds) => {
    const selectedRow = document.querySelector(".module-table tbody tr.selected");
    const selectedLabel = document.querySelector(".chart-selected-label");
    const disabledWithReason = [...document.querySelectorAll("button:disabled")].every((node) => node.getAttribute("title"));
    const activeFilter = document.querySelector(".filter-button.active");
    const selectedPoint = document.querySelector(".chart-point-button[aria-pressed='true']");
    const currentNav = document.querySelector(".nav-link[aria-current='page']");
    const moduleTable = document.querySelector(".module-table");
    const chart = document.querySelector(".correlation-chart");
    const chartLabelledBy = chart?.getAttribute("aria-labelledby") ?? "";
    const selectedModuleButton = document.querySelector(".module-name-button[aria-pressed='true']");
    const selectedPointLabel = selectedPoint?.getAttribute("aria-label") ?? "";
    return {
      title: document.querySelector("h1")?.textContent,
      sectionsPresent: sectionIds.every((id) => Boolean(document.getElementById(id))),
      moduleRows: document.querySelectorAll(".module-table tbody tr").length,
      filterButtons: document.querySelectorAll(".filter-button").length,
      activeFilterPressed: activeFilter?.getAttribute("aria-pressed") === "true",
      selectedRowAria: selectedRow?.getAttribute("aria-selected"),
      selectedPointPressed: Boolean(selectedPoint),
      currentNavText: currentNav?.textContent?.trim() ?? "",
      selectedRowText: selectedRow?.textContent ?? "",
      selectedChartLabel: selectedLabel?.textContent ?? "",
      evidenceRows: document.querySelectorAll(".evidence-row").length,
      sourceDetailCount: document.querySelectorAll(".event-detail summary").length,
      recommendationCards: document.querySelectorAll(".recommendation-card").length,
      statusText: document.querySelector("#system-status")?.textContent ?? "",
      disabledWithReason,
      tableHasCaption: Boolean(document.querySelector(".module-table caption")?.textContent?.includes("Module refactor priority")),
      tableDescribed: moduleTable?.getAttribute("aria-describedby") === "module-priority-description",
      tableHeadersScoped: [...document.querySelectorAll(".module-table thead th")].every((node) => node.getAttribute("scope") === "col"),
      selectedModuleButtonLabel: selectedModuleButton?.getAttribute("aria-label") ?? "",
      chartHasAccessibleDescription: chart?.getAttribute("role") === "group"
        && chartLabelledBy.includes("correlation-chart-title")
        && chartLabelledBy.includes("correlation-chart-description")
        && Boolean(document.querySelector("#correlation-chart-title")?.textContent)
        && Boolean(document.querySelector("#correlation-chart-description")?.textContent),
      selectedPointLabel,
    };
  }, sectionIds);
}

async function inspectKeyboard(page) {
  const selectors = [
    ".nav-link",
    ".socket-field input",
    ".control-button.primary",
    ".import-drawer summary",
    ".filter-button",
    ".module-name-button",
    ".chart-point-button",
    ".recommendation-card .control-button",
    ".event-detail summary",
  ];
  const samples = [];
  for (const selector of selectors) {
    const locator = page.locator(selector).first();
    if (await locator.count() === 0) {
      samples.push({ selector, exists: false, focusVisible: false });
      continue;
    }
    await locator.focus();
    samples.push(await page.evaluate((selector) => {
      const active = document.activeElement;
      if (!active) return { selector, exists: true, activeTag: "none", focusVisible: false };
      const style = getComputedStyle(active);
      return {
        selector,
        exists: true,
        activeTag: active.tagName.toLowerCase(),
        activeText: active.textContent?.trim().slice(0, 60) ?? active.getAttribute("aria-label") ?? "",
        focusVisible: style.outlineStyle !== "none" && style.outlineWidth !== "0px",
      };
    }, selector));
  }
  return {
    samples,
    allExpectedExist: samples.every((sample) => sample.exists),
    allFocusVisible: samples.every((sample) => sample.focusVisible),
  };
}

async function inspectLiveSocket(page) {
  await page.getByLabel("Socket URL").fill(socketUrl);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.locator("#module-priority").getByText("live-socket-adapter").first().waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#system-status").getByText("connected").first().waitFor({ state: "visible", timeout: 8000 });
  await page.getByText("Pushed live coordination").first().waitFor({ state: "visible", timeout: 8000 });
  await page.getByText("Pushed observer sub-agent").first().waitFor({ state: "visible", timeout: 8000 });
  return page.evaluate(() => ({
    liveModuleVisible: document.querySelector("#module-priority")?.textContent?.includes("live-socket-adapter") ?? false,
    liveTraceVisible: document.querySelector("#evidence-timeline")?.textContent?.includes("live-socket-adapter") ?? false,
    liveRunStateVisible: document.querySelector("#evidence-timeline")?.textContent?.includes("Pushed observer sub-agent") ?? false,
    liveCoordinationVisible: document.body.textContent?.includes("Pushed live coordination") ?? false,
    connectedStatus: document.querySelector("#system-status")?.textContent?.includes("connected") ?? false,
    sourceLabel: document.querySelector(".source-summary")?.textContent ?? "",
    activeAlerts: document.querySelector("#system-status")?.textContent ?? "",
  }));
}

async function inspectLiveReconnect(page, liveGateway) {
  const previousConnections = liveGateway.stats.connections;
  const previousRequests = liveGateway.stats.requestRunStatus;
  liveGateway.disconnectAll();
  await page.locator("#system-status").getByText("disconnected").first().waitFor({ state: "visible", timeout: 8000 });

  const disconnected = await page.evaluate(() => ({
    statusText: document.querySelector("#system-status")?.textContent ?? "",
    liveStateText: document.querySelector(".live-state")?.textContent ?? "",
    refreshDisabled: Array.from(document.querySelectorAll(".top-actions button"))
      .some((button) => button.textContent?.trim() === "Refresh" && button.disabled && button.title === "Connect live gateway before requesting a snapshot."),
  }));

  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.locator("#system-status").getByText("connected").first().waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#module-priority").getByText("live-socket-adapter").first().waitFor({ state: "visible", timeout: 8000 });

  const reconnected = await page.evaluate(() => ({
    statusText: document.querySelector("#system-status")?.textContent ?? "",
    liveStateText: document.querySelector(".live-state")?.textContent ?? "",
    liveModuleVisible: document.querySelector("#module-priority")?.textContent?.includes("live-socket-adapter") ?? false,
  }));

  return {
    disconnected,
    reconnected,
    previousConnections,
    previousRequests,
    currentConnections: liveGateway.stats.connections,
    currentRequests: liveGateway.stats.requestRunStatus,
  };
}

async function inspectProductionStaticReport(page) {
  const report = JSON.parse(fs.readFileSync(refactorReportPath, "utf8"));
  await page.goto(url, { waitUntil: "networkidle" });
  await importJson(page, report);
  await page.locator("#module-priority").getByText("@collab/app-chat-gateway").first().waitFor({ state: "visible", timeout: 8000 });

  const desktop = await page.evaluate(() => ({
    moduleRows: document.querySelectorAll(".module-table tbody tr").length,
    tableText: document.querySelector("#module-priority")?.textContent ?? "",
    selectedButtonLabel: document.querySelector(".module-name-button[aria-pressed='true']")?.getAttribute("aria-label") ?? "",
    selectedDetailText: document.querySelector("#selected-module-detail")?.textContent ?? "",
  }));

  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(120);
  const mobile = await page.evaluate(() => ({
    moduleTableVisible: getComputedStyle(document.querySelector(".module-table-wrap")).display !== "none",
    moduleCardCount: [...document.querySelectorAll(".module-card")].filter((node) => node.getBoundingClientRect().height > 0).length,
    selectedCardLabel: document.querySelector(".module-card-button[aria-pressed='true']")?.getAttribute("aria-label") ?? "",
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));

  return {
    reportModuleCount: report.modules.length,
    desktop,
    mobile,
  };
}

async function inspectCombinedRuntimeStaticSession(page) {
  const report = JSON.parse(fs.readFileSync(refactorReportPath, "utf8"));
  const snapshot = liveSnapshot();
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(url, { waitUntil: "networkidle" });
  await importJson(page, [report, snapshot]);
  await page.locator("#module-priority").getByText("@collab/app-chat-gateway").first().waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#evidence-timeline").getByText("Observer contract validation").first().waitFor({ state: "visible", timeout: 8000 });

  const desktop = await page.evaluate(() => ({
    moduleRows: document.querySelectorAll(".module-table tbody tr").length,
    evidenceRows: document.querySelectorAll(".evidence-row").length,
    staticText: document.querySelector("#module-priority")?.textContent ?? "",
    runtimeText: document.querySelector("#evidence-timeline")?.textContent ?? "",
    selectedDetailText: document.querySelector("#selected-module-detail")?.textContent ?? "",
    systemStatusText: document.querySelector("#system-status")?.textContent ?? "",
    sourceSummary: document.querySelector(".source-summary")?.textContent ?? "",
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));

  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(120);
  const mobile = await page.evaluate(() => ({
    moduleTableVisible: getComputedStyle(document.querySelector(".module-table-wrap")).display !== "none",
    moduleCardCount: [...document.querySelectorAll(".module-card")].filter((node) => node.getBoundingClientRect().height > 0).length,
    runtimeBeforeModule: (document.querySelector("#runtime-risk")?.getBoundingClientRect().top ?? -1)
      <= (document.querySelector("#module-priority")?.getBoundingClientRect().top ?? -1),
    recommendationsBeforeEvidence: (document.querySelector("#refactor-recommendations")?.getBoundingClientRect().top ?? -1)
      <= (document.querySelector("#evidence-timeline")?.getBoundingClientRect().top ?? -1),
    evidenceVisible: document.querySelector("#evidence-timeline")?.textContent?.includes("Observer contract validation") ?? false,
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));

  return {
    reportModuleCount: report.modules.length,
    snapshotStaticModuleCount: snapshot.staticModules.length,
    snapshotTraceRunIds: Object.keys(snapshot.tracesByRunId).length,
    desktop,
    mobile,
  };
}

async function main() {
  const server = spawn("npx", ["vite", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
    cwd: appDir,
    stdio: ["ignore", "pipe", "pipe"],
    env: process.env,
  });
  const logs = [];
  server.stdout.on("data", (chunk) => logs.push(chunk.toString()));
  server.stderr.on("data", (chunk) => logs.push(chunk.toString()));

  const checks = [];
  let browser;
  let liveGateway;
  try {
    liveGateway = await createLiveGateway();
    await waitForHttp(url);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto(url, { waitUntil: "networkidle" });
    await importFixture(page);

    const app = await inspectApp(page);
    checks.push(app.title === "Agent Runtime Observer" ? pass("app title", app) : fail("app title", app));
    checks.push(app.sectionsPresent ? pass("section coverage", app) : fail("section coverage", app));
    checks.push(app.moduleRows >= 3 && app.filterButtons >= 4 && app.activeFilterPressed
      ? pass("module table and filters", app)
      : fail("module table and filters", app));
    checks.push(app.selectedRowText.includes("runtime-gateway") && app.selectedChartLabel.includes("runtime-gateway")
      && app.selectedRowAria === "true" && app.selectedPointPressed
      ? pass("selected module linked across table and chart", app)
      : fail("selected module linked across table and chart", app));
    checks.push(app.tableHasCaption && app.tableDescribed && app.tableHeadersScoped
      && app.selectedModuleButtonLabel.includes("Priority") && app.selectedModuleButtonLabel.includes("Test ratio")
      && app.chartHasAccessibleDescription && app.selectedPointLabel.includes("Runtime priority") && app.selectedPointLabel.includes("Static instability")
      ? pass("table and chart semantic labels", app)
      : fail("table and chart semantic labels", app));
    checks.push(app.evidenceRows > 0 && app.sourceDetailCount > 0 && app.recommendationCards > 0
      ? pass("evidence and recommendations render", app)
      : fail("evidence and recommendations render", app));
    checks.push(app.statusText.includes("Trace storage") && app.statusText.includes("stale snapshot") && app.disabledWithReason
      ? pass("status and disabled reasons", app)
      : fail("status and disabled reasons", app));

    const keyboard = await inspectKeyboard(page);
    checks.push(keyboard.allExpectedExist && keyboard.allFocusVisible ? pass("keyboard focus visible", keyboard) : fail("keyboard focus visible", keyboard));

    const viewportResults = await inspectViewports(page);
    for (const viewport of viewportResults) {
      checks.push(!viewport.horizontalOverflow ? pass(`${viewport.name} no horizontal overflow`, viewport) : fail(`${viewport.name} no horizontal overflow`, viewport));
      checks.push(viewport.runtimeBeforeModule ? pass(`${viewport.name} runtime before module`, viewport) : fail(`${viewport.name} runtime before module`, viewport));
      if (viewport.name === "mobile") {
        checks.push(viewport.recommendationsBeforeEvidenceOnMobile
          ? pass("mobile recommendations before evidence", viewport)
          : fail("mobile recommendations before evidence", viewport));
        checks.push(!viewport.moduleTableVisible && viewport.moduleCardCount >= 3 && viewport.selectedModuleCardPressed.includes("Priority")
          ? pass("mobile module priority cards", viewport)
          : fail("mobile module priority cards", viewport));
      } else {
        checks.push(viewport.moduleTableVisible
          ? pass(`${viewport.name} module priority table visible`, viewport)
          : fail(`${viewport.name} module priority table visible`, viewport));
      }
    }

    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-desktop.png"), fullPage: true });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-mobile.png"), fullPage: true });

    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto(url, { waitUntil: "networkidle" });
    const live = await inspectLiveSocket(page);
    await page.waitForTimeout(250);
    checks.push(liveGateway.stats.connections > 0 && liveGateway.stats.requestRunStatus > 0
      ? pass("live socket request_run_status contract", { stats: liveGateway.stats })
      : fail("live socket request_run_status contract", { stats: liveGateway.stats }));
    checks.push(live.liveModuleVisible && live.liveTraceVisible && live.liveRunStateVisible && live.connectedStatus
      ? pass("live socket runtime data renders", live)
      : fail("live socket runtime data renders", live));
    checks.push(liveGateway.stats.emittedManifest > 0 && liveGateway.stats.emittedTrace > 0 && liveGateway.stats.emittedCoordination > 0 && liveGateway.stats.emittedApproval > 0
      ? pass("live pushed event contract", { stats: liveGateway.stats, live })
      : fail("live pushed event contract", { stats: liveGateway.stats, live }));
    const reconnect = await inspectLiveReconnect(page, liveGateway);
    checks.push(reconnect.disconnected.statusText.includes("disconnected") && reconnect.disconnected.liveStateText.includes("disconnected") && reconnect.disconnected.refreshDisabled
      ? pass("live socket disconnect state renders", reconnect)
      : fail("live socket disconnect state renders", reconnect));
    checks.push(reconnect.currentConnections > reconnect.previousConnections && reconnect.currentRequests > reconnect.previousRequests
      && reconnect.reconnected.statusText.includes("connected") && reconnect.reconnected.liveStateText.includes("connected") && reconnect.reconnected.liveModuleVisible
      ? pass("live socket reconnect recovers", reconnect)
      : fail("live socket reconnect recovers", reconnect));
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-live.png"), fullPage: true });

    const productionStatic = await inspectProductionStaticReport(page);
    checks.push(productionStatic.desktop.moduleRows === productionStatic.reportModuleCount
      && productionStatic.desktop.tableText.includes("@collab/app-chat-gateway")
      && productionStatic.desktop.selectedButtonLabel.includes("Test ratio")
      && productionStatic.desktop.selectedDetailText.includes("wrapper / alias")
      ? pass("production static quality report import", productionStatic)
      : fail("production static quality report import", productionStatic));
    checks.push(!productionStatic.mobile.moduleTableVisible
      && productionStatic.mobile.moduleCardCount === productionStatic.reportModuleCount
      && productionStatic.mobile.selectedCardLabel.includes("Recommended action")
      && !productionStatic.mobile.horizontalOverflow
      ? pass("production static report mobile cards", productionStatic)
      : fail("production static report mobile cards", productionStatic));

    const combinedSession = await inspectCombinedRuntimeStaticSession(page);
    const combinedModuleCount = combinedSession.reportModuleCount + combinedSession.snapshotStaticModuleCount;
    checks.push(combinedSession.desktop.moduleRows === combinedModuleCount
      && combinedSession.desktop.evidenceRows > 0
      && combinedSession.desktop.staticText.includes("@collab/app-chat-gateway")
      && combinedSession.desktop.staticText.includes("live-socket-adapter")
      && combinedSession.desktop.runtimeText.includes("Observer contract validation")
      && combinedSession.desktop.systemStatusText.includes("Trace storage")
      && !combinedSession.desktop.horizontalOverflow
      ? pass("combined runtime/static import session", combinedSession)
      : fail("combined runtime/static import session", combinedSession));
    checks.push(!combinedSession.mobile.moduleTableVisible
      && combinedSession.mobile.moduleCardCount === combinedModuleCount
      && combinedSession.mobile.runtimeBeforeModule
      && combinedSession.mobile.recommendationsBeforeEvidence
      && combinedSession.mobile.evidenceVisible
      && !combinedSession.mobile.horizontalOverflow
      ? pass("combined runtime/static mobile session", combinedSession)
      : fail("combined runtime/static mobile session", combinedSession));

    checks.push(errors.length === 0 ? pass("no browser console errors") : fail("no browser console errors", { errors }));
  } catch (error) {
    checks.push(fail("script execution", { message: error instanceof Error ? error.message : String(error), logs }));
  } finally {
    if (browser) await browser.close();
    if (liveGateway) await liveGateway.close();
    server.kill("SIGTERM");
  }

  const failed = checks.filter((check) => check.status === "fail");
  console.log(JSON.stringify({ status: failed.length === 0 ? "pass" : "fail", checks }, null, 2));
  if (failed.length > 0) process.exit(1);
}

main();
