const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");
const { io } = require("socket.io-client");

const root = process.cwd();
const appDir = path.join(root, "apps/web/agent-runtime-observer");
const chatGatewayDir = path.join(root, "apps/components/chat-gateway");
const refactorReportPath = path.join(root, "apps/web/metrix-observer/public/metrics/refactor-coupling-report.json");
const port = Number(process.env.AGENT_RUNTIME_OBSERVER_REAL_GATEWAY_APP_PORT || 5182);
const chatPort = Number(process.env.AGENT_RUNTIME_OBSERVER_REAL_GATEWAY_CHAT_PORT || 5301);
const url = `http://127.0.0.1:${port}/`;
const socketUrl = `http://127.0.0.1:${chatPort}/chat`;
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";

function pass(name, details = {}) {
  return { name, status: "pass", details };
}

function fail(name, details = {}) {
  return { name, status: "fail", details };
}

function runBuild() {
  const result = spawnSync(npmCommand, ["run", "build"], {
    cwd: chatGatewayDir,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`chat-gateway build failed\n${result.stdout}\n${result.stderr}`);
  }
  return {
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

function startProcess(command, args, options) {
  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
  const logs = [];
  child.stdout.on("data", (chunk) => logs.push(chunk.toString()));
  child.stderr.on("data", (chunk) => logs.push(chunk.toString()));
  child.on("error", (error) => logs.push(error.message));
  return { child, logs };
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

function inspectSnapshotShape(snapshot) {
  return {
    hasNow: typeof snapshot?.now === "string",
    activeOrchestratorRuns: Array.isArray(snapshot?.activeOrchestratorRuns),
    activeSubAgentRuns: Array.isArray(snapshot?.activeSubAgentRuns),
    recentCompletedOrchestratorRuns: Array.isArray(snapshot?.recentCompletedOrchestratorRuns),
    recentCompletedSubAgentRuns: Array.isArray(snapshot?.recentCompletedSubAgentRuns),
    recentFailedRuns: Array.isArray(snapshot?.recentFailedRuns),
    tracesByRunId: snapshot?.tracesByRunId && typeof snapshot.tracesByRunId === "object" && !Array.isArray(snapshot.tracesByRunId),
    manifestsById: snapshot?.manifestsById && typeof snapshot.manifestsById === "object" && !Array.isArray(snapshot.manifestsById),
    pendingApprovals: Array.isArray(snapshot?.pendingApprovals),
  };
}

function allSnapshotFieldsPresent(shape) {
  return Object.values(shape).every(Boolean);
}

async function inspectDirectSocketContract() {
  return new Promise((resolve, reject) => {
    const socket = io(socketUrl, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: false,
      timeout: 8000,
    });
    const result = {
      connectedEvent: false,
      connected: false,
      snapshotReceived: false,
      snapshotShape: {},
    };
    const timeout = setTimeout(() => {
      socket.disconnect();
      reject(new Error("Timed out waiting for real chat-gateway socket contract."));
    }, 10000);

    socket.on("connect", () => {
      result.connected = true;
      socket.emit("request_run_status");
    });
    socket.on("connected", () => {
      result.connectedEvent = true;
    });
    socket.on("run_status_snapshot", (payload) => {
      result.snapshotReceived = true;
      result.snapshotShape = inspectSnapshotShape(payload?.snapshot);
      clearTimeout(timeout);
      socket.disconnect();
      resolve(result);
    });
    socket.on("connect_error", (error) => {
      clearTimeout(timeout);
      socket.disconnect();
      reject(error);
    });
  });
}

async function inspectRealGatewayPromptRun() {
  return new Promise((resolve, reject) => {
    const socket = io(socketUrl, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: false,
      timeout: 8000,
    });
    const result = {
      connected: false,
      replyStarted: false,
      replyCompleted: false,
      replyError: "",
      orchestratorRunStarted: false,
      subAgentRunStarted: false,
      traceEventTypes: [],
      manifestSnapshotCount: 0,
      snapshotReceived: false,
      snapshotShape: {},
      snapshotCounts: {
        activeOrchestratorRuns: 0,
        activeSubAgentRuns: 0,
        recentCompletedOrchestratorRuns: 0,
        recentCompletedSubAgentRuns: 0,
        recentFailedRuns: 0,
        traceEventCount: 0,
        manifestSnapshotCount: 0,
      },
      snapshot: undefined,
    };
    const timeout = setTimeout(() => {
      socket.disconnect();
      reject(new Error("Timed out waiting for test-runtime send_chat_prompt run."));
    }, 15000);
    const finish = (snapshot) => {
      result.snapshot = snapshot;
      result.snapshotReceived = true;
      result.snapshotShape = inspectSnapshotShape(snapshot);
      result.snapshotCounts = {
        activeOrchestratorRuns: snapshot?.activeOrchestratorRuns?.length ?? 0,
        activeSubAgentRuns: snapshot?.activeSubAgentRuns?.length ?? 0,
        recentCompletedOrchestratorRuns: snapshot?.recentCompletedOrchestratorRuns?.length ?? 0,
        recentCompletedSubAgentRuns: snapshot?.recentCompletedSubAgentRuns?.length ?? 0,
        recentFailedRuns: snapshot?.recentFailedRuns?.length ?? 0,
        traceEventCount: Object.values(snapshot?.tracesByRunId ?? {}).reduce((total, traces) => (
          total + (Array.isArray(traces) ? traces.length : 0)
        ), 0),
        manifestSnapshotCount: Object.keys(snapshot?.manifestsById ?? {}).length,
      };
      clearTimeout(timeout);
      socket.disconnect();
      resolve(result);
    };

    socket.on("connect", () => {
      result.connected = true;
      socket.emit("send_chat_prompt", {
        teamId: "observer-validation-team",
        userId: "observer-validation-user",
        content: "현재 agent runtime 작업 상태를 알려줘",
        providerId: "codex",
        model: "test-runtime-model",
        history: [],
        workspacePath: root,
      });
    });
    socket.on("chat_reply_started", () => {
      result.replyStarted = true;
    });
    socket.on("chat_reply", () => {
      result.replyCompleted = true;
      socket.emit("request_run_status");
    });
    socket.on("chat_reply_error", (payload) => {
      result.replyError = payload?.message ?? "unknown";
      clearTimeout(timeout);
      socket.disconnect();
      resolve(result);
    });
    socket.on("orchestrator_run_started", () => {
      result.orchestratorRunStarted = true;
    });
    socket.on("sub_agent_run_started", () => {
      result.subAgentRunStarted = true;
    });
    socket.on("run_trace_event", (payload) => {
      const type = payload?.trace?.type ?? payload?.event?.type;
      if (type) result.traceEventTypes.push(type);
    });
    socket.on("runtime_manifest_snapshot", () => {
      result.manifestSnapshotCount += 1;
    });
    socket.on("run_status_snapshot", (payload) => {
      if (result.replyCompleted) finish(payload?.snapshot);
    });
    socket.on("connect_error", (error) => {
      clearTimeout(timeout);
      socket.disconnect();
      reject(error);
    });
  });
}

async function inspectObserverAgainstRealGateway(page) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator(".advanced-control-drawer").evaluate((drawer) => {
    drawer.setAttribute("open", "");
  });
  await page.getByLabel("Socket URL").fill(socketUrl);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.locator("#system-status").getByText("connected").first().waitFor({ state: "visible", timeout: 10000 });
  return page.evaluate(() => ({
    connectedStatus: document.querySelector("#system-status")?.textContent?.includes("connected") ?? false,
    liveStateText: document.querySelector(".live-state")?.textContent ?? "",
    sourceLabel: document.querySelector(".source-summary")?.textContent ?? "",
    refreshEnabled: !document.querySelector(".header-refresh")?.disabled,
    emptyStateVisible: document.body.textContent?.includes("데이터를 연결하거나 JSON을 import하면") ?? false,
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
}

async function importJson(page, value) {
  await page.locator(".advanced-control-drawer").evaluate((drawer) => {
    drawer.setAttribute("open", "");
  });
  await page.locator(".import-drawer").evaluate((drawer) => {
    drawer.setAttribute("open", "");
  });
  const json = JSON.stringify(value, null, 2);
  await page.locator(".json-field textarea").evaluate((textarea, nextValue) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(textarea, nextValue);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }, json);
  await page.locator(".import-panel").getByRole("button", { name: "Import", exact: true }).click();
  await page.waitForFunction(() => {
    const rows = [...document.querySelectorAll(".module-table tbody tr")];
    const cards = [...document.querySelectorAll(".module-card")];
    return [...rows, ...cards].some((node) => node.getBoundingClientRect().height > 0);
  });
  await page.evaluate(() => {
    document.querySelector(".import-drawer")?.removeAttribute("open");
  });
}

async function inspectObserverCombinedWithGatewaySnapshot(page, snapshot) {
  const report = JSON.parse(fs.readFileSync(refactorReportPath, "utf8"));
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(url, { waitUntil: "networkidle" });
  await importJson(page, [report, snapshot]);
  await page.locator("#module-priority").getByText("@collab/app-chat-gateway").first().waitFor({ state: "visible", timeout: 10000 });
  await page.locator("#evidence-timeline .evidence-row").first().waitFor({ state: "visible", timeout: 10000 });

  const desktop = await page.evaluate(() => ({
    moduleRows: document.querySelectorAll(".module-table tbody tr").length,
    evidenceRows: document.querySelectorAll(".evidence-row").length,
    moduleText: document.querySelector("#module-priority")?.textContent ?? "",
    evidenceText: document.querySelector("#evidence-timeline")?.textContent ?? "",
    statusText: document.querySelector("#system-status")?.textContent ?? "",
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(120);
  const mobile = await page.evaluate(() => ({
    moduleTableVisible: getComputedStyle(document.querySelector(".module-table-wrap")).display !== "none",
    moduleCardCount: [...document.querySelectorAll(".module-card")].filter((node) => node.getBoundingClientRect().height > 0).length,
    evidenceVisible: [...document.querySelectorAll("#evidence-timeline .evidence-row")]
      .some((node) => node.getBoundingClientRect().height > 0),
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));

  return {
    reportModuleCount: report.modules.length,
    snapshotTraceRunIds: Object.keys(snapshot?.tracesByRunId ?? {}).length,
    desktop,
    mobile,
  };
}

async function main() {
  const checks = [];
  let appServer;
  let chatServer;
  let browser;
  try {
    const build = runBuild();
    checks.push(pass("chat-gateway build", { stdout: build.stdout.trim().split("\n").slice(-2).join("\n") }));

    chatServer = startProcess(npmCommand, ["run", "start"], {
      cwd: chatGatewayDir,
      env: {
        ...process.env,
        CHAT_PORT: String(chatPort),
        CHAT_GATEWAY_TEST_RUNTIME: "1",
        DAPR_HTTP_PORT: process.env.DAPR_HTTP_PORT || "3500",
      },
    });
    appServer = startProcess(npxCommand, ["vite", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
      cwd: appDir,
      env: process.env,
    });

    await waitForHttp(`http://127.0.0.1:${chatPort}/`);
    await waitForHttp(url);

    const direct = await inspectDirectSocketContract();
    checks.push(direct.connected && direct.connectedEvent
      ? pass("real chat-gateway socket connection", direct)
      : fail("real chat-gateway socket connection", direct));
    checks.push(direct.snapshotReceived && allSnapshotFieldsPresent(direct.snapshotShape)
      ? pass("real chat-gateway run_status_snapshot shape", direct)
      : fail("real chat-gateway run_status_snapshot shape", direct));

    const promptRun = await inspectRealGatewayPromptRun();
    const promptSnapshot = promptRun.snapshot;
    delete promptRun.snapshot;
    checks.push(promptRun.connected && promptRun.replyStarted && promptRun.replyCompleted && !promptRun.replyError
      ? pass("real chat-gateway send_chat_prompt completes with test runtime", promptRun)
      : fail("real chat-gateway send_chat_prompt completes with test runtime", promptRun));
    checks.push(promptRun.orchestratorRunStarted && promptRun.subAgentRunStarted
      && promptRun.snapshotReceived && allSnapshotFieldsPresent(promptRun.snapshotShape)
      && promptRun.snapshotCounts.recentCompletedOrchestratorRuns > 0
      && promptRun.snapshotCounts.recentCompletedSubAgentRuns > 0
      && promptRun.snapshotCounts.traceEventCount > 0
      && promptRun.snapshotCounts.manifestSnapshotCount > 0
      ? pass("real chat-gateway populated run snapshot", promptRun)
      : fail("real chat-gateway populated run snapshot", promptRun));
    checks.push(promptRun.traceEventTypes.includes("context_inspection")
      && promptRun.traceEventTypes.includes("confidence")
      && promptRun.traceEventTypes.includes("model_started")
      && promptRun.traceEventTypes.includes("output_created")
      ? pass("real chat-gateway generated AI trace events", promptRun)
      : fail("real chat-gateway generated AI trace events", promptRun));

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const observer = await inspectObserverAgainstRealGateway(page);
    checks.push(observer.connectedStatus && observer.liveStateText.includes("connected") && observer.sourceLabel.includes("Live") && observer.refreshEnabled
      ? pass("observer connects to real chat-gateway", observer)
      : fail("observer connects to real chat-gateway", observer));
    checks.push(!observer.horizontalOverflow
      ? pass("observer real-gateway viewport has no horizontal overflow", observer)
      : fail("observer real-gateway viewport has no horizontal overflow", observer));
    const combined = await inspectObserverCombinedWithGatewaySnapshot(page, promptSnapshot);
    checks.push(combined.desktop.moduleRows === combined.reportModuleCount
      && combined.desktop.evidenceRows > 0
      && combined.desktop.moduleText.includes("@collab/app-chat-gateway")
      && combined.desktop.evidenceText.includes("Evidence Timeline")
      && combined.desktop.statusText.includes("Trace storage")
      && !combined.desktop.horizontalOverflow
      ? pass("observer combines real gateway snapshot with production static report", combined)
      : fail("observer combines real gateway snapshot with production static report", combined));
    checks.push(!combined.mobile.moduleTableVisible
      && combined.mobile.moduleCardCount === combined.reportModuleCount
      && combined.mobile.evidenceVisible
      && !combined.mobile.horizontalOverflow
      ? pass("observer combined real gateway snapshot mobile cards", combined)
      : fail("observer combined real gateway snapshot mobile cards", combined));
    checks.push(errors.length === 0 ? pass("no browser console errors", {}) : fail("no browser console errors", { errors }));
  } catch (error) {
    checks.push(fail("script execution", {
      message: error instanceof Error ? error.message : String(error),
      appLogs: appServer?.logs,
      chatLogs: chatServer?.logs,
    }));
  } finally {
    if (browser) await browser.close();
    if (appServer) appServer.child.kill("SIGTERM");
    if (chatServer) chatServer.child.kill("SIGTERM");
  }

  const failed = checks.filter((check) => check.status === "fail");
  console.log(JSON.stringify({ status: failed.length === 0 ? "pass" : "fail", checks }, null, 2));
  if (failed.length > 0) process.exitCode = 1;
}

main();
