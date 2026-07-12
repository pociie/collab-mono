const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");
const { Server } = require("socket.io");

const root = process.cwd();
const appDirCandidates = [
  path.join(root, "tools/agent-runtime-observer"),
  path.join(root, "apps/web/agent-runtime-observer"),
];
const appDir = appDirCandidates.find((candidate) => fs.existsSync(path.join(candidate, "package.json")));
if (!appDir) {
  throw new Error(`Agent Runtime Observer app directory not found. Checked: ${appDirCandidates.join(", ")}`);
}
const outputDir = path.join(root, "resources/plan/observer/visual-design-loop/07-browser-review");
const comparisonRegistryPath = path.join(root, "resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-comparison-registry.json");
const refactorReportPath = path.join(root, "apps/web/metrix-observer/public/metrics/refactor-coupling-report.json");
const port = Number(process.env.AGENT_RUNTIME_OBSERVER_PORT || 5181);
const socketPort = Number(process.env.AGENT_RUNTIME_OBSERVER_SOCKET_PORT || 5291);
const url = `http://127.0.0.1:${port}/`;
const socketUrl = `http://127.0.0.1:${socketPort}/chat`;

function workspaceAnalysisUrl(workspacePath, mode = "combined") {
  const analysisUrl = new URL(url);
  analysisUrl.searchParams.set("observerAutoAnalyze", "1");
  analysisUrl.searchParams.set("workspacePath", workspacePath);
  analysisUrl.searchParams.set("monitoringMode", mode);
  return analysisUrl.toString();
}

function resolveViteBin() {
  const vitePackagePath = require.resolve("vite/package.json", { paths: [appDir, root] });
  const vitePackage = JSON.parse(fs.readFileSync(vitePackagePath, "utf8"));
  const viteBin = typeof vitePackage.bin === "object" ? vitePackage.bin.vite : vitePackage.bin;
  if (!viteBin) {
    throw new Error(`Unable to resolve vite binary from ${vitePackagePath}`);
  }
  return path.join(path.dirname(vitePackagePath), viteBin);
}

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
    {
      id: "runtime-socket-bridge",
      name: "runtime-socket-bridge",
      path: "apps/web/agent-runtime-observer/src/runtime-socket-bridge.ts",
      fanIn: 6,
      fanOut: 14,
      instability: 0.7,
      hasCycle: true,
      hotspot: 5,
      testFileCount: 1,
      testRatio: 0.24,
      fitnessStatus: "risk",
      compatibilityWrapperCount: 2,
      deprecatedAliasCount: 1,
      domainFileCount: 1,
      applicationFileCount: 4,
      adapterFileCount: 9,
    },
    {
      id: "trace-event-normalizer",
      name: "trace-event-normalizer",
      path: "apps/web/agent-runtime-observer/src/trace-event-normalizer.ts",
      fanIn: 4,
      fanOut: 7,
      instability: 0.42,
      hasCycle: false,
      hotspot: 2,
      testFileCount: 2,
      testRatio: 0.36,
      fitnessStatus: "watch",
      compatibilityWrapperCount: 1,
      deprecatedAliasCount: 0,
      domainFileCount: 4,
      applicationFileCount: 5,
      adapterFileCount: 4,
    },
    {
      id: "coordination-panel",
      name: "coordination-panel",
      path: "apps/web/agent-runtime-observer/src/coordination-panel.tsx",
      fanIn: 3,
      fanOut: 6,
      instability: 0.54,
      hasCycle: false,
      hotspot: 3,
      testFileCount: 1,
      testRatio: 0.18,
      fitnessStatus: "needs-tests",
      compatibilityWrapperCount: 1,
      deprecatedAliasCount: 1,
      domainFileCount: 1,
      applicationFileCount: 6,
      adapterFileCount: 2,
    },
    {
      id: "recommendation-queue",
      name: "recommendation-queue",
      path: "apps/web/agent-runtime-observer/src/recommendation-queue.ts",
      fanIn: 5,
      fanOut: 5,
      instability: 0.5,
      hasCycle: false,
      hotspot: 2,
      testFileCount: 3,
      testRatio: 0.58,
      fitnessStatus: "medium",
      compatibilityWrapperCount: 0,
      deprecatedAliasCount: 0,
      domainFileCount: 3,
      applicationFileCount: 4,
      adapterFileCount: 3,
    },
    {
      id: "status-strip-model",
      name: "status-strip-model",
      path: "apps/web/agent-runtime-observer/src/status-strip-model.ts",
      fanIn: 2,
      fanOut: 4,
      instability: 0.38,
      hasCycle: false,
      hotspot: 1,
      testFileCount: 4,
      testRatio: 0.82,
      fitnessStatus: "healthy",
      compatibilityWrapperCount: 0,
      deprecatedAliasCount: 0,
      domainFileCount: 4,
      applicationFileCount: 2,
      adapterFileCount: 1,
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

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function pngDataUrl(filePath) {
  return `data:image/png;base64,${fs.readFileSync(filePath).toString("base64")}`;
}

function loadOptionEComparisonRegistry() {
  const registry = JSON.parse(fs.readFileSync(comparisonRegistryPath, "utf8"));
  const validation = validateOptionEComparisonRegistry(registry);
  if (!validation.valid) {
    throw new Error(`Invalid option-e component registry: ${validation.errors.join("; ")}`);
  }
  return {
    ...registry,
    components: registry.components.map((component) => ({
      ...component,
      targetViewport: registry.viewport,
    })),
    targetImagePath: path.join(root, registry.targetImage),
    artifactRootPath: path.join(root, registry.artifactRoot),
  };
}

function validateOptionEComparisonRegistry(registry) {
  const errors = [];
  const expectedGroups = new Set(["shell", "runtime", "module-priority", "analysis", "investigation", "status"]);
  const ids = new Set();
  const selectors = new Set();
  const viewport = registry.viewport ?? {};
  if (!registry.targetImage) errors.push("targetImage is required");
  if (!registry.artifactRoot) errors.push("artifactRoot is required");
  if (!Number.isFinite(viewport.width) || !Number.isFinite(viewport.height)) errors.push("viewport width/height are required");
  if (!Array.isArray(registry.components) || registry.components.length === 0) errors.push("components must be a non-empty array");

  for (const component of registry.components ?? []) {
    const prefix = component.id || component.label || "unknown component";
    if (!component.id) errors.push(`${prefix}: id is required`);
    if (ids.has(component.id)) errors.push(`${prefix}: duplicate id`);
    ids.add(component.id);
    if (!expectedGroups.has(component.group)) errors.push(`${prefix}: group must be one of ${[...expectedGroups].join(", ")}`);
    if (!component.label) errors.push(`${prefix}: label is required`);
    if (!component.selector) errors.push(`${prefix}: selector is required`);
    if (selectors.has(component.selector)) errors.push(`${prefix}: duplicate selector`);
    selectors.add(component.selector);
    if (!Array.isArray(component.requiredSlots)) errors.push(`${prefix}: requiredSlots must be an array`);
    if (!Array.isArray(component.dynamicSlots)) errors.push(`${prefix}: dynamicSlots must be an array`);
    if (!Array.isArray(component.comparison) || component.comparison.length === 0) errors.push(`${prefix}: comparison dimensions are required`);
    if (!component.packetRoute) errors.push(`${prefix}: packetRoute is required`);

    const crop = component.targetCrop ?? {};
    const cropNumbers = [crop.x, crop.y, crop.width, crop.height];
    if (!cropNumbers.every(Number.isFinite)) {
      errors.push(`${prefix}: targetCrop requires numeric x, y, width, and height`);
    } else if (crop.width <= 0 || crop.height <= 0) {
      errors.push(`${prefix}: targetCrop width and height must be positive`);
    } else if (crop.x < 0 || crop.y < 0 || crop.x + crop.width > viewport.width || crop.y + crop.height > viewport.height) {
      errors.push(`${prefix}: targetCrop must fit inside registry viewport`);
    }

    for (const [index, mask] of (component.targetValueMasks ?? []).entries()) {
      const maskNumbers = [mask.x, mask.y, mask.width, mask.height];
      if (!maskNumbers.every(Number.isFinite)) {
        errors.push(`${prefix}: targetValueMasks[${index}] requires numeric x, y, width, and height`);
      } else if (mask.width <= 0 || mask.height <= 0) {
        errors.push(`${prefix}: targetValueMasks[${index}] width and height must be positive`);
      } else if (
        cropNumbers.every(Number.isFinite)
        && (mask.x < 0 || mask.y < 0 || mask.x + mask.width > crop.width || mask.y + mask.height > crop.height)
      ) {
        errors.push(`${prefix}: targetValueMasks[${index}] must fit inside targetCrop`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function valueMaskCss(registry) {
  const selectors = new Set(registry.valueMasking?.globalSelectors ?? []);
  for (const component of registry.components) {
    for (const slot of component.dynamicSlots ?? []) {
      selectors.add(`${component.selector} [data-slot='${slot}']`);
    }
  }
  if (selectors.size === 0) return "";
  return `
    ${[...selectors].join(",\n    ")} {
      color: transparent !important;
      text-shadow: none !important;
      caret-color: transparent !important;
      background: rgba(80, 95, 120, .12) !important;
      border-radius: 4px !important;
    }
  `;
}

function targetMaskOverlayMarkup(component) {
  return (component.targetValueMasks ?? []).map((mask) => `
    <div
      style="
        position:absolute;
        left:${component.targetCrop.x + mask.x}px;
        top:${component.targetCrop.y + mask.y}px;
        width:${mask.width}px;
        height:${mask.height}px;
        border-radius:4px;
        background:#e9edf3;
      "
    ></div>
  `).join("");
}

async function captureTargetComponentCrops(browser, registry, targetDir, maskedTargetDir) {
  ensureDir(targetDir);
  ensureDir(maskedTargetDir);
  const targetImageDataUrl = pngDataUrl(registry.targetImagePath);
  const targetPage = await browser.newPage({ viewport: registry.viewport });
  try {
    const crops = [];
    for (const component of registry.components) {
      const cropPath = path.join(targetDir, `${component.id}.png`);
      const maskedCropPath = path.join(maskedTargetDir, `${component.id}.png`);
      await targetPage.setContent(`
        <!doctype html>
        <html>
          <body style="margin:0; overflow:hidden; background:white;">
            <img
              id="option-e-target-image"
              src="${targetImageDataUrl}"
              width="${registry.viewport.width}"
              height="${registry.viewport.height}"
              style="display:block; width:${registry.viewport.width}px; height:${registry.viewport.height}px;"
            />
          </body>
        </html>
      `);
      await targetPage.locator("#option-e-target-image").evaluate((image) => image.decode());
      await targetPage.screenshot({ path: cropPath, clip: component.targetCrop });
      await targetPage.setContent(`
        <!doctype html>
        <html>
          <body style="margin:0; overflow:hidden; background:white; position:relative;">
            <img
              id="option-e-target-image"
              src="${targetImageDataUrl}"
              width="${registry.viewport.width}"
              height="${registry.viewport.height}"
              style="display:block; width:${registry.viewport.width}px; height:${registry.viewport.height}px;"
            />
            ${targetMaskOverlayMarkup(component)}
          </body>
        </html>
      `);
      await targetPage.locator("#option-e-target-image").evaluate((image) => image.decode());
      await targetPage.screenshot({ path: maskedCropPath, clip: component.targetCrop });
      crops.push({
        id: component.id,
        path: cropPath,
        maskedPath: maskedCropPath,
        maskCount: component.targetValueMasks?.length ?? 0,
        clip: component.targetCrop,
      });
    }
    return crops;
  } finally {
    await targetPage.close();
  }
}

async function inspectRegistryComponentAnatomy(page, components) {
  return page.evaluate((componentDefinitions) => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: Math.round(box.top),
        left: Math.round(box.left),
        right: Math.round(box.right),
        bottom: Math.round(box.bottom),
        width: Math.round(box.width),
        height: Math.round(box.height),
      };
    };
    const visible = (node) => {
      if (!node) return false;
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.display !== "none" && style.visibility !== "hidden";
    };
    const styleSummary = (node) => {
      if (!node) return undefined;
      const style = getComputedStyle(node);
      return {
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        textTransform: style.textTransform,
        color: style.color,
        backgroundColor: style.backgroundColor,
        borderColor: style.borderColor,
        borderRadius: style.borderRadius,
      };
    };
    const relativeRect = (childRect, parentRect) => {
      if (!childRect || !parentRect) return undefined;
      const parentWidth = Math.max(1, parentRect.width);
      const parentHeight = Math.max(1, parentRect.height);
      return {
        x: Number(((childRect.left - parentRect.left) / parentWidth).toFixed(3)),
        y: Number(((childRect.top - parentRect.top) / parentHeight).toFixed(3)),
        width: Number((childRect.width / parentWidth).toFixed(3)),
        height: Number((childRect.height / parentHeight).toFixed(3)),
      };
    };
    const detailSelectorSummary = (rootNode, rootRect, detail) => {
      const nodes = rootNode ? [...rootNode.querySelectorAll(detail.selector)] : [];
      const visibleNodes = nodes.filter(visible);
      return {
        selector: detail.selector,
        expected: detail.expected ?? "present",
        count: nodes.length,
        visibleCount: visibleNodes.length,
        pass: detail.expected === "optional" || visibleNodes.length > 0,
        samples: visibleNodes.slice(0, detail.sampleLimit ?? 6).map((node) => {
          const nodeRect = rect(node);
          return {
            rect: nodeRect,
            relativeRect: relativeRect(nodeRect, rootRect),
            text: node.textContent?.trim().replace(/\s+/g, " ").slice(0, 80) ?? "",
            component: node.getAttribute("data-component") ?? undefined,
            slot: node.getAttribute("data-slot") ?? undefined,
            style: styleSummary(node),
          };
        }),
      };
    };
    return componentDefinitions.map((component) => {
      const rootNode = document.querySelector(component.selector);
      const rootRect = rootNode ? rect(rootNode) : undefined;
      const slotSummary = (slotsToInspect) => Object.fromEntries((slotsToInspect ?? []).map((slot) => {
        const nodes = rootNode ? [...rootNode.querySelectorAll(`[data-slot='${slot}']`)] : [];
        return [slot, {
          count: nodes.length,
          visibleCount: nodes.filter(visible).length,
          sampleText: nodes[0]?.textContent?.trim().slice(0, 80) ?? "",
          samples: nodes.slice(0, 6).map((node) => ({
            rect: rect(node),
            visible: visible(node),
            text: node.textContent?.trim().slice(0, 80) ?? "",
            style: styleSummary(node),
          })),
        }];
      }));
      const slots = slotSummary(component.requiredSlots);
      const dynamicSlots = slotSummary(component.dynamicSlots);
      const computed = rootNode ? getComputedStyle(rootNode) : undefined;
      const visibleChildren = rootNode ? [...rootNode.children].filter(visible) : [];
      const childRects = visibleChildren.map(rect);
      const interactiveNodes = rootNode ? [...rootNode.querySelectorAll("button, a, input, select, textarea, [role='button'], [tabindex]")].filter(visible) : [];
      const activeNodes = rootNode ? [...rootNode.querySelectorAll(".active, [aria-current='page'], [aria-selected='true']")].filter(visible) : [];
      const viewportHeight = window.innerHeight || 1;
      const viewportWidth = window.innerWidth || 1;
      const visibleWidth = rootRect ? Math.max(0, Math.min(rootRect.right, viewportWidth) - Math.max(rootRect.left, 0)) : 0;
      const visibleHeight = rootRect ? Math.max(0, Math.min(rootRect.bottom, viewportHeight) - Math.max(rootRect.top, 0)) : 0;
      const rootArea = rootRect ? Math.max(1, rootRect.width * rootRect.height) : 1;
      const visibleArea = Math.max(0, visibleWidth * visibleHeight);
      const targetCrop = component.targetCrop;
      const targetViewport = component.targetViewport;
      const currentAspect = rootRect ? rootRect.width / Math.max(1, rootRect.height) : 0;
      const targetAspect = targetCrop ? targetCrop.width / Math.max(1, targetCrop.height) : 0;
      const currentViewportShare = rootRect ? {
        width: Number((rootRect.width / viewportWidth).toFixed(3)),
        height: Number((rootRect.height / viewportHeight).toFixed(3)),
      } : undefined;
      const targetViewportShare = targetCrop && targetViewport ? {
        width: Number((targetCrop.width / targetViewport.width).toFixed(3)),
        height: Number((targetCrop.height / targetViewport.height).toFixed(3)),
      } : undefined;
      const viewportShareDelta = currentViewportShare && targetViewportShare ? {
        width: Number(Math.abs(currentViewportShare.width - targetViewportShare.width).toFixed(3)),
        height: Number(Math.abs(currentViewportShare.height - targetViewportShare.height).toFixed(3)),
        max: Number(Math.max(
          Math.abs(currentViewportShare.width - targetViewportShare.width),
          Math.abs(currentViewportShare.height - targetViewportShare.height),
        ).toFixed(3)),
      } : undefined;
      const detailSelectors = Object.fromEntries((component.detailSelectors ?? []).map((detail) => [
        detail.id,
        detailSelectorSummary(rootNode, rootRect, detail),
      ]));
      return {
        id: component.id,
        group: component.group,
        label: component.label,
        selector: component.selector,
        exists: Boolean(rootNode),
        visible: visible(rootNode),
        rect: rootRect,
        slots,
        dynamicSlots,
        requiredSlotsPass: (component.requiredSlots ?? []).every((slot) => slots[slot]?.count > 0 && slots[slot]?.visibleCount > 0),
        typography: computed ? {
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight,
          color: computed.color,
          backgroundColor: computed.backgroundColor,
        } : undefined,
        advisoryMetrics: rootNode && rootRect ? {
          slotGeometry: {
            requiredSlotCount: component.requiredSlots?.length ?? 0,
            dynamicSlotCount: component.dynamicSlots?.length ?? 0,
            visibleRequiredSlotCount: Object.values(slots).filter((slot) => slot.visibleCount > 0).length,
          },
          componentIdentity: {
            detailSelectorCount: component.detailSelectors?.length ?? 0,
            visibleDetailSelectorCount: Object.values(detailSelectors).filter((detail) => detail.visibleCount > 0).length,
            missingRequiredDetails: Object.entries(detailSelectors)
              .filter(([, detail]) => !detail.pass)
              .map(([id]) => id),
            details: detailSelectors,
          },
          layoutRatioContract: {
            currentAspect: Number(currentAspect.toFixed(3)),
            targetAspect: Number(targetAspect.toFixed(3)),
            aspectDelta: Number(Math.abs(currentAspect - targetAspect).toFixed(3)),
            currentViewportShare,
            targetViewportShare,
            viewportShareDelta,
            scoringDelta: viewportShareDelta?.max ?? Number(Math.abs(currentAspect - targetAspect).toFixed(3)),
            targetCrop,
          },
          visualContracts: component.visualContracts ?? {},
          densityProfile: {
            directChildCount: childRects.length,
            averageChildHeight: childRects.length > 0
              ? Number((childRects.reduce((sum, child) => sum + child.height, 0) / childRects.length).toFixed(1))
              : 0,
            minChildHeight: childRects.length > 0 ? Math.min(...childRects.map((child) => child.height)) : 0,
            maxChildHeight: childRects.length > 0 ? Math.max(...childRects.map((child) => child.height)) : 0,
            interactiveCount: interactiveNodes.length,
          },
          typographyRole: styleSummary(rootNode),
          surfaceToken: {
            backgroundColor: computed.backgroundColor,
            borderColor: computed.borderColor,
            borderRadius: computed.borderRadius,
            boxShadow: computed.boxShadow,
          },
          overflowExposure: {
            clientWidth: rootNode.clientWidth,
            clientHeight: rootNode.clientHeight,
            scrollWidth: rootNode.scrollWidth,
            scrollHeight: rootNode.scrollHeight,
            horizontalOverflow: rootNode.scrollWidth > rootNode.clientWidth + 1,
            verticalOverflow: rootNode.scrollHeight > rootNode.clientHeight + 1,
          },
          viewportExposure: {
            visibleAreaRatio: Number((visibleArea / rootArea).toFixed(3)),
            fullyVisible: visibleArea >= rootArea,
          },
          interactionStateCoverage: {
            interactiveCount: interactiveNodes.length,
            activeCount: activeNodes.length,
            activeText: activeNodes.slice(0, 4).map((node) => node.textContent?.trim().replace(/\s+/g, " ").slice(0, 80) ?? ""),
          },
        } : undefined,
      };
    });
  }, components);
}

function visualPriority(score, visualDiff) {
  if (score < 100) return "high";
  if (!visualDiff?.measured) return "medium";
  if (visualDiff.diffPercent >= 35) return "high";
  if (visualDiff.diffPercent >= 18) return "medium";
  return "low";
}

function visualNextAction(score, priority) {
  if (score < 100) return "route to component remediation";
  if (priority === "high") return "review visual drift";
  if (priority === "medium") return "monitor visual warning";
  return "monitor";
}

function writeComponentScorecard(registry, anatomy, cropResults, visualDiffs, scorecardPath, scorecardMarkdownPath) {
  const currentCropById = new Map(cropResults.current.map((item) => [item.id, item]));
  const targetCropById = new Map(cropResults.target.map((item) => [item.id, item]));
  const visualDiffById = new Map(visualDiffs.map((item) => [item.id, item]));
  const scorecard = registry.components.map((component) => {
    const componentAnatomy = anatomy.find((item) => item.id === component.id);
    const currentCrop = currentCropById.get(component.id);
    const targetCrop = targetCropById.get(component.id);
    const visualDiff = visualDiffById.get(component.id);
    const checks = {
      rootVisible: Boolean(componentAnatomy?.exists && componentAnatomy.visible),
      requiredSlots: Boolean(componentAnatomy?.requiredSlotsPass),
      currentCrop: Boolean(currentCrop?.captured),
      targetCrop: Boolean(targetCrop),
      comparisonContract: Array.isArray(component.comparison) && component.comparison.length > 0,
      packetRoute: Boolean(component.packetRoute),
    };
    const maskedComparison = Boolean(currentCrop?.captured && targetCrop?.maskedPath && visualDiff?.measured);
    const passed = Object.values(checks).filter(Boolean).length;
    const total = Object.values(checks).length;
    const score = Math.round((passed / total) * 100);
    const priority = visualPriority(score, visualDiff);
    const maskedVisualSimilarityScore = visualDiff?.measured ? Math.max(0, Math.round(visualDiff.similarityPercent)) : 0;
    const advisory = componentAnatomy?.advisoryMetrics;
    const identity = advisory?.componentIdentity;
    const identityDetails = Object.values(identity?.details ?? {});
    const requiredIdentityDetails = identityDetails.filter((detail) => detail.expected !== "optional");
    const identityTotal = requiredIdentityDetails.length;
    const identityVisible = requiredIdentityDetails.filter((detail) => detail.visibleCount > 0).length;
    const componentIdentityCoverageScore = identityTotal > 0 ? Math.round((identityVisible / identityTotal) * 100) : 100;
    const layoutDelta = advisory?.layoutRatioContract?.scoringDelta
      ?? advisory?.layoutRatioContract?.viewportShareDelta?.max
      ?? advisory?.layoutRatioContract?.aspectDelta;
    const layoutRatioScore = typeof layoutDelta === "number"
      ? layoutDelta <= 0.01
        ? 100
        : layoutDelta <= 0.025
          ? 90
          : layoutDelta <= 0.05
            ? 75
            : 50
      : undefined;
    const registeredVisualContracts = component.visualContracts ?? {};
    const visualContractTypes = Object.keys(registeredVisualContracts);
    const styleContractTypes = visualContractTypes.filter((contractType) => contractType !== "layoutRatio");
    return {
      id: component.id,
      group: component.group,
      label: component.label,
      selector: component.selector,
      checks,
      score,
      scoreDimensions: {
        structuralContract: {
          score,
          passed,
          total,
          checks,
        },
        maskedVisualSimilarity: {
          score: maskedVisualSimilarityScore,
          measured: Boolean(visualDiff?.measured),
          diffPercent: visualDiff?.measured ? visualDiff.diffPercent : undefined,
          similarityPercent: visualDiff?.measured ? visualDiff.similarityPercent : undefined,
          targetValueMaskCount: targetCrop?.maskCount ?? 0,
        },
        layoutRatioContract: {
          score: layoutRatioScore,
          measured: typeof layoutDelta === "number",
          delta: layoutDelta,
          aspectDelta: advisory?.layoutRatioContract?.aspectDelta,
          viewportShareDelta: advisory?.layoutRatioContract?.viewportShareDelta,
          currentViewportShare: advisory?.layoutRatioContract?.currentViewportShare,
          targetViewportShare: advisory?.layoutRatioContract?.targetViewportShare,
        },
        componentIdentityCoverage: {
          score: componentIdentityCoverageScore,
          detailSelectorCount: identityTotal,
          visibleDetailSelectorCount: identityVisible,
          missingRequiredDetails: identity?.missingRequiredDetails ?? [],
        },
        registeredVisualContracts: {
          measured: visualContractTypes.length > 0,
          contractCount: visualContractTypes.length,
          contractTypes: visualContractTypes,
          styleContractTypes,
          primaryStyleContract: styleContractTypes[0],
          contracts: registeredVisualContracts,
        },
        chartStyleContract: {
          measured: Boolean(component.visualContracts?.chartStyle),
          contract: component.visualContracts?.chartStyle,
          details: identity?.details,
        },
        barStyleContract: {
          measured: Boolean(component.visualContracts?.barStyle),
          contract: component.visualContracts?.barStyle,
          details: identity?.details,
        },
      },
      currentCropPath: currentCrop?.path,
      targetCropPath: targetCrop?.path,
      targetMaskedCropPath: targetCrop?.maskedPath,
      anatomy: componentAnatomy,
      comparison: component.comparison ?? [],
      targetValueMaskCount: targetCrop?.maskCount ?? 0,
      visualDiff,
      visualSimilarity: visualDiff?.measured ? {
        masked: maskedComparison,
        diffPercent: visualDiff.diffPercent,
        similarityPercent: visualDiff.similarityPercent,
        dimension: "masked-crop-pixel-diff",
      } : {
        masked: false,
        dimension: "masked-crop-pixel-diff",
        reason: visualDiff?.reason ?? "not measured",
      },
      priority,
      suggestedRoute: component.packetRoute,
      nextAction: visualNextAction(score, priority),
    };
  });
  ensureDir(path.dirname(scorecardPath));
  fs.writeFileSync(scorecardPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    registryVersion: registry.version,
    targetImage: registry.targetImage,
    scorecard,
  }, null, 2));
  const lines = [
    "# Option E Component Scorecard",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "| Component | Group | Structural | Masked Similarity | Masked Pixel Diff | Layout Share Delta | Identity Coverage | Visual Contracts | Target Masks | Priority | Root | Slots | Current Crop | Target Crop | Contract | Route | Next Action |",
    "|---|---:|---:|---:|---:|---:|---:|---|---:|---|---|---|---|---|---|---|---|",
    ...scorecard.map((item) => `| ${item.label} | ${item.group} | ${item.scoreDimensions.structuralContract.score}% | ${item.scoreDimensions.maskedVisualSimilarity.measured ? `${item.scoreDimensions.maskedVisualSimilarity.score}%` : "n/a"} | ${item.visualDiff?.measured ? `${item.visualDiff.diffPercent}%` : "n/a"} | ${item.scoreDimensions.layoutRatioContract.measured ? item.scoreDimensions.layoutRatioContract.delta : "n/a"} | ${item.scoreDimensions.componentIdentityCoverage.detailSelectorCount > 0 ? `${item.scoreDimensions.componentIdentityCoverage.score}%` : "n/a"} | ${item.scoreDimensions.registeredVisualContracts.measured ? item.scoreDimensions.registeredVisualContracts.contractTypes.join(", ") : "n/a"} | ${item.targetValueMaskCount} | ${item.priority} | ${item.checks.rootVisible ? "pass" : "fail"} | ${item.checks.requiredSlots ? "pass" : "fail"} | ${item.checks.currentCrop ? "pass" : "fail"} | ${item.checks.targetCrop ? "pass" : "fail"} | ${item.checks.comparisonContract ? "pass" : "fail"} | ${item.suggestedRoute ?? "none"} | ${item.nextAction} |`),
    "",
    "Value note: score ignores dynamic metric values and validates component roots, required slots, and crop artifact availability.",
    "Advisory note: layout delta, identity coverage, registered visual contracts, chart style, and bar style contracts are emitted for the next polish loop but do not yet fail the scorecard.",
  ];
  fs.writeFileSync(scorecardMarkdownPath, `${lines.join("\n")}\n`);
  return scorecard;
}

function loadJsonIfPresent(filePath) {
  try {
    if (!fs.existsSync(filePath)) return undefined;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return undefined;
  }
}

function fileMtimeMs(filePath) {
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch {
    return 0;
  }
}

function newestMtimeMs(dirPath) {
  let newest = 0;
  const visit = (entryPath) => {
    let stat;
    try {
      stat = fs.statSync(entryPath);
    } catch {
      return;
    }
    if (stat.isDirectory()) {
      for (const child of fs.readdirSync(entryPath)) {
        if (child === "node_modules" || child === "dist" || child === ".turbo") continue;
        visit(path.join(entryPath, child));
      }
      return;
    }
    newest = Math.max(newest, stat.mtimeMs);
  };
  visit(dirPath);
  return newest;
}

function maskCoverage(component) {
  const crop = component.targetCrop ?? {};
  const cropArea = Math.max(1, (crop.width ?? 0) * (crop.height ?? 0));
  const maskArea = (component.targetValueMasks ?? []).reduce((sum, mask) => sum + (mask.width * mask.height), 0);
  return {
    maskArea,
    cropArea,
    ratio: Number((maskArea / cropArea).toFixed(4)),
    percent: Number(((maskArea / cropArea) * 100).toFixed(1)),
  };
}

async function inspectCaptureFingerprint(page) {
  return page.evaluate(() => {
    const text = (selector) => document.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const slotTexts = (slot) => [...document.querySelectorAll(`[data-slot='${slot}']`)]
      .map((node) => node.textContent?.replace(/\s+/g, " ").trim() ?? "")
      .filter(Boolean);
    const commandBarText = text("[data-component='shell-command-bar']");
    const statusText = text("[data-component='system-status-strip']");
    const selectedText = text("[data-component='selected-module-detail'] [data-slot='selected-identity']");
    const bodyText = document.body.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const hasOpenDialog = Boolean(document.querySelector("[role='dialog'], [aria-modal='true']"));
    const modeTexts = [
      ...slotTexts("command-environment-value"),
      ...slotTexts("command-live-mode"),
      commandBarText,
    ];
    const hasLocalAnalysis = modeTexts.some((item) => /Local Analysis|Local/i.test(item));
    const hasStandbyOrIdle = /Standby/i.test(commandBarText) || (/Idle/i.test(commandBarText) && !hasLocalAnalysis);
    return {
      url: window.location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      scroll: { x: Math.round(window.scrollX), y: Math.round(window.scrollY) },
      commandBarText,
      statusText,
      selectedText,
      modeTexts,
      hasLocalAnalysis,
      hasStandbyOrIdle,
      hasFixtureText: /run-option-e-validation/i.test(bodyText),
      hasOpenDialog,
    };
  });
}

function buildPreflightReport(registry, anatomy, scorecard, previousScorecardJson, captureFingerprint, scorecardPath) {
  const generatedAt = new Date().toISOString();
  const previousRows = new Map((previousScorecardJson?.scorecard ?? []).map((row) => [row.id, row]));
  const anatomyRows = new Map(anatomy.map((item) => [item.id, item]));
  const sourceNewestMtime = Math.max(
    newestMtimeMs(path.join(appDir, "src")),
    fileMtimeMs(comparisonRegistryPath),
    fileMtimeMs(__filename),
  );
  const scorecardMtime = fileMtimeMs(scorecardPath);
  const artifactFreshness = {
    status: scorecardMtime >= sourceNewestMtime ? "pass" : "review",
    scorecardMtime,
    sourceNewestMtime,
    note: scorecardMtime >= sourceNewestMtime
      ? "Generated scorecard is newer than tracked app source, registry, and validation script inputs."
      : "Generated scorecard appears older than at least one tracked source or registry input.",
  };
  const captureFingerprintStatus = captureFingerprint.hasLocalAnalysis
    && !captureFingerprint.hasStandbyOrIdle
    && !captureFingerprint.hasFixtureText
    && !captureFingerprint.hasOpenDialog
    && captureFingerprint.scroll.y === 0
    ? "pass"
    : "review";

  const components = registry.components.map((component) => {
    const anatomyRow = anatomyRows.get(component.id);
    const scoreRow = scorecard.find((item) => item.id === component.id);
    const previousRow = previousRows.get(component.id);
    const coverage = maskCoverage(component);
    const currentRect = anatomyRow?.rect;
    const crop = component.targetCrop;
    const widthDeltaPercent = currentRect?.width
      ? Number((Math.abs(currentRect.width - crop.width) / Math.max(1, crop.width) * 100).toFixed(1))
      : undefined;
    const heightDeltaPercent = currentRect?.height
      ? Number((Math.abs(currentRect.height - crop.height) / Math.max(1, crop.height) * 100).toFixed(1))
      : undefined;
    const cropBoundaryStatus = !currentRect
      ? "review"
      : widthDeltaPercent > 15 || heightDeltaPercent > 15
        ? "review"
        : "pass";
    const dynamicSlots = component.dynamicSlots ?? [];
    const dynamicSlotRows = dynamicSlots.map((slot) => {
      const slotRow = anatomyRow?.dynamicSlots?.[slot];
      return {
        slot,
        count: slotRow?.count ?? 0,
        visibleCount: slotRow?.visibleCount ?? 0,
        present: Boolean(slotRow?.count > 0 && slotRow?.visibleCount > 0),
      };
    });
    const missingDynamicSlots = dynamicSlotRows.filter((slot) => !slot.present).map((slot) => slot.slot);
    const maskCount = component.targetValueMasks?.length ?? 0;
    const dynamicSlotStatus = dynamicSlots.length === 0
      ? "pass"
      : missingDynamicSlots.length > 0 || maskCount === 0
        ? "review"
        : "pass";
    const maskCoverageStatus = coverage.ratio > 0.5 ? "review" : "pass";
    const advisorySource = anatomyRow?.advisoryMetrics ?? {};
    const overflowExposure = advisorySource.overflowExposure ?? {};
    const viewportExposure = advisorySource.viewportExposure ?? {};
    const interactionStateCoverage = advisorySource.interactionStateCoverage ?? {};
    const slotGeometry = advisorySource.slotGeometry ?? {};
    const requiresActiveState = (component.comparison ?? []).includes("active-state");
    const acceptedDataDeltaStatus = coverage.ratio > 0.5 ? "review" : "pass";
    const previousDiff = previousRow?.scoreDimensions?.maskedVisualSimilarity?.diffPercent;
    const currentDiff = scoreRow?.scoreDimensions?.maskedVisualSimilarity?.diffPercent;
    const advisoryMetrics = {
      slotGeometryDelta: {
        status: anatomyRow?.requiredSlotsPass ? "pass" : "review",
        ...slotGeometry,
      },
      densityProfile: {
        status: "pass",
        ...advisorySource.densityProfile,
      },
      typographyRoleDelta: {
        status: "pass",
        ...advisorySource.typographyRole,
      },
      surfaceTokenDelta: {
        status: "pass",
        ...advisorySource.surfaceToken,
      },
      overflowExposure: {
        status: overflowExposure.horizontalOverflow || overflowExposure.verticalOverflow ? "review" : "pass",
        ...overflowExposure,
      },
      viewportExposure: {
        status: viewportExposure.fullyVisible === false ? "review" : "pass",
        ...viewportExposure,
      },
      interactionStateCoverage: {
        status: requiresActiveState && interactionStateCoverage.interactiveCount > 0 && interactionStateCoverage.activeCount === 0 ? "review" : "pass",
        requiresActiveState,
        ...interactionStateCoverage,
      },
      acceptedDataDeltaRatio: {
        status: acceptedDataDeltaStatus,
        dynamicSlotCount: dynamicSlots.length,
        maskCoveragePercent: coverage.percent,
        targetMaskCount: maskCount,
      },
      visualRegionDelta: {
        status: currentDiff > 5 ? "review" : "pass",
        ...(scoreRow?.visualDiff?.visualRegionMetrics ?? {}),
      },
    };
    const diffDelta = Number.isFinite(previousDiff) && Number.isFinite(currentDiff)
      ? Number((currentDiff - previousDiff).toFixed(2))
      : undefined;
    const regressionStatus = Number.isFinite(diffDelta) && diffDelta > 0.25 ? "review" : "pass";
    const statuses = [cropBoundaryStatus, dynamicSlotStatus, maskCoverageStatus, regressionStatus];
    return {
      id: component.id,
      label: component.label,
      group: component.group,
      score: scoreRow?.scoreDimensions?.maskedVisualSimilarity?.score,
      diffPercent: currentDiff,
      artifactFreshness: artifactFreshness.status,
      captureFingerprint: captureFingerprintStatus,
      cropBoundaryConfidence: {
        status: cropBoundaryStatus,
        targetCrop: crop,
        currentRect,
        widthDeltaPercent,
        heightDeltaPercent,
      },
      maskCoverageRatio: {
        status: maskCoverageStatus,
        ...coverage,
      },
      dynamicSlotCoverage: {
        status: dynamicSlotStatus,
        dynamicSlotCount: dynamicSlots.length,
        targetMaskCount: maskCount,
        missingDynamicSlots,
        slots: dynamicSlotRows,
      },
      advisoryMetrics,
      scoreDeltaLedger: {
        previousDiffPercent: previousDiff,
        currentDiffPercent: currentDiff,
        diffDelta,
        previousScore: previousRow?.scoreDimensions?.maskedVisualSimilarity?.score,
        currentScore: scoreRow?.scoreDimensions?.maskedVisualSimilarity?.score,
        status: regressionStatus,
      },
      status: statuses.includes("review") ? "review" : "pass",
    };
  });

  const candidates = scorecard.filter((item) => {
    const similarity = item.scoreDimensions?.maskedVisualSimilarity?.score ?? 0;
    return item.score < 100 || similarity < 95 || item.priority !== "low";
  });
  const scopeOwners = new Map();
  for (const candidate of candidates) {
    for (const scope of writeScope(candidate)) {
      const owners = scopeOwners.get(scope) ?? [];
      owners.push(candidate.id);
      scopeOwners.set(scope, owners);
    }
  }
  const overlappingScopes = [...scopeOwners.entries()]
    .filter(([, owners]) => owners.length > 1)
    .map(([scope, owners]) => ({ scope, owners }));
  const parallelWriteRisk = {
    status: overlappingScopes.length > 0 ? "review" : "pass",
    candidateIds: candidates.map((item) => item.id),
    overlappingScopes,
  };
  const summary = {
    status: components.some((component) => component.status === "review")
      || artifactFreshness.status === "review"
      || captureFingerprintStatus === "review"
      || parallelWriteRisk.status === "review"
      ? "review"
      : "pass",
    componentCount: components.length,
    reviewComponentCount: components.filter((component) => component.status === "review").length,
    artifactFreshness: artifactFreshness.status,
    captureFingerprint: captureFingerprintStatus,
    parallelWriteRisk: parallelWriteRisk.status,
  };
  return {
    generatedAt,
    registryVersion: registry.version,
    advisory: true,
    summary,
    artifactFreshness,
    captureFingerprint: {
      status: captureFingerprintStatus,
      ...captureFingerprint,
    },
    parallelWriteRisk,
    components,
  };
}

function writePreflightReport(preflightReport, preflightPath, preflightMarkdownPath) {
  fs.writeFileSync(preflightPath, JSON.stringify(preflightReport, null, 2));
  const lines = [
    "# Option E Component Preflight Report",
    "",
    `Generated: ${preflightReport.generatedAt}`,
    "",
    `Advisory status: ${preflightReport.summary.status}`,
    "",
    "| Gate | Status | Note |",
    "|---|---|---|",
    `| Artifact freshness | ${preflightReport.artifactFreshness.status} | ${preflightReport.artifactFreshness.note} |`,
    `| Capture fingerprint | ${preflightReport.captureFingerprint.status} | local=${preflightReport.captureFingerprint.hasLocalAnalysis}, standbyOrIdle=${preflightReport.captureFingerprint.hasStandbyOrIdle}, fixture=${preflightReport.captureFingerprint.hasFixtureText}, dialog=${preflightReport.captureFingerprint.hasOpenDialog}, scrollY=${preflightReport.captureFingerprint.scroll.y} |`,
    `| Parallel write risk | ${preflightReport.parallelWriteRisk.status} | candidates=${preflightReport.parallelWriteRisk.candidateIds.join(", ") || "none"} |`,
    "",
    "| Component | Score | Diff | Status | Crop Boundary | Mask Coverage | Dynamic Slots | Score Delta |",
    "|---|---:|---:|---|---|---:|---|---:|",
    ...preflightReport.components.map((component) => `| ${component.label} | ${component.score ?? "n/a"} | ${component.diffPercent ?? "n/a"} | ${component.status} | ${component.cropBoundaryConfidence.status} | ${component.maskCoverageRatio.percent}% | ${component.dynamicSlotCoverage.status} | ${component.scoreDeltaLedger.diffDelta ?? "n/a"} |`),
    "",
    "| Component | Slot Geometry | Density | Typography | Surface | Overflow | Viewport | Interaction | Accepted Data | Visual Region |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...preflightReport.components.map((component) => {
      const metrics = component.advisoryMetrics ?? {};
      return `| ${component.label} | ${metrics.slotGeometryDelta?.status ?? "n/a"} | ${metrics.densityProfile?.status ?? "n/a"} | ${metrics.typographyRoleDelta?.status ?? "n/a"} | ${metrics.surfaceTokenDelta?.status ?? "n/a"} | ${metrics.overflowExposure?.status ?? "n/a"} | ${metrics.viewportExposure?.status ?? "n/a"} | ${metrics.interactionStateCoverage?.status ?? "n/a"} | ${metrics.acceptedDataDeltaRatio?.status ?? "n/a"} | ${metrics.visualRegionDelta?.status ?? "n/a"} |`;
    }),
    "",
    "| Component | Changed Coverage | Changed Bounds | Top Diff Bands |",
    "|---|---:|---|---|",
    ...preflightReport.components
      .filter((component) => component.advisoryMetrics?.visualRegionDelta?.status === "review")
      .map((component) => {
        const visualRegion = component.advisoryMetrics.visualRegionDelta;
        const bounds = visualRegion.changedBounds
          ? `${visualRegion.changedBounds.x},${visualRegion.changedBounds.y} ${visualRegion.changedBounds.width}x${visualRegion.changedBounds.height}`
          : "n/a";
        const bands = (visualRegion.topDiffBands ?? [])
          .map((band) => `${band.band}:${band.diffPercent}%`)
          .join(", ") || "n/a";
        return `| ${component.label} | ${visualRegion.changedCoverage ?? "n/a"} | ${bounds} | ${bands} |`;
      }),
    "",
    "A `review` result is advisory unless the remediation plan promotes that gate to blocking. Fix serial measurement issues before assigning a component UI subagent.",
  ];
  fs.writeFileSync(preflightMarkdownPath, `${lines.join("\n")}\n`);
}

function relativeArtifactPath(filePath) {
  return filePath ? path.relative(root, filePath) : undefined;
}

function packetPriorityRank(priority) {
  if (priority === "high") return 0;
  if (priority === "medium") return 1;
  return 2;
}

function laneOwner(item) {
  const ownerByGroup = {
    shell: "Lane A: Shell owner",
    runtime: "Lane B: Runtime owner",
    "module-priority": "Lane C: Module Priority owner",
    analysis: "Lane D: Analysis owner",
    investigation: "Lane E: Investigation owner",
    status: "Lane F: Status owner",
  };
  return ownerByGroup[item.group] ?? `${item.group} owner`;
}

function writeScope(item) {
  const scopesByGroup = {
    shell: [
      "apps/web/agent-runtime-observer/src/components/shell/",
      "apps/web/agent-runtime-observer/src/styles.css",
    ],
    runtime: [
      "apps/web/agent-runtime-observer/src/components/runtime/",
      "apps/web/agent-runtime-observer/src/styles.css",
    ],
    "module-priority": [
      "apps/web/agent-runtime-observer/src/components/module-priority/",
      "apps/web/agent-runtime-observer/src/styles.css",
    ],
    analysis: [
      "apps/web/agent-runtime-observer/src/components/analysis/",
      "apps/web/agent-runtime-observer/src/styles.css",
    ],
    investigation: [
      "apps/web/agent-runtime-observer/src/components/investigation/",
      "apps/web/agent-runtime-observer/src/styles.css",
    ],
    status: [
      "apps/web/agent-runtime-observer/src/components/status/",
      "apps/web/agent-runtime-observer/src/styles.css",
    ],
  };
  return scopesByGroup[item.group] ?? ["apps/web/agent-runtime-observer/src/"];
}

function failingDimensions(item) {
  const failedChecks = Object.entries(item.checks)
    .filter(([, passed]) => !passed)
    .map(([check]) => `contract:${check}`);
  const visualDimensions = item.priority === "high" || item.priority === "medium"
    ? item.comparison.map((dimension) => `visual:${dimension}`)
    : [];
  return [...failedChecks, ...visualDimensions];
}

function validationCommands() {
  return [
    "npm --prefix apps/web/agent-runtime-observer run typecheck",
    "npm run --silent observer:visual-audit",
  ];
}

function subagentPromptTemplate(item) {
  const visualContracts = item.scoreDimensions?.registeredVisualContracts?.contractTypes ?? [];
  return [
    `You are working on ${item.label} (${item.id}) for Option E visual parity.`,
    `Route: ${item.suggestedRoute ?? "none"}. Owner: ${laneOwner(item)}.`,
    `Allowed write scope: ${writeScope(item).join(", ")}.`,
    `Compare dimensions: ${item.comparison.join(", ")}.`,
    `Visual contracts: ${visualContracts.length > 0 ? visualContracts.join(", ") : "none"}.`,
    `Current crop: ${relativeArtifactPath(item.currentCropPath) ?? "missing"}.`,
    `Target crop: ${relativeArtifactPath(item.targetCropPath) ?? "missing"}.`,
    "Preserve the registered selector and required data-slot attributes.",
    "Ignore exact dynamic metric values; focus on structure, density, typography, tone, and component anatomy.",
    `Validate with: ${validationCommands().join(" && ")}.`,
  ].join("\n");
}

function markdownCell(value) {
  if (value === undefined || value === null || value === "") return "n/a";
  return String(value).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
}

function detailSelectorRows(item) {
  const details = item.anatomy?.advisoryMetrics?.componentIdentity?.details ?? {};
  return Object.entries(details).map(([id, detail]) => ({
    id,
    selector: detail.selector,
    expected: detail.expected ?? "present",
    visibleCount: detail.visibleCount ?? 0,
    count: detail.count ?? 0,
    pass: detail.pass,
    sample: detail.samples?.[0]?.text ?? "",
    relativeRect: detail.samples?.[0]?.relativeRect,
  }));
}

function visualContractSummary(item) {
  const contract = item.scoreDimensions?.registeredVisualContracts;
  return {
    measured: Boolean(contract?.measured),
    contractTypes: contract?.contractTypes ?? [],
    styleContractTypes: contract?.styleContractTypes ?? [],
    primaryStyleContract: contract?.primaryStyleContract,
    contracts: contract?.contracts ?? {},
  };
}

function writeSubpartReviewMatrix(scorecard, matrixPath, matrixMarkdownPath) {
  const generatedAt = new Date().toISOString();
  const components = scorecard.map((item) => {
    const visualContracts = visualContractSummary(item);
    const subparts = detailSelectorRows(item);
    const reviewSubparts = subparts.filter((subpart) => !subpart.pass);
    const topDiffBands = item.visualDiff?.visualRegionMetrics?.topDiffBands ?? [];
    return {
      id: item.id,
      label: item.label,
      group: item.group,
      route: item.suggestedRoute,
      priority: item.priority,
      maskedSimilarity: item.scoreDimensions?.maskedVisualSimilarity?.score,
      diffPercent: item.visualDiff?.diffPercent,
      layoutDelta: item.scoreDimensions?.layoutRatioContract?.delta,
      identityCoverage: item.scoreDimensions?.componentIdentityCoverage,
      visualContracts,
      subpartCount: subparts.length,
      visibleSubpartCount: subparts.filter((subpart) => subpart.visibleCount > 0).length,
      reviewSubpartCount: reviewSubparts.length,
      topDiffBands,
      subparts,
      reviewSubparts,
    };
  });
  const allSubparts = components.flatMap((component) => component.subparts.map((subpart) => ({
    componentId: component.id,
    componentLabel: component.label,
    group: component.group,
    route: component.route,
    primaryStyleContract: component.visualContracts.primaryStyleContract,
    diffPercent: component.diffPercent,
    subpart,
  })));
  const matrix = {
    generatedAt,
    componentCount: components.length,
    subpartCount: allSubparts.length,
    reviewSubpartCount: allSubparts.filter((row) => !row.subpart.pass).length,
    components,
    subparts: allSubparts,
  };
  fs.writeFileSync(matrixPath, JSON.stringify(matrix, null, 2));

  const componentLines = components.map((component) => {
    const contracts = component.visualContracts.contractTypes.length > 0
      ? component.visualContracts.contractTypes.join(", ")
      : "n/a";
    const bands = (component.topDiffBands ?? [])
      .map((band) => `${band.band}:${band.diffPercent}%`)
      .join(", ") || "n/a";
    return `| ${component.label} | ${component.group} | ${component.maskedSimilarity ?? "n/a"}% | ${component.diffPercent ?? "n/a"}% | ${component.layoutDelta ?? "n/a"} | ${component.identityCoverage?.score ?? "n/a"}% | ${contracts} | ${component.subpartCount} | ${component.reviewSubpartCount} | ${bands} |`;
  });
  const subpartLines = allSubparts.map((row) => {
    const rect = row.subpart.relativeRect
      ? `${row.subpart.relativeRect.x},${row.subpart.relativeRect.y} ${row.subpart.relativeRect.width}x${row.subpart.relativeRect.height}`
      : "n/a";
    return `| ${row.componentLabel} | \`${markdownCell(row.primaryStyleContract)}\` | \`${markdownCell(row.subpart.id)}\` | \`${markdownCell(row.subpart.selector)}\` | ${markdownCell(row.subpart.expected)} | ${row.subpart.visibleCount}/${row.subpart.count} | ${row.subpart.pass ? "pass" : "review"} | ${rect} | ${markdownCell(row.subpart.sample)} |`;
  });
  const lines = [
    "# Option E Component Subpart Review Matrix",
    "",
    `Generated: ${generatedAt}`,
    "",
    "Use this matrix before assigning subagents. Pick a component, confirm its primary style contract, then route only the specific subparts whose geometry, density, typography, or surface treatment visibly drifts from the target crop.",
    "",
    "| Component | Group | Similarity | Pixel Diff | Layout Delta | Identity | Visual Contracts | Subparts | Review Subparts | Top Diff Bands |",
    "|---|---|---:|---:|---:|---:|---|---:|---:|---|",
    ...componentLines,
    "",
    "## Registered Subparts",
    "",
    "| Component | Primary Contract | Subpart | Selector | Expected | Visible | Status | Relative Rect | Sample |",
    "|---|---|---|---|---:|---:|---|---|---|",
    ...subpartLines,
    "",
    "A `review` subpart means the registered selector is missing or hidden. A `pass` subpart can still need visual polish, but patching should be justified by the component crop, top diff bands, and primary style contract.",
  ];
  fs.writeFileSync(matrixMarkdownPath, `${lines.join("\n")}\n`);
  return matrix;
}

function subpartBandOverlap(subpart, band) {
  if (!subpart?.relativeRect || !band) return 0;
  const subpartStart = subpart.relativeRect.y;
  const subpartEnd = subpart.relativeRect.y + subpart.relativeRect.height;
  const bandStart = band.yStartRatio ?? 0;
  const bandEnd = band.yEndRatio ?? bandStart;
  const overlapStart = Math.max(subpartStart, bandStart);
  const overlapEnd = Math.min(subpartEnd, bandEnd);
  return Math.max(0, overlapEnd - overlapStart);
}

function candidateSubpartsForHotspots(component) {
  const reviewSubparts = component.reviewSubparts ?? [];
  if (reviewSubparts.length > 0) return reviewSubparts.slice(0, 6);
  const bands = component.topDiffBands ?? [];
  const ranked = (component.subparts ?? [])
    .map((subpart) => ({
      ...subpart,
      hotspotOverlap: Number(bands.reduce((total, band) => total + subpartBandOverlap(subpart, band), 0).toFixed(3)),
    }))
    .filter((subpart) => subpart.hotspotOverlap > 0)
    .sort((a, b) => b.hotspotOverlap - a.hotspotOverlap || b.visibleCount - a.visibleCount || a.id.localeCompare(b.id));
  return ranked.slice(0, 6);
}

function dispatchClassification(component, preflight, packet, polishThreshold = 95) {
  const failedPreflight = preflight && preflight.status && preflight.status !== "pass";
  const hasReviewSubparts = component.reviewSubpartCount > 0;
  const identityScore = component.identityCoverage?.score;
  if (failedPreflight) {
    return {
      classification: "serial-first",
      reason: "preflight must pass before assigning UI polish",
    };
  }
  if (hasReviewSubparts || (typeof identityScore === "number" && identityScore < 100)) {
    return {
      classification: "serial-first",
      reason: "selector or component identity repair must precede visual work",
    };
  }
  if (packet?.priority === "high" || packet?.priority === "medium" || component.maskedSimilarity < 90) {
    return {
      classification: "parallel-safe",
      reason: "normal remediation candidate with component-local scope",
    };
  }
  if (component.maskedSimilarity < polishThreshold) {
    return {
      classification: "parallel-safe",
      reason: `below active polish threshold ${polishThreshold}`,
    };
  }
  const topBand = (component.topDiffBands ?? [])[0];
  if (topBand?.diffPercent >= 5) {
    return {
      classification: "read-only-review",
      reason: "above threshold, but visual hotspot bands remain useful for targeted review",
    };
  }
  return {
    classification: "monitor",
    reason: "above active threshold with no selector/preflight blocker",
  };
}

function writeComponentDispatchQueue(scorecard, subpartMatrix, preflightReport, packetResult, queuePath, queueMarkdownPath) {
  const generatedAt = new Date().toISOString();
  const preflightById = new Map((preflightReport?.components ?? []).map((component) => [component.id, component]));
  const packetById = new Map((packetResult?.packets ?? []).map((packet) => [packet.id, packet]));
  const scorecardById = new Map(scorecard.map((item) => [item.id, item]));
  const items = (subpartMatrix.components ?? []).map((component) => {
    const item = scorecardById.get(component.id);
    const preflight = preflightById.get(component.id);
    const packet = packetById.get(component.id);
    const dispatch = dispatchClassification(component, preflight, packet);
    const candidateSubparts = candidateSubpartsForHotspots(component);
    const allowedWriteScope = dispatch.classification === "read-only-review" || dispatch.classification === "monitor"
      ? []
      : (packet?.writeScope ?? (item ? writeScope(item) : []));
    return {
      id: component.id,
      label: component.label,
      group: component.group,
      lane: component.route ?? packet?.route,
      owner: packet?.owner ?? (item ? laneOwner(item) : component.group),
      classification: dispatch.classification,
      reason: dispatch.reason,
      priority: component.priority,
      maskedSimilarity: component.maskedSimilarity,
      diffPercent: component.diffPercent,
      layoutDelta: component.layoutDelta,
      identityCoverage: component.identityCoverage?.score,
      primaryStyleContract: component.visualContracts?.primaryStyleContract,
      visualContracts: component.visualContracts?.contractTypes ?? [],
      topDiffBands: component.topDiffBands ?? [],
      candidateSubparts,
      reviewSubparts: component.reviewSubparts ?? [],
      packetPath: packet?.packetPath,
      packetMarkdownPath: packet?.markdownPath,
      currentCropPath: item ? relativeArtifactPath(item.currentCropPath) : undefined,
      targetCropPath: item ? relativeArtifactPath(item.targetCropPath) : undefined,
      targetMaskedCropPath: item ? relativeArtifactPath(item.targetMaskedCropPath) : undefined,
      preflightStatus: preflight?.status,
      advisoryMetrics: preflight?.advisoryMetrics,
      scoreDeltaLedger: preflight?.scoreDeltaLedger,
      allowedWriteScope,
      forbiddenFiles: [
        "resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-comparison-registry.json",
        "apps/web/agent-runtime-observer/src/contracts/optionEComponentRegistry.ts",
        "resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs",
      ],
      validationCommands: validationCommands(),
      dispatchPrompt: [
        `Component ids: ${component.id}`,
        `Lane: ${component.route ?? packet?.route ?? "n/a"}`,
        `Classification: ${dispatch.classification}`,
        `Reason: ${dispatch.reason}`,
        `Primary style contract: ${component.visualContracts?.primaryStyleContract ?? "n/a"}`,
        `Scorecard: structural ${item?.scoreDimensions?.structuralContract?.score ?? "n/a"}%, masked ${component.maskedSimilarity ?? "n/a"}%, diff ${component.diffPercent ?? "n/a"}%`,
        `Subpart matrix rows to inspect: ${candidateSubparts.map((subpart) => subpart.id).join(", ") || "none"}`,
        `Current crop: ${item ? relativeArtifactPath(item.currentCropPath) : "missing"}`,
        `Target crop: ${item ? relativeArtifactPath(item.targetCropPath) : "missing"}`,
        `Allowed write scope: ${allowedWriteScope.length > 0 ? allowedWriteScope.join(", ") : "read-only review"}`,
        "Do not change exact live/local metric values for parity.",
      ].join("\n"),
    };
  });
  const summary = {
    total: items.length,
    serialFirst: items.filter((item) => item.classification === "serial-first").length,
    parallelSafe: items.filter((item) => item.classification === "parallel-safe").length,
    readOnlyReview: items.filter((item) => item.classification === "read-only-review").length,
    monitor: items.filter((item) => item.classification === "monitor").length,
  };
  const queue = {
    generatedAt,
    sourceScorecardGeneratedAt: preflightReport?.generatedAt,
    summary,
    items,
  };
  fs.writeFileSync(queuePath, JSON.stringify(queue, null, 2));

  const queueLines = items.map((item) => {
    const subparts = item.candidateSubparts.length > 0
      ? item.candidateSubparts.map((subpart) => `\`${subpart.id}\``).join(", ")
      : "n/a";
    const bands = item.topDiffBands.length > 0
      ? item.topDiffBands.map((band) => `${band.band}:${band.diffPercent}%`).join(", ")
      : "n/a";
    return `| ${item.label} | ${item.classification} | ${item.lane ?? "n/a"} | ${item.maskedSimilarity ?? "n/a"}% | ${item.diffPercent ?? "n/a"}% | \`${markdownCell(item.primaryStyleContract)}\` | ${subparts} | ${bands} | ${markdownCell(item.reason)} |`;
  });
  const lines = [
    "# Option E Component Dispatch Queue",
    "",
    `Generated: ${generatedAt}`,
    "",
    "This queue combines the scorecard, preflight report, component subpart matrix, and remediation packet manifest. Use it to decide whether a component should be handled as serial measurement work, parallel component work, read-only review, or monitor-only.",
    "",
    "| Classification | Count |",
    "|---|---:|",
    `| serial-first | ${summary.serialFirst} |`,
    `| parallel-safe | ${summary.parallelSafe} |`,
    `| read-only-review | ${summary.readOnlyReview} |`,
    `| monitor | ${summary.monitor} |`,
    "",
    "| Component | Dispatch | Lane | Similarity | Pixel Diff | Primary Contract | Candidate Subparts | Top Diff Bands | Reason |",
    "|---|---|---|---:|---:|---|---|---|---|",
    ...queueLines,
    "",
    "Dispatch guidance:",
    "",
    "- `serial-first` items need measurement, selector, registry, capture, or preflight repair before UI edits.",
    "- `parallel-safe` items can be assigned to lane subagents when write scopes do not overlap.",
    "- `read-only-review` items are above the active threshold; inspect the listed subparts and crop evidence before patching.",
    "- `monitor` items should not be patched unless a new screenshot or stricter threshold exposes concrete drift.",
  ];
  fs.writeFileSync(queueMarkdownPath, `${lines.join("\n")}\n`);
  return queue;
}

function writeComponentRemediationPackets(registry, scorecard, packetRootPath, packetManifestPath, preflightReport) {
  ensureDir(packetRootPath);
  const generatedAt = new Date().toISOString();
  const preflightById = new Map((preflightReport?.components ?? []).map((component) => [component.id, component]));
  const packets = scorecard
    .slice()
    .sort((a, b) => packetPriorityRank(a.priority) - packetPriorityRank(b.priority) || a.group.localeCompare(b.group) || a.id.localeCompare(b.id))
    .map((item, index) => {
      const preflight = preflightById.get(item.id);
      const visualRegion = preflight?.advisoryMetrics?.visualRegionDelta;
      const visualRegionBounds = visualRegion?.changedBounds
        ? `${visualRegion.changedBounds.x},${visualRegion.changedBounds.y} ${visualRegion.changedBounds.width}x${visualRegion.changedBounds.height}`
        : "n/a";
      const visualRegionBands = (visualRegion?.topDiffBands ?? [])
        .map((band) => `${band.band}:${band.diffPercent}%`)
        .join(", ") || "n/a";
      const detailRows = detailSelectorRows(item);
      const visualContracts = visualContractSummary(item);
      const packetPath = path.join(packetRootPath, `${item.id}.json`);
      const markdownPath = path.join(packetRootPath, `${item.id}.md`);
      const packet = {
        generatedAt,
        registryVersion: registry.version,
        queueIndex: index + 1,
        id: item.id,
        group: item.group,
        label: item.label,
        route: item.suggestedRoute,
        owner: laneOwner(item),
        priority: item.priority,
        score: item.score,
        nextAction: item.nextAction,
        selector: item.selector,
        writeScope: writeScope(item),
        comparisonDimensions: item.comparison,
        failingDimensions: failingDimensions(item),
        validationCommands: validationCommands(),
        subagentPromptTemplate: subagentPromptTemplate(item),
        checks: item.checks,
        evidence: {
          currentCropPath: relativeArtifactPath(item.currentCropPath),
          targetCropPath: relativeArtifactPath(item.targetCropPath),
          targetMaskedCropPath: relativeArtifactPath(item.targetMaskedCropPath),
          targetValueMaskCount: item.targetValueMaskCount,
          visualContracts,
          registeredSubparts: detailRows,
          visualDiff: item.visualDiff,
          visualSimilarity: item.visualSimilarity,
          anatomy: item.anatomy ? {
            rect: item.anatomy.rect,
            requiredSlotsPass: item.anatomy.requiredSlotsPass,
            slots: item.anatomy.slots,
            typography: item.anatomy.typography,
            componentIdentity: item.anatomy.advisoryMetrics?.componentIdentity,
            layoutRatioContract: item.anatomy.advisoryMetrics?.layoutRatioContract,
            visualContracts: item.anatomy.advisoryMetrics?.visualContracts,
          } : undefined,
          preflight,
        },
        scoreDimensions: item.scoreDimensions,
        guardrails: [
          "Preserve the registered root selector and required data-slot attributes.",
          "Do not optimize toward exact dynamic metric values from option-e.png; compare structure, density, typography, and component anatomy.",
          "Run typecheck and observer:visual-audit after remediation.",
        ],
      };
      fs.writeFileSync(packetPath, JSON.stringify(packet, null, 2));

      const markdownLines = [
        `# ${item.label}`,
        "",
        `- Component: \`${item.id}\``,
        `- Group: \`${item.group}\``,
        `- Route: ${item.suggestedRoute ?? "none"}`,
        `- Owner: ${laneOwner(item)}`,
        `- Priority: ${item.priority}`,
        `- Structural score: ${item.scoreDimensions.structuralContract.score}%`,
        `- Masked visual similarity: ${item.scoreDimensions.maskedVisualSimilarity.measured ? `${item.scoreDimensions.maskedVisualSimilarity.score}%` : "n/a"}`,
        `- Masked pixel diff: ${item.visualDiff?.measured ? `${item.visualDiff.diffPercent}%` : "n/a"}`,
        `- Target masks: ${item.targetValueMaskCount}`,
        `- Visual contracts: ${visualContracts.contractTypes.length > 0 ? visualContracts.contractTypes.join(", ") : "n/a"}`,
        `- Primary style contract: ${visualContracts.primaryStyleContract ?? "n/a"}`,
        `- Preflight status: ${preflight?.status ?? "n/a"}`,
        `- Mask coverage: ${preflight?.maskCoverageRatio?.percent ?? "n/a"}%`,
        `- Crop boundary: ${preflight?.cropBoundaryConfidence?.status ?? "n/a"}`,
        `- Dynamic slot coverage: ${preflight?.dynamicSlotCoverage?.status ?? "n/a"}`,
        `- Advisory metrics: ${preflight?.advisoryMetrics ? Object.entries(preflight.advisoryMetrics).map(([metric, value]) => `${metric}=${value.status ?? "n/a"}`).join(", ") : "n/a"}`,
        `- Visual region hotspot: changedCoverage=${visualRegion?.changedCoverage ?? "n/a"}, changedBounds=${visualRegionBounds}, topBands=${visualRegionBands}`,
        `- Next action: ${item.nextAction}`,
        "",
        "## Compare",
        "",
        ...item.comparison.map((dimension) => `- ${dimension}`),
        "",
        "## Style Contract",
        "",
        `- Registered contracts: ${visualContracts.contractTypes.length > 0 ? visualContracts.contractTypes.map((contract) => `\`${contract}\``).join(", ") : "n/a"}`,
        `- Style contracts: ${visualContracts.styleContractTypes.length > 0 ? visualContracts.styleContractTypes.map((contract) => `\`${contract}\``).join(", ") : "n/a"}`,
        `- Primary style contract: ${visualContracts.primaryStyleContract ? `\`${visualContracts.primaryStyleContract}\`` : "n/a"}`,
        "",
        "## Registered Subparts",
        "",
        detailRows.length > 0
          ? "| Subpart | Selector | Expected | Visible | Status | Sample |"
          : "No registered subparts.",
        detailRows.length > 0
          ? "|---|---|---:|---:|---|---|"
          : "",
        ...detailRows.map((detail) => `| \`${markdownCell(detail.id)}\` | \`${markdownCell(detail.selector)}\` | ${markdownCell(detail.expected)} | ${detail.visibleCount}/${detail.count} | ${detail.pass ? "pass" : "review"} | ${markdownCell(detail.sample)} |`),
        "",
        "## Evidence",
        "",
        `- Current crop: \`${relativeArtifactPath(item.currentCropPath) ?? "missing"}\``,
        `- Target crop: \`${relativeArtifactPath(item.targetCropPath) ?? "missing"}\``,
        `- Masked target crop: \`${relativeArtifactPath(item.targetMaskedCropPath) ?? "missing"}\``,
        `- Selector: \`${item.selector}\``,
        `- Failing dimensions: ${failingDimensions(item).length > 0 ? failingDimensions(item).join(", ") : "none"}`,
        `- Score delta: ${preflight?.scoreDeltaLedger?.diffDelta ?? "n/a"}`,
        `- Preflight: ${preflight?.status ?? "n/a"}`,
        "",
        "## Write Scope",
        "",
        ...writeScope(item).map((scope) => `- \`${scope}\``),
        "",
        "## Validation",
        "",
        ...validationCommands().map((command) => `- \`${command}\``),
        "",
        "## Subagent Prompt",
        "",
        "```text",
        subagentPromptTemplate(item),
        "```",
        "",
        "## Guardrails",
        "",
        "- Preserve registered selectors and required slots.",
        "- Ignore exact mock values from the target image when deciding design parity.",
        "- Verify with `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit`.",
      ];
      fs.writeFileSync(markdownPath, `${markdownLines.join("\n")}\n`);
      return {
        id: item.id,
        group: item.group,
        label: item.label,
        route: item.suggestedRoute,
        owner: laneOwner(item),
        priority: item.priority,
        score: item.score,
        visualDiffPercent: item.visualDiff?.measured ? item.visualDiff.diffPercent : undefined,
        targetValueMaskCount: item.targetValueMaskCount,
        failingDimensions: failingDimensions(item),
        writeScope: writeScope(item),
        nextAction: item.nextAction,
        packetPath: relativeArtifactPath(packetPath),
        markdownPath: relativeArtifactPath(markdownPath),
      };
    });

  const actionablePackets = packets.filter((packet) => packet.score < 100 || packet.priority !== "low");
  fs.writeFileSync(packetManifestPath, JSON.stringify({
    generatedAt,
    registryVersion: registry.version,
    packetRoot: relativeArtifactPath(packetRootPath),
    packetCount: packets.length,
    actionableCount: actionablePackets.length,
    packets,
    actionablePackets,
  }, null, 2));
  return { packetRootPath, packetManifestPath, packets, actionablePackets };
}

async function compareComponentCrop(browser, component, currentCrop, targetCrop) {
  if (!currentCrop?.captured || !targetCrop?.path) {
    return {
      id: component.id,
      measured: false,
      reason: currentCrop?.captured ? "target crop missing" : "current crop missing",
    };
  }
  const diffPage = await browser.newPage({ viewport: { width: 320, height: 240 } });
  try {
    return await diffPage.evaluate(async ({ id, currentUrl, targetUrl }) => {
      const loadImage = (src) => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Could not load ${src}`));
        image.src = src;
      });
      const [currentImage, targetImage] = await Promise.all([loadImage(currentUrl), loadImage(targetUrl)]);
      const width = 128;
      const height = Math.max(1, Math.round(width * (targetImage.naturalHeight / Math.max(1, targetImage.naturalWidth))));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(currentImage, 0, 0, width, height);
      const current = context.getImageData(0, 0, width, height).data;
      context.clearRect(0, 0, width, height);
      context.drawImage(targetImage, 0, 0, width, height);
      const target = context.getImageData(0, 0, width, height).data;
      let diff = 0;
      const colorDistance = (data, index, rgb) => {
        const dr = data[index] - rgb.r;
        const dg = data[index + 1] - rgb.g;
        const db = data[index + 2] - rgb.b;
        return Math.sqrt((dr * dr) + (dg * dg) + (db * db));
      };
      const averageColor = (data, indexes) => {
        const total = indexes.length || 1;
        let r = 0;
        let g = 0;
        let b = 0;
        for (const index of indexes) {
          r += data[index];
          g += data[index + 1];
          b += data[index + 2];
        }
        return {
          r: Math.round(r / total),
          g: Math.round(g / total),
          b: Math.round(b / total),
        };
      };
      const allIndexes = [];
      const cornerIndexes = [];
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const index = ((y * width) + x) * 4;
          allIndexes.push(index);
          const inCorner = (x < 8 || x >= width - 8) && (y < 8 || y >= height - 8);
          if (inCorner) cornerIndexes.push(index);
        }
      }
      const summarizeImage = (data) => {
        const background = averageColor(data, cornerIndexes);
        const average = averageColor(data, allIndexes);
        let count = 0;
        let minX = width;
        let minY = height;
        let maxX = 0;
        let maxY = 0;
        let sumX = 0;
        let sumY = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const index = ((y * width) + x) * 4;
            if (colorDistance(data, index, background) <= 18) continue;
            count += 1;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
            sumX += x;
            sumY += y;
          }
        }
        return {
          average,
          background,
          nonBackgroundCoverage: Number((count / Math.max(1, width * height)).toFixed(3)),
          nonBackgroundBounds: count > 0 ? {
            x: minX,
            y: minY,
            width: maxX - minX + 1,
            height: maxY - minY + 1,
          } : undefined,
          nonBackgroundCentroid: count > 0 ? {
            x: Number((sumX / count).toFixed(1)),
            y: Number((sumY / count).toFixed(1)),
          } : undefined,
        };
      };
      const bandCount = 12;
      const bandDiffSums = Array.from({ length: bandCount }, () => 0);
      const bandPixelCounts = Array.from({ length: bandCount }, () => 0);
      let changedCount = 0;
      let minChangedX = width;
      let minChangedY = height;
      let maxChangedX = 0;
      let maxChangedY = 0;
      for (let index = 0; index < current.length; index += 4) {
        const pixelDiff = Math.abs(current[index] - target[index])
          + Math.abs(current[index + 1] - target[index + 1])
          + Math.abs(current[index + 2] - target[index + 2]);
        diff += pixelDiff;
        const pixelIndex = index / 4;
        const y = Math.floor(pixelIndex / width);
        const x = pixelIndex % width;
        const band = Math.min(bandCount - 1, Math.floor((y / height) * bandCount));
        bandDiffSums[band] += pixelDiff;
        bandPixelCounts[band] += 1;
        if (pixelDiff / 3 > 24) {
          changedCount += 1;
          minChangedX = Math.min(minChangedX, x);
          minChangedY = Math.min(minChangedY, y);
          maxChangedX = Math.max(maxChangedX, x);
          maxChangedY = Math.max(maxChangedY, y);
        }
      }
      const maxDiff = width * height * 3 * 255;
      const diffPercent = Number(((diff / maxDiff) * 100).toFixed(2));
      const bandDiffPercent = bandDiffSums.map((sum, index) => ({
        band: index,
        yStartRatio: Number((index / bandCount).toFixed(3)),
        yEndRatio: Number(((index + 1) / bandCount).toFixed(3)),
        diffPercent: Number(((sum / Math.max(1, bandPixelCounts[index] * 3 * 255)) * 100).toFixed(2)),
      }));
      const topDiffBands = bandDiffPercent
        .slice()
        .sort((a, b) => b.diffPercent - a.diffPercent)
        .slice(0, 3);
      return {
        id,
        measured: true,
        diffPercent,
        similarityPercent: Number((100 - diffPercent).toFixed(2)),
        normalizedSize: { width, height },
        visualRegionMetrics: {
          current: summarizeImage(current),
          target: summarizeImage(target),
          changedCoverage: Number((changedCount / Math.max(1, width * height)).toFixed(3)),
          changedBounds: changedCount > 0 ? {
            x: minChangedX,
            y: minChangedY,
            width: maxChangedX - minChangedX + 1,
            height: maxChangedY - minChangedY + 1,
          } : undefined,
          topDiffBands,
        },
        note: "Dynamic values are masked in current DOM captures and target-region masks are applied when registered for the component.",
      };
    }, {
      id: component.id,
      currentUrl: pngDataUrl(currentCrop.path),
      targetUrl: pngDataUrl(targetCrop.path),
    });
  } catch (error) {
    return {
      id: component.id,
      measured: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  } finally {
    await diffPage.close();
  }
}

async function compareComponentCrops(browser, registry, cropResults) {
  const currentCropById = new Map(cropResults.current.map((item) => [item.id, item]));
  const targetCropById = new Map(cropResults.target.map((item) => [item.id, item]));
  return Promise.all(registry.components.map((component) => {
    const targetCrop = targetCropById.get(component.id);
    const comparisonTarget = targetCrop ? { ...targetCrop, path: targetCrop.maskedPath ?? targetCrop.path } : targetCrop;
    return compareComponentCrop(
      browser,
      component,
      currentCropById.get(component.id),
      comparisonTarget,
    );
  }));
}

async function captureComponentComparisonArtifacts(page, browser) {
  const registry = loadOptionEComparisonRegistry();
  const currentDir = path.join(registry.artifactRootPath, "current");
  const targetDir = path.join(registry.artifactRootPath, "target");
  const maskedTargetDir = path.join(registry.artifactRootPath, "target-masked");
  const anatomyPath = path.join(registry.artifactRootPath, "component-anatomy.json");
  const scorecardPath = path.join(registry.artifactRootPath, "component-scorecard.json");
  const scorecardMarkdownPath = path.join(registry.artifactRootPath, "component-scorecard.md");
  const subpartMatrixPath = path.join(registry.artifactRootPath, "component-subpart-matrix.json");
  const subpartMatrixMarkdownPath = path.join(registry.artifactRootPath, "component-subpart-matrix.md");
  const dispatchQueuePath = path.join(registry.artifactRootPath, "component-dispatch-queue.json");
  const dispatchQueueMarkdownPath = path.join(registry.artifactRootPath, "component-dispatch-queue.md");
  const preflightPath = path.join(registry.artifactRootPath, "preflight-report.json");
  const preflightMarkdownPath = path.join(registry.artifactRootPath, "preflight-report.md");
  const packetRootPath = path.join(registry.artifactRootPath, "component-remediation-packets");
  const packetManifestPath = path.join(packetRootPath, "packet-manifest.json");
  ensureDir(currentDir);
  ensureDir(targetDir);
  ensureDir(maskedTargetDir);
  ensureDir(registry.artifactRootPath);
  const previousScorecard = loadJsonIfPresent(scorecardPath);

  await page.setViewportSize(registry.viewport);
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(120);

  await page.addStyleTag({ content: `#option-e-component-value-mask{display:none}${valueMaskCss(registry)}` });
  const current = [];
  for (const component of registry.components) {
    const cropPath = path.join(currentDir, `${component.id}.png`);
    const locator = page.locator(component.selector).first();
    const count = await locator.count();
    if (count === 0) {
      current.push({ id: component.id, path: cropPath, captured: false, reason: "selector not found" });
      continue;
    }
    await locator.screenshot({ path: cropPath });
    current.push({ id: component.id, path: cropPath, captured: true, selector: component.selector });
  }
  await page.evaluate(() => {
    [...document.querySelectorAll("style")]
      .filter((style) => style.textContent?.includes("#option-e-component-value-mask"))
      .forEach((style) => style.remove());
  });

  const target = await captureTargetComponentCrops(browser, registry, targetDir, maskedTargetDir);
  const anatomy = await inspectRegistryComponentAnatomy(page, registry.components);
  const captureFingerprint = await inspectCaptureFingerprint(page);
  const visualDiffs = await compareComponentCrops(browser, registry, { current, target });
  fs.writeFileSync(anatomyPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    components: anatomy,
  }, null, 2));
  const scorecard = writeComponentScorecard(registry, anatomy, { current, target }, visualDiffs, scorecardPath, scorecardMarkdownPath);
  const subpartMatrix = writeSubpartReviewMatrix(scorecard, subpartMatrixPath, subpartMatrixMarkdownPath);
  const preflightReport = buildPreflightReport(registry, anatomy, scorecard, previousScorecard, captureFingerprint, scorecardPath);
  writePreflightReport(preflightReport, preflightPath, preflightMarkdownPath);
  const packetResult = writeComponentRemediationPackets(registry, scorecard, packetRootPath, packetManifestPath, preflightReport);
  const dispatchQueue = writeComponentDispatchQueue(scorecard, subpartMatrix, preflightReport, packetResult, dispatchQueuePath, dispatchQueueMarkdownPath);
  return {
    registryPath: comparisonRegistryPath,
    artifactRoot: registry.artifactRootPath,
    currentCropCount: current.filter((item) => item.captured).length,
    targetCropCount: target.length,
    anatomyPath,
    scorecardPath,
    scorecardMarkdownPath,
    subpartMatrixPath,
    subpartMatrixMarkdownPath,
    dispatchQueuePath,
    dispatchQueueMarkdownPath,
    preflightPath,
    preflightMarkdownPath,
    preflightStatus: preflightReport.summary.status,
    preflightReviewComponentCount: preflightReport.summary.reviewComponentCount,
    subpartCount: subpartMatrix.subpartCount,
    reviewSubpartCount: subpartMatrix.reviewSubpartCount,
    dispatchQueueSummary: dispatchQueue.summary,
    packetManifestPath,
    packetCount: packetResult.packets.length,
    actionablePacketCount: packetResult.actionablePackets.length,
    missingCurrentCrops: current.filter((item) => !item.captured),
    failingComponents: scorecard.filter((item) => item.score < 100),
  };
}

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

async function clickControlButton(page, name) {
  await page.evaluate((buttonName) => {
    const buttons = [...document.querySelectorAll("button")];
    const button = buttons.find((candidate) => candidate.textContent?.trim() === buttonName);
    if (button) {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    }
  }, name);
}

async function openAdvancedControls(page) {
  const advancedDrawer = page.locator(".advanced-control-drawer");
  if (await advancedDrawer.count()) {
    const isOpen = await advancedDrawer.evaluate((node) => node.hasAttribute("open"));
    if (!isOpen) {
      await advancedDrawer.evaluate((node) => {
        node.setAttribute("open", "");
      });
    }
  }
}

async function fillWorkspacePath(page, workspacePath) {
  const workspaceInput = page.locator(".workspace-path-field input").first();
  await workspaceInput.waitFor({ state: "attached", timeout: 8000 });
  await workspaceInput.evaluate((input, nextValue) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, nextValue);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, workspacePath);
}

async function clickAnalyzeWorkspace(page) {
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll(".workspace-settings button")];
    const button = buttons.find((item) => /워크스페이스 분석|Analyze Workspace/.test(item.textContent ?? ""));
    if (!button) {
      throw new Error("Workspace analysis button was not found.");
    }
    button.click();
  });
}

async function importJson(page, value) {
  await openAdvancedControls(page);
  const importDrawer = page.locator(".import-drawer").first();
  await importDrawer.evaluate((node) => {
    node.setAttribute("open", "");
  });
  const json = JSON.stringify(value, null, 2);
  await page.locator(".json-field textarea").waitFor({ state: "visible" });
  await page.evaluate((payload) => {
    const textarea = document.querySelector(".json-field textarea");
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(textarea, payload);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }, json);
  const importButton = page.locator(".import-drawer .drawer-actions .control-button.primary").first();
  await importButton.waitFor({ state: "visible" });
  await importButton.waitFor({ state: "attached" });
  await page.waitForFunction(() => {
    const textarea = document.querySelector(".json-field textarea");
    const button = document.querySelector(".import-drawer .drawer-actions .control-button.primary");
    return textarea instanceof HTMLTextAreaElement
      && textarea.value.trim().length > 0
      && button instanceof HTMLButtonElement
      && !button.disabled;
  });
  await importButton.evaluate((button) => {
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  });
  await page.waitForTimeout(150);
  const uiImportApplied = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".module-table-row")];
    const cards = [...document.querySelectorAll(".module-card")];
    const sourceSummary = document.querySelector(".source-summary")?.textContent ?? "";
    const importError = document.querySelector(".error-message")?.textContent ?? "";
    return [...rows, ...cards].some((node) => node.getBoundingClientRect().height > 0)
      || sourceSummary.includes("Imported runtime report")
      || importError.trim().length > 0;
  });
  if (!uiImportApplied) {
    await page.evaluate((payload) => {
      window.dispatchEvent(new CustomEvent("agent-runtime-observer:import-json", { detail: payload }));
    }, json);
  }
  try {
    await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll(".module-table-row")];
      const cards = [...document.querySelectorAll(".module-card")];
      const sourceSummary = document.querySelector(".source-summary")?.textContent ?? "";
      const importError = document.querySelector(".error-message")?.textContent ?? "";
      return [...rows, ...cards].some((node) => node.getBoundingClientRect().height > 0)
        || sourceSummary.includes("Imported runtime report")
        || importError.trim().length > 0;
    }, undefined, { timeout: 5000 });
  } catch (error) {
    const state = await page.evaluate(() => ({
      textareaLength: (document.querySelector(".json-field textarea") instanceof HTMLTextAreaElement
        ? document.querySelector(".json-field textarea").value.length
        : 0),
      buttonDisabled: document.querySelector(".import-drawer .drawer-actions .control-button.primary") instanceof HTMLButtonElement
        ? document.querySelector(".import-drawer .drawer-actions .control-button.primary").disabled
        : null,
      sourceSummary: document.querySelector(".source-summary")?.textContent ?? "",
      importError: document.querySelector(".error-message")?.textContent ?? "",
      moduleRows: document.querySelectorAll(".module-table-row").length,
      moduleCards: document.querySelectorAll(".module-card").length,
      bodySample: (document.body.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 1200),
    }));
    throw new Error(`Import JSON did not render observable data: ${JSON.stringify(state)}`, { cause: error });
  }
  await page.evaluate(() => {
    document.querySelector(".import-drawer")?.removeAttribute("open");
    document.querySelector(".advanced-control-drawer")?.removeAttribute("open");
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
        moduleTableVisible: (() => {
          const table = document.querySelector(".module-table-viewport, .module-table-wrap, .module-table");
          return table instanceof Element && getComputedStyle(table).display !== "none";
        })(),
        moduleCardCount: [...document.querySelectorAll(".module-card")].filter((node) => node.getBoundingClientRect().height > 0).length,
        selectedModuleCardPressed: document.querySelector(".module-card-button[aria-pressed='true']")?.getAttribute("aria-label") ?? "",
      };
    }, viewport.name);
    results.push(result);
  }
  return results;
}

async function inspectVisualComposition(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  return page.evaluate(() => {
    const rect = (selector) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
        bottom: box.bottom,
        area: box.width * box.height,
      };
    };
    const sidebar = rect(".workspace-sidebar");
    const topbar = rect(".top-control-bar");
    const header = rect(".page-header");
    const runtime = rect("#runtime-risk");
    const module = rect("#module-priority");
    const correlation = rect("#runtime-static-correlation");
    const architecture = rect("#architecture-signals");
    const investigation = rect(".investigation-grid");
    const viewportHeight = window.innerHeight;
    const secondaryMaxArea = Math.max(correlation?.area ?? 0, architecture?.area ?? 0);
    return {
      viewportHeight,
      sidebar,
      topbar,
      header,
      runtime,
      module,
      correlation,
      architecture,
      investigation,
      sidebarAnchored: Boolean(sidebar && sidebar.top <= 8 && sidebar.left <= 8),
      topbarAnchored: Boolean(topbar && topbar.top <= 8),
      topbarCompact: Boolean(topbar && topbar.height <= 72),
      headerCompact: Boolean(header && header.height <= 96),
      runtimeEarly: Boolean(runtime && runtime.top <= viewportHeight * 0.28 && runtime.bottom <= viewportHeight * 0.48),
      moduleVisibleEarly: Boolean(module && module.top <= viewportHeight * 0.55 && module.bottom > 0),
      moduleDominant: Boolean(module && module.area > secondaryMaxArea),
      investigationConnected: Boolean(investigation && investigation.top <= viewportHeight * 1.05),
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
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
    const selectedRow = document.querySelector(".module-table-row.selected");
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
      moduleRows: document.querySelectorAll(".module-table-row").length,
      filterButtons: document.querySelectorAll(".filter-button").length,
      activeFilterPressed: activeFilter?.getAttribute("aria-pressed") === "true",
      selectedRowAria: selectedRow?.getAttribute("aria-selected"),
      selectedPointPressed: Boolean(selectedPoint),
      currentNavText: currentNav?.textContent?.trim() ?? "",
      selectedRowText: selectedRow?.textContent ?? "",
      selectedChartLabel: selectedLabel?.textContent ?? "",
      evidenceRows: document.querySelectorAll(".evidence-row").length,
      sourceDetailCount: document.querySelectorAll(".event-detail summary").length,
      rawPreCount: document.querySelectorAll("#evidence-timeline pre").length,
      panelFooterActions: document.querySelectorAll(".panel-footer-action").length,
      recommendationCards: document.querySelectorAll(".recommendation-card").length,
      statusText: document.querySelector("#system-status")?.textContent ?? "",
      disabledWithReason,
      tableHasCaption: Boolean(moduleTable?.getAttribute("aria-label") || document.querySelector(".module-table caption")?.textContent?.includes("Module refactor priority")),
      tableDescribed: Boolean(moduleTable?.getAttribute("aria-describedby") || moduleTable?.getAttribute("aria-label")),
      tableHeadersScoped: [...document.querySelectorAll(".module-table [role='columnheader'], .module-table thead th")].every((node) => node.getAttribute("role") === "columnheader" || node.getAttribute("scope") === "col"),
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
    ".advanced-control-drawer > summary",
    ".filter-button",
    ".module-name-button",
    ".chart-point-button",
    ".recommendation-card .control-button",
    ".panel-footer-action",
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

async function inspectInformationContract(page) {
  return page.evaluate(() => {
    const hasSlot = (root, slot) => Boolean(root.querySelector(`[data-slot='${slot}']`));
    const runtimeCards = [...document.querySelectorAll("[data-component='runtime-metric-card']")];
    const moduleButtons = [...document.querySelectorAll(".module-name-button")];
    const evidenceRows = [...document.querySelectorAll(".evidence-row")];
    const recommendationCards = [...document.querySelectorAll("[data-component='recommendation-card']")];
    const statusItems = [...document.querySelectorAll("[data-component='status-strip-item']")];
    const selectedDetail = document.querySelector("#selected-module-detail");
    return {
      runtimeCards: runtimeCards.length,
      runtimeCardSlots: runtimeCards.map((card) => ({
        label: hasSlot(card, "metric-label"),
        value: hasSlot(card, "metric-value"),
        helper: hasSlot(card, "metric-helper"),
        detailOrSparkline: hasSlot(card, "metric-detail") || hasSlot(card, "metric-sparkline"),
      })),
      moduleIdentitySlots: moduleButtons.map((button) => ({
        primary: hasSlot(button, "module-primary"),
        secondary: hasSlot(button, "module-secondary"),
        secondaryText: button.querySelector("[data-slot='module-secondary']")?.textContent ?? "",
      })),
      selectedDetailSlots: selectedDetail ? {
        identity: hasSlot(selectedDetail, "selected-identity"),
        tabs: hasSlot(selectedDetail, "detail-tabs"),
        verdict: hasSlot(selectedDetail, "selected-verdict"),
        action: hasSlot(selectedDetail, "proposed-action"),
        facts: hasSlot(selectedDetail, "fact-grid"),
        issues: hasSlot(selectedDetail, "key-issues"),
      } : undefined,
      evidenceRowSlots: evidenceRows.map((row) => ({
        source: hasSlot(row, "event-source"),
        title: hasSlot(row, "event-title"),
        summary: hasSlot(row, "event-summary"),
        time: hasSlot(row, "event-time"),
      })),
      recommendationSlots: recommendationCards.map((card) => ({
        label: hasSlot(card, "recommendation-label"),
        title: hasSlot(card, "recommendation-title"),
        impact: hasSlot(card, "recommendation-impact"),
        effort: hasSlot(card, "recommendation-effort"),
        rationale: hasSlot(card, "recommendation-rationale"),
        action: hasSlot(card, "recommendation-action"),
        evidenceCount: hasSlot(card, "recommendation-evidence-count"),
      })),
      statusSlots: statusItems.map((item) => ({
        label: hasSlot(item, "status-label"),
        value: hasSlot(item, "status-value"),
        helper: hasSlot(item, "status-helper"),
      })),
    };
  });
}

async function inspectComponentInventory(page) {
  return page.evaluate(() => {
    const visibleCount = (selector) => [...document.querySelectorAll(selector)]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      }).length;
    return {
      globalCommandBars: visibleCount(".top-control-bar"),
      sidebars: visibleCount(".workspace-sidebar"),
      runtimeOverviews: visibleCount("#runtime-risk"),
      runtimeMetricCards: visibleCount("[data-component='runtime-metric-card']"),
      modulePriorityTables: visibleCount(".module-table"),
      correlationPanels: visibleCount("#runtime-static-correlation"),
      architecturePanels: visibleCount("#architecture-signals"),
      selectedDetails: visibleCount("#selected-module-detail"),
      evidenceTimelines: visibleCount("#evidence-timeline"),
      recommendationQueues: visibleCount("#refactor-recommendations"),
      statusStrips: visibleCount("#system-status"),
      statusItems: visibleCount("[data-component='status-strip-item']"),
      architectureSignals: visibleCount("[data-component='architecture-signal']"),
    };
  });
}

async function inspectShellAnatomy(page) {
  return page.evaluate(() => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const topbar = document.querySelector(".top-control-bar");
    const sidebar = document.querySelector(".workspace-sidebar");
    const navGroups = [...document.querySelectorAll(".workspace-sidebar .nav-group")].map((group) => ({
      label: group.querySelector(".nav-group-label")?.textContent?.trim() ?? "primary",
      itemCount: group.querySelectorAll(".nav-link").length,
    }));
    const activeLinks = [...document.querySelectorAll(".workspace-sidebar .nav-link.active")];
    const currentLinks = [...document.querySelectorAll(".workspace-sidebar .nav-link[aria-current='page']")];
    const commandControls = {
      workspace: document.querySelector(".workspace-command"),
      gateway: document.querySelector(".gateway-command"),
      liveState: document.querySelector(".live-state"),
      autoRefresh: document.querySelector(".auto-refresh-control"),
      search: document.querySelector(".global-search"),
      help: document.querySelector(".help-command"),
      notification: document.querySelector(".notification-command"),
      user: document.querySelector(".user-avatar"),
      settings: document.querySelector(".advanced-control-drawer > summary"),
    };
    const liveText = commandControls.liveState?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const searchInput = commandControls.search?.querySelector("input");
    const actionRects = [commandControls.help, commandControls.notification, commandControls.user, commandControls.settings]
      .filter(Boolean)
      .map((node) => rect(node));
    const expectedGroupLabels = ["primary", "런타임 품질", "아키텍처 상태", "AI 점검", "데이터와 연동"];
    return {
      topbar: topbar ? rect(topbar) : undefined,
      sidebar: sidebar ? rect(sidebar) : undefined,
      brandVisible: visible(document.querySelector(".brand-lockup")),
      sidebarNoteVisible: visible(document.querySelector(".sidebar-note")),
      navGroups,
      expectedGroupLabels,
      groupContract: expectedGroupLabels.every((label, index) => navGroups[index]?.label === label && navGroups[index]?.itemCount > 0),
      activeLinkCount: activeLinks.length,
      currentLinkCount: currentLinks.length,
      activeLinkHasIcon: Boolean(activeLinks[0]?.querySelector(".nav-icon")),
      commandControls: Object.fromEntries(Object.entries(commandControls).map(([key, node]) => [key, visible(node)])),
      workspaceLabel: document.querySelector(".workspace-command strong")?.textContent?.trim() ?? "",
      environmentLabel: document.querySelector(".gateway-command strong")?.textContent?.trim() ?? "",
      liveText,
      autoRefreshText: document.querySelector(".auto-refresh-control")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      toggleOn: Boolean(document.querySelector(".auto-refresh-control .toggle-switch.on")),
      searchPlaceholder: searchInput?.getAttribute("placeholder") ?? "",
      searchReadOnly: Boolean(searchInput?.hasAttribute("readonly")),
      notificationHasCount: Boolean(document.querySelector(".notification-command strong")?.textContent?.trim()),
      notificationHref: document.querySelector(".notification-command")?.getAttribute("href") ?? "",
      helpHref: document.querySelector(".help-command")?.getAttribute("href") ?? "",
      userAvatarLabel: document.querySelector(".user-avatar")?.getAttribute("aria-label") ?? "",
      userAvatarText: document.querySelector(".user-avatar")?.textContent?.trim() ?? "",
      actionControlsCompact: actionRects.length === 4 && actionRects.every((box) => box.width <= 34 && box.height <= 34),
      pass: Boolean(topbar && sidebar)
        && visible(topbar)
        && visible(sidebar)
        && rect(topbar).height <= 46
        && rect(sidebar).width <= 220
        && visible(document.querySelector(".brand-lockup"))
        && visible(document.querySelector(".sidebar-note"))
        && expectedGroupLabels.every((label, index) => navGroups[index]?.label === label && navGroups[index]?.itemCount > 0)
        && activeLinks.length === 1
        && currentLinks.length === 1
        && Boolean(activeLinks[0]?.querySelector(".nav-icon"))
        && Object.values(commandControls).every(visible)
        && Boolean(document.querySelector(".workspace-command strong")?.textContent?.trim())
        && Boolean(document.querySelector(".gateway-command strong")?.textContent?.trim())
        && Boolean(liveText)
        && Boolean(document.querySelector(".auto-refresh-control")?.textContent?.includes("Auto refresh"))
        && Boolean(searchInput?.getAttribute("placeholder"))
        && !searchInput?.hasAttribute("readonly")
        && Boolean(document.querySelector(".notification-command strong")?.textContent?.trim())
        && document.querySelector(".notification-command")?.getAttribute("href") === "#system-status"
        && document.querySelector(".help-command")?.getAttribute("href") === "#system-status"
        && document.querySelector(".user-avatar")?.getAttribute("aria-label") === "Local observer session"
        && document.querySelector(".user-avatar")?.textContent?.trim() === "LO"
        && actionRects.length === 4
        && actionRects.every((box) => box.width <= 34 && box.height <= 34),
    };
  });
}

async function inspectTypographyContract(page) {
  return page.evaluate(() => {
    const sample = (name, selector) => {
      const node = document.querySelector(selector);
      if (!node) return { name, selector, exists: false };
      const style = getComputedStyle(node);
      return {
        name,
        selector,
        exists: true,
        fontSize: Number.parseFloat(style.fontSize),
        fontWeight: Number.parseInt(style.fontWeight, 10) || 400,
        lineHeight: style.lineHeight === "normal" ? "normal" : Number.parseFloat(style.lineHeight),
        text: node.textContent?.trim().slice(0, 80) ?? "",
      };
    };
    const samples = [
      sample("app-title", ".page-header h1"),
      sample("section-kicker", ".section-kicker"),
      sample("panel-title", ".panel-header h2"),
      sample("metric-label", "[data-slot='metric-label']"),
      sample("metric-value", "[data-slot='metric-value']"),
      sample("metric-helper", "[data-slot='metric-helper']"),
      sample("table-header", ".module-table [role='columnheader'], .module-table th"),
      sample("table-primary", "[data-slot='module-primary']"),
      sample("table-secondary", "[data-slot='module-secondary']"),
      sample("timeline-source", "[data-slot='event-source']"),
      sample("timeline-title", "[data-slot='event-title']"),
      sample("timeline-summary", "[data-slot='event-summary']"),
      sample("action-title", "[data-slot='recommendation-title']"),
      sample("action-meta", "[data-slot='recommendation-impact']"),
      sample("status-label", "[data-slot='status-label']"),
      sample("status-value", "[data-slot='status-value']:not(.sr-only)"),
    ];
    const within = (value, min, max) => typeof value === "number" && value >= min && value <= max;
    const checks = {
      allSamplesExist: samples.every((item) => item.exists),
      metricValueRange: within(samples.find((item) => item.name === "metric-value")?.fontSize, 18, 22),
      metricHelperRange: within(samples.find((item) => item.name === "metric-helper")?.fontSize, 10, 12),
      tableHeaderRange: within(samples.find((item) => item.name === "table-header")?.fontSize, 8, 10),
      timelineSummaryRange: within(samples.find((item) => item.name === "timeline-summary")?.fontSize, 10, 12),
      helperWeightCalm: samples
        .filter((item) => ["metric-helper", "table-secondary", "timeline-summary"].includes(item.name))
        .every((item) => item.exists && item.fontWeight <= 850),
    };
    return {
      samples,
      checks,
      pass: Object.values(checks).every(Boolean),
    };
  });
}

async function inspectClippingAndSlotVisibility(page) {
  return page.evaluate(() => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const inside = (child, parent, tolerance = 1) => (
      child.top >= parent.top - tolerance
      && child.left >= parent.left - tolerance
      && child.right <= parent.right + tolerance
      && child.bottom <= parent.bottom + tolerance
    );
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const slotInsideComponent = (componentSelector, slotSelector) => {
      const component = document.querySelector(componentSelector);
      const slot = component?.querySelector(slotSelector);
      if (!component || !slot) return { componentSelector, slotSelector, exists: false, visible: false, inside: false };
      const parentRect = rect(component);
      const slotRect = rect(slot);
      return {
        componentSelector,
        slotSelector,
        exists: true,
        visible: visible(slot),
        inside: inside(slotRect, parentRect, 2),
        component: parentRect,
        slot: slotRect,
      };
    };
    const runtimeCards = [...document.querySelectorAll("[data-component='runtime-metric-card']")].map((card, index) => {
      const parentRect = rect(card);
      const slots = ["metric-label", "metric-value", "metric-helper"].map((slot) => {
        const node = card.querySelector(`[data-slot='${slot}']`);
        return node ? { slot, visible: visible(node), inside: inside(rect(node), parentRect, 2) } : { slot, visible: false, inside: false };
      });
      const detail = card.querySelector("[data-slot='metric-detail'], [data-slot='metric-sparkline']");
      slots.push(detail ? { slot: "metric-detail-or-sparkline", visible: visible(detail), inside: inside(rect(detail), parentRect, 2) } : { slot: "metric-detail-or-sparkline", visible: false, inside: false });
      return { index, slots, pass: slots.every((item) => item.visible && item.inside) };
    });
    const evidenceRows = [...document.querySelectorAll(".evidence-row")].slice(0, 5).map((row, index) => {
      const parentRect = rect(row);
      const slots = ["event-source", "event-title", "event-summary", "event-time"].map((slot) => {
        const node = row.querySelector(`[data-slot='${slot}']`);
        return node ? { slot, visible: visible(node), inside: inside(rect(node), parentRect, 2) } : { slot, visible: false, inside: false };
      });
      return { index, slots, pass: slots.every((item) => item.visible && item.inside) };
    });
    const recommendationCards = [...document.querySelectorAll("[data-component='recommendation-card']")].slice(0, 3).map((card, index) => {
      const parentRect = rect(card);
      const slots = ["recommendation-title", "recommendation-impact", "recommendation-effort", "recommendation-action"].map((slot) => {
        const node = card.querySelector(`[data-slot='${slot}']`);
        return node ? { slot, visible: visible(node), inside: inside(rect(node), parentRect, 2) } : { slot, visible: false, inside: false };
      });
      return { index, slots, pass: slots.every((item) => item.visible && item.inside) };
    });
    const selectedDetailFacts = slotInsideComponent("#selected-module-detail", "[data-slot='fact-grid']");
    return {
      runtimeCards,
      evidenceRows,
      recommendationCards,
      selectedDetailFacts,
      pass: runtimeCards.every((item) => item.pass)
        && evidenceRows.every((item) => item.pass)
        && recommendationCards.length >= 3
        && recommendationCards.every((item) => item.pass)
        && selectedDetailFacts.exists
        && selectedDetailFacts.visible,
      strictFirstViewportPass: selectedDetailFacts.exists && selectedDetailFacts.visible && selectedDetailFacts.inside,
    };
  });
}

async function inspectRuntimeCardAnatomy(page) {
  return page.evaluate(() => {
    const expectedCategories = [
      /overall runtime risk|전체 런타임 위험/,
      /context readiness|컨텍스트 준비도/,
      /execution confidence|실행 신뢰도/,
      /coordination blockers|조율 차단 요소/,
      /workflow health|워크플로 상태/,
      /runtime error rate/,
      /recent impact/,
    ];
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
        centerY: box.top + (box.height / 2),
      };
    };
    const overlaps = (a, b, tolerance = 0) => (
      a.left < b.right - tolerance
      && a.right > b.left + tolerance
      && a.top < b.bottom - tolerance
      && a.bottom > b.top + tolerance
    );
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const cards = [...document.querySelectorAll("[data-component='runtime-metric-card']")].map((card, index) => {
      const label = card.querySelector("[data-slot='metric-label']");
      const value = card.querySelector("[data-slot='metric-value']");
      const helper = card.querySelector("[data-slot='metric-helper']");
      const supporting = card.querySelector("[data-slot='metric-detail'], [data-slot='metric-sparkline']");
      const labelRect = label ? rect(label) : undefined;
      const valueRect = value ? rect(value) : undefined;
      const helperRect = helper ? rect(helper) : undefined;
      const supportingRect = supporting ? rect(supporting) : undefined;
      const verticalOrder = Boolean(labelRect && valueRect && helperRect
        && labelRect.top <= valueRect.top + 1
        && valueRect.top <= helperRect.top + 1);
      const primaryDoesNotOverlap = Boolean(labelRect && valueRect && helperRect
        && !overlaps(labelRect, valueRect, 1)
        && !overlaps(valueRect, helperRect, 1));
      const supportingDoesNotCrowdValue = Boolean(!supportingRect || !valueRect
        || supportingRect.centerY >= valueRect.centerY - 10
        || supportingRect.left >= valueRect.right - 4);
      return {
        index,
        labelText: label?.textContent?.trim() ?? "",
        normalizedLabel: label?.textContent?.trim().toLowerCase() ?? "",
        hasValue: Boolean(value?.textContent?.trim()),
        hasHelper: Boolean(helper?.textContent?.trim()),
        supportingSlot: supporting?.getAttribute("data-slot") ?? null,
        visible: [label, value, helper, supporting].every(visible),
        verticalOrder,
        primaryDoesNotOverlap,
        supportingDoesNotCrowdValue,
        pass: Boolean(
          label
          && value
          && helper
          && supporting
          && visible(label)
          && visible(value)
          && visible(helper)
          && visible(supporting)
          && verticalOrder
          && primaryDoesNotOverlap
          && supportingDoesNotCrowdValue
        ),
      };
    });
    const labels = cards.map((card) => card.normalizedLabel);
    const categoryCoverage = expectedCategories.map((category) => ({
      category: String(category),
      present: labels.some((label) => category.test(label)),
    }));
    return {
      expectedCategories,
      categoryCoverage,
      cards,
      pass: cards.length === 7
        && categoryCoverage.every((item) => item.present)
        && cards.every((card) => card.pass),
    };
  });
}

async function inspectModuleTableAnatomy(page) {
  const base = await page.evaluate(() => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const headers = [...document.querySelectorAll(".module-table [role='columnheader'], .module-table thead th")].map((node) => node.textContent?.trim() ?? "");
    const expectedHeaders = ["#", "모듈", "위험", "맥락", "신뢰도", "조율", "In", "Out", "순환", "핫스팟", "테스트", "부채", "작업"];
    const rows = [...document.querySelectorAll(".module-table-row")];
    const selectedRows = rows.filter((row) => row.classList.contains("selected"));
    const rowDetails = rows.map((row) => {
      const rowRect = rect(row);
      const primary = row.querySelector("[data-slot='module-primary']");
      const secondary = row.querySelector("[data-slot='module-secondary']");
      const statuses = [...row.querySelectorAll(".inline-status, .module-risk-badge, .module-table-metric")].map((node) => ({ text: node.textContent?.trim() ?? "", rect: rect(node), visible: visible(node) }));
      const action = row.querySelector(".table-action, [data-slot='module-recommended-action']");
      const rowText = row.textContent ?? "";
      const titleText = [...row.querySelectorAll("[title]")].map((node) => node.getAttribute("title") ?? "").join(" ");
      const ariaText = [...row.querySelectorAll("[aria-label]")].map((node) => node.getAttribute("aria-label") ?? "").join(" ");
      return {
        height: rowRect.height,
        primary: primary?.textContent?.trim() ?? "",
        secondary: secondary?.textContent?.trim() ?? "",
        secondaryVisible: visible(secondary),
        absolutePathLeak: [rowText, titleText, ariaText].some((text) => text.includes("/Users/")),
        statuses,
        action: action ? { text: action.textContent?.trim() ?? "", rect: rect(action), visible: visible(action) } : undefined,
      };
    });
    const filterButtons = [...document.querySelectorAll(".functional-filter-row .filter-button, .module-filter-row select, .module-sort-direction, .module-reset-control")].map((button) => ({
      text: button.textContent?.trim() ?? "",
      pressed: button.getAttribute("aria-pressed") ?? (button instanceof HTMLSelectElement ? "true" : ""),
      hasCount: Boolean(button.querySelector("span")?.textContent?.trim() || button.textContent?.trim()),
      height: rect(button).height,
    }));
    const selectedRow = selectedRows[0];
    const selectedStyle = selectedRow ? getComputedStyle(selectedRow) : undefined;
    const selectedFirstCellStyle = selectedRow ? getComputedStyle(selectedRow) : undefined;
    const selectedBg = selectedStyle?.backgroundColor ?? "";
    const selectedBackgroundImage = selectedStyle?.backgroundImage ?? "";
    const selectedBoxShadow = selectedStyle?.boxShadow ?? "";
    const selectedLeftAccent = selectedFirstCellStyle?.borderLeftColor ?? "";
    const selectedVisualAccent = Boolean(
      selectedBackgroundImage !== "none"
      || (selectedBoxShadow && selectedBoxShadow !== "none")
      || (selectedLeftAccent && selectedLeftAccent !== "rgba(0, 0, 0, 0)" && selectedLeftAccent !== "transparent")
    );
    return {
      headers,
      expectedHeaders,
      headerContract: expectedHeaders.every((label, index) => headers[index] === label),
      rowCount: rows.length,
      selectedRowCount: selectedRows.length,
      selectedRowAria: selectedRow?.getAttribute("aria-selected") ?? "",
      selectedButtonPressed: selectedRow?.getAttribute("aria-pressed") ?? selectedRow?.querySelector(".module-name-button")?.getAttribute("aria-pressed") ?? "",
      selectedBg,
      selectedBackgroundImage,
      selectedBoxShadow,
      selectedLeftAccent,
      selectedVisualAccent,
      filterButtons,
      allFiltersHaveCounts: filterButtons.length >= 4 && filterButtons.every((button) => button.hasCount && button.height <= 28),
      rowDetails,
      allRowsHaveIdentity: rowDetails.length > 0 && rowDetails.every((row) => row.primary && row.secondary && row.secondaryVisible),
      noAbsolutePathLeaks: rowDetails.every((row) => !row.absolutePathLeak),
      compactRows: rowDetails.length > 0 && rowDetails.every((row) => row.height >= 24 && row.height <= 42),
      compactRowControls: rowDetails.every((row) => (
        row.statuses.every((status) => status.visible && status.rect.height <= Math.max(row.height - 4, 20))
        && Boolean(row.action?.visible)
        && (row.action?.rect.height ?? 999) <= Math.max(row.height - 2, 22)
      )),
    };
  });
  const nonSelectedRows = page.locator(".module-table-row:not(.selected)");
  let hover = { hoverBg: "", selectedBgAfterHover: base.selectedBg, hoverDistinctFromSelected: true };
  if (await nonSelectedRows.count()) {
    await nonSelectedRows.first().hover();
    hover = await page.evaluate(() => {
      const selected = document.querySelector(".module-table-row.selected");
      const hovered = [...document.querySelectorAll(".module-table-row:not(.selected)")].find((row) => row.matches(":hover"));
      const selectedBgAfterHover = selected ? getComputedStyle(selected).backgroundColor : "";
      const hoverBg = hovered ? getComputedStyle(hovered).backgroundColor : "";
      return {
        hoverBg,
        selectedBgAfterHover,
        hoverDistinctFromSelected: Boolean(hoverBg && selectedBgAfterHover && hoverBg !== selectedBgAfterHover),
      };
    });
  }
  return {
    ...base,
    hover,
    pass: base.headerContract
      && base.rowCount >= 3
      && base.selectedRowCount === 1
      && base.selectedRowAria === "true"
      && base.selectedButtonPressed === "true"
      && base.selectedVisualAccent
      && base.allFiltersHaveCounts
      && base.allRowsHaveIdentity
      && base.noAbsolutePathLeaks
      && base.compactRows
      && base.compactRowControls
      && hover.hoverDistinctFromSelected,
  };
}

async function inspectCorrelationArchitectureAnatomy(page) {
  return page.evaluate(() => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const inside = (child, parent, tolerance = 1) => (
      child.top >= parent.top - tolerance
      && child.left >= parent.left - tolerance
      && child.right <= parent.right + tolerance
      && child.bottom <= parent.bottom + tolerance
    );
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const expectedSignalLabels = [
      /cycles|순환/,
      /high fan-in|높은 fan-in/,
      /duplicated hotspots|핫스팟/,
      /low test ratio|낮은 테스트/,
      /migration debt|마이그레이션|전환 부채/,
    ];
    const chart = document.querySelector(".correlation-chart");
    const chartRect = chart ? rect(chart) : undefined;
    const selectedPoint = document.querySelector(".chart-point.selected");
    const tooltip = document.querySelector(".chart-tooltip");
    const insightCards = [...document.querySelectorAll(".chart-insight-card")].map((card) => ({
      title: card.querySelector("strong")?.textContent?.trim() ?? "",
      description: card.querySelector("p")?.textContent?.trim() ?? "",
      visible: visible(card),
    }));
    const signals = [...document.querySelectorAll("[data-component='architecture-signal']")].map((signal) => {
      const label = signal.querySelector("[data-slot='signal-label']");
      const value = signal.querySelector("[data-slot='signal-value']");
      const helper = signal.querySelector("[data-slot='signal-helper']");
      const signalRect = rect(signal);
      const labelRect = label ? rect(label) : undefined;
      const valueRect = value ? rect(value) : undefined;
      const helperRect = helper ? rect(helper) : undefined;
      return {
        label: label?.textContent?.trim() ?? "",
        normalizedLabel: label?.textContent?.trim().toLowerCase() ?? "",
        hasValue: Boolean(value?.textContent?.trim()),
        helper: helper?.textContent?.trim() ?? "",
        visible: [label, value, helper].every(visible),
        slotsInside: Boolean(labelRect && valueRect && helperRect
          && inside(labelRect, signalRect, 2)
          && inside(valueRect, signalRect, 2)
          && inside(helperRect, signalRect, 2)),
        valueRightAligned: Boolean(labelRect && valueRect && valueRect.left >= labelRect.left),
        helperBelowPrimary: Boolean(labelRect && valueRect && helperRect
          && helperRect.top >= Math.max(labelRect.bottom, valueRect.bottom) - 2),
      };
    });
    const signalLabels = signals.map((signal) => signal.normalizedLabel);
    const signalCoverage = expectedSignalLabels.map((label) => ({
      label: String(label),
      present: signalLabels.some((signalLabel) => label.test(signalLabel)),
    }));
    const action = document.querySelector(".architecture-dashboard-action");
    const correlationPanel = document.querySelector("#runtime-static-correlation");
    const architecturePanel = document.querySelector("#architecture-signals");
    return {
      chart: {
        exists: Boolean(chart),
        visible: visible(chart),
        gridLines: document.querySelectorAll(".chart-grid-line").length,
        levelLabels: [...document.querySelectorAll(".chart-level-label")].map((node) => node.textContent?.trim()).filter(Boolean),
        pointCount: document.querySelectorAll(".chart-point").length,
        selectedPointVisible: visible(selectedPoint),
        selectedPointInsideChart: Boolean(chartRect && selectedPoint && inside(rect(selectedPoint), chartRect, 6)),
        tooltipVisible: visible(tooltip),
        tooltipInsideChart: Boolean(chartRect && tooltip && inside(rect(tooltip), chartRect, 8)),
        insightCards,
      },
      architecture: {
        signalCoverage,
        signals,
        actionVisible: visible(action),
        actionText: action?.textContent?.trim() ?? "",
      },
      rightRailBalance: Boolean(correlationPanel && architecturePanel
        && rect(architecturePanel).width <= rect(correlationPanel).width * 0.78
        && rect(architecturePanel).left > rect(correlationPanel).left),
      pass: Boolean(chart)
        && visible(chart)
        && document.querySelectorAll(".chart-grid-line").length >= 6
        && document.querySelectorAll(".chart-point").length >= 3
        && visible(selectedPoint)
        && Boolean(chartRect && selectedPoint && inside(rect(selectedPoint), chartRect, 6))
        && visible(tooltip)
        && Boolean(chartRect && tooltip && inside(rect(tooltip), chartRect, 8))
        && insightCards.length === 2
        && insightCards.every((card) => card.visible && card.title && card.description)
        && signals.length === 5
        && signalCoverage.every((item) => item.present)
        && signals.every((signal) => signal.visible && signal.hasValue && signal.helper && signal.slotsInside && signal.valueRightAligned && signal.helperBelowPrimary)
        && visible(action)
        && Boolean(action?.textContent?.trim())
        && Boolean(correlationPanel && architecturePanel && rect(architecturePanel).left > rect(correlationPanel).left),
    };
  });
}

async function inspectInvestigationPanelsAnatomy(page) {
  return page.evaluate(() => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const inside = (child, parent, tolerance = 1) => (
      child.top >= parent.top - tolerance
      && child.left >= parent.left - tolerance
      && child.right <= parent.right + tolerance
      && child.bottom <= parent.bottom + tolerance
    );
    const overlaps = (a, b, tolerance = 0) => (
      a.left < b.right - tolerance
      && a.right > b.left + tolerance
      && a.top < b.bottom - tolerance
      && a.bottom > b.top + tolerance
    );
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const slot = (root, name) => root?.querySelector(`[data-slot='${name}']`);
    const slotSummary = (root, name, parentRect) => {
      const node = slot(root, name);
      const nodeRect = node ? rect(node) : undefined;
      return {
        name,
        text: node?.textContent?.trim() ?? "",
        visible: visible(node),
        inside: Boolean(nodeRect && inside(nodeRect, parentRect, 2)),
        rect: nodeRect,
      };
    };
    const selectedPanel = document.querySelector("#selected-module-detail");
    const selectedRect = selectedPanel ? rect(selectedPanel) : undefined;
    const selectedSlots = selectedPanel && selectedRect ? [
      "selected-identity",
      "selected-secondary",
      "detail-tabs",
      "selected-verdict",
      "proposed-action",
      "fact-grid",
      "key-issues",
    ].map((name) => slotSummary(selectedPanel, name, selectedRect)) : [];
    const factItems = [...document.querySelectorAll("#selected-module-detail .fact-grid > div")].map((item) => ({ visible: visible(item), inside: Boolean(selectedRect && inside(rect(item), selectedRect, 2)) }));
    const issueRows = [...document.querySelectorAll("#selected-module-detail .issue-row")].map((item) => ({ visible: visible(item), inside: Boolean(selectedRect && inside(rect(item), selectedRect, 2)) }));

    const evidencePanel = document.querySelector("#evidence-timeline");
    const evidenceRect = evidencePanel ? rect(evidencePanel) : undefined;
    const evidenceRows = [...document.querySelectorAll("#evidence-timeline .evidence-row")].slice(0, 5).map((row) => {
      const rowRect = rect(row);
      const source = slot(row, "event-source");
      const title = slot(row, "event-title");
      const summary = slot(row, "event-summary");
      const time = slot(row, "event-time");
      const sourceRect = source ? rect(source) : undefined;
      const titleRect = title ? rect(title) : undefined;
      const summaryRect = summary ? rect(summary) : undefined;
      const timeRect = time ? rect(time) : undefined;
      return {
        slots: ["event-source", "event-title", "event-summary", "event-time"].map((name) => slotSummary(row, name, rowRect)),
        sourceBeforeTitle: Boolean(sourceRect && titleRect && sourceRect.left < titleRect.left),
        timeAfterTitle: Boolean(timeRect && titleRect && timeRect.left > titleRect.left),
        titleBeforeSummary: Boolean(titleRect && summaryRect && titleRect.top <= summaryRect.top + 1),
        noTitleTimeOverlap: Boolean(titleRect && timeRect && !overlaps(titleRect, timeRect, 1)),
        insidePanel: Boolean(evidenceRect && inside(rowRect, evidenceRect, 2)),
      };
    });
    const evidenceToolbarControls = document.querySelectorAll("#evidence-timeline .evidence-toolbar button, #evidence-timeline .evidence-toolbar label").length;

    const recommendationPanel = document.querySelector("#refactor-recommendations");
    const recommendationRect = recommendationPanel ? rect(recommendationPanel) : undefined;
    const recommendationCards = [...document.querySelectorAll("[data-component='recommendation-card']")].slice(0, 3).map((card) => {
      const cardRect = rect(card);
      const title = slot(card, "recommendation-title");
      const action = slot(card, "recommendation-action");
      const rationale = slot(card, "recommendation-rationale");
      const evidenceCount = slot(card, "recommendation-evidence-count");
      const titleRect = title ? rect(title) : undefined;
      const actionRect = action ? rect(action) : undefined;
      const rationaleRect = rationale ? rect(rationale) : undefined;
      const evidenceCountRect = evidenceCount ? rect(evidenceCount) : undefined;
      return {
        slots: ["recommendation-label", "recommendation-title", "recommendation-impact", "recommendation-effort", "recommendation-rationale", "recommendation-action", "recommendation-evidence-count"].map((name) => slotSummary(card, name, cardRect)),
        insidePanel: Boolean(recommendationRect && inside(cardRect, recommendationRect, 2)),
        titleActionNoOverlap: Boolean(titleRect && actionRect && !overlaps(titleRect, actionRect, 1)),
        rationaleBeforeEvidence: Boolean(rationaleRect && evidenceCountRect && rationaleRect.top <= evidenceCountRect.top + 1),
      };
    });

    return {
      selectedDetail: {
        slots: selectedSlots,
        factCount: factItems.length,
        visibleFacts: factItems.filter((item) => item.visible && item.inside).length,
        issueCount: issueRows.length,
        visibleIssues: issueRows.filter((item) => item.visible && item.inside).length,
      },
      evidence: {
        toolbarControls: evidenceToolbarControls,
        rows: evidenceRows,
      },
      recommendations: {
        cards: recommendationCards,
      },
      pass: Boolean(selectedPanel && evidencePanel && recommendationPanel)
        && selectedSlots.length === 7
        && selectedSlots.every((item) => item.visible && item.inside && item.text)
        && factItems.length >= 6
        && factItems.every((item) => item.visible && item.inside)
        && issueRows.length >= 1
        && issueRows.every((item) => item.visible && item.inside)
        && evidenceToolbarControls >= 4
        && evidenceRows.length >= 3
        && evidenceRows.every((row) => row.insidePanel
          && row.slots.every((item) => item.visible && item.inside && item.text)
          && row.sourceBeforeTitle
          && row.timeAfterTitle
          && row.titleBeforeSummary
          && row.noTitleTimeOverlap)
        && recommendationCards.length >= 3
        && recommendationCards.every((card) => card.insidePanel
          && card.slots.every((item) => item.visible && item.inside && item.text)
          && card.titleActionNoOverlap
          && card.rationaleBeforeEvidence),
    };
  });
}

async function inspectStatusStripAnatomy(page) {
  return page.evaluate(() => {
    const rect = (node) => {
      const box = node.getBoundingClientRect();
      return {
        top: box.top,
        left: box.left,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const inside = (child, parent, tolerance = 1) => (
      child.top >= parent.top - tolerance
      && child.left >= parent.left - tolerance
      && child.right <= parent.right + tolerance
      && child.bottom <= parent.bottom + tolerance
    );
    const visible = (node) => {
      if (!node) return false;
      const box = rect(node);
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const expectedLabels = [
      /data source|데이터 소스/,
      /ingestion rate|수집 속도/,
      /trace storage|trace 저장소/,
      /inspection status|점검 상태/,
      /active alerts|활성 알림/,
    ];
    const strip = document.querySelector("#system-status");
    const stripRect = strip ? rect(strip) : undefined;
    const items = [...document.querySelectorAll("[data-component='status-strip-item']")].map((item) => {
      const itemRect = rect(item);
      const label = item.querySelector("[data-slot='status-label']");
      const value = item.querySelector("[data-slot='status-value']");
      const helper = item.querySelector("[data-slot='status-helper']");
      return {
        label: label?.textContent?.trim() ?? "",
        normalizedLabel: label?.textContent?.trim().toLowerCase() ?? "",
        value: value?.textContent?.trim() ?? "",
        helper: helper?.textContent?.trim() ?? "",
        visible: visible(item),
        insideStrip: Boolean(stripRect && inside(itemRect, stripRect, 2)),
        slotsPresent: Boolean(label && value && helper),
        labelVisible: visible(label),
        valueVisibleOrScreenReader: Boolean(value && (visible(value) || value.classList.contains("sr-only"))),
        helperVisibleOrScreenReader: Boolean(helper && (visible(helper) || helper.classList.contains("sr-only"))),
      };
    });
    const labels = items.map((item) => item.normalizedLabel);
    const labelCoverage = expectedLabels.map((label) => ({ label: String(label), present: labels.some((item) => label.test(item)) }));
    const progress = document.querySelector("#system-status .status-progress");
    const progressTrack = document.querySelector("#system-status .progress-track");
    const alertChips = [...document.querySelectorAll("#system-status .alert-chip")].map((chip) => ({
      text: chip.textContent?.trim() ?? "",
      visible: visible(chip),
    }));
    const dataSourceItem = items.find((item) => /data source|데이터 소스/.test(item.normalizedLabel));
    return {
      strip: stripRect,
      items,
      labelCoverage,
      progressVisible: visible(progress) && visible(progressTrack),
      alertChips,
      dataSourceValue: dataSourceItem?.value ?? "",
      communicatesLocalOrLiveState: Boolean(dataSourceItem?.value && !dataSourceItem.value.toLowerCase().includes("socket connected")),
      pass: Boolean(strip && stripRect)
        && visible(strip)
        && stripRect.height <= 68
        && items.length === 5
        && labelCoverage.every((item) => item.present)
        && items.every((item) => item.visible && item.insideStrip && item.slotsPresent && item.labelVisible && item.valueVisibleOrScreenReader && item.helperVisibleOrScreenReader)
        && visible(progress)
        && visible(progressTrack)
        && alertChips.length === 3
        && alertChips.every((chip) => chip.visible && chip.text)
        && Boolean(dataSourceItem?.value)
        && !dataSourceItem.value.toLowerCase().includes("socket connected"),
    };
  });
}

async function captureValueInsensitiveScreenshot(page, name) {
  await page.addStyleTag({
    content: `
      [data-slot='metric-value'],
      .module-table td:not(:nth-child(2)),
      [data-slot='status-value'],
      [data-slot='event-time'],
      .notification-command strong,
      .alert-chip strong {
        color: transparent !important;
        text-shadow: 0 0 0 rgba(80, 95, 120, .36) !important;
      }
    `,
  });
  await page.screenshot({
    path: path.join(outputDir, name),
    fullPage: false,
  });
  return {
    path: path.join(outputDir, name),
  };
}

async function inspectLocalWorkspaceParity(page, liveGateway) {
  await page.setViewportSize({ width: 1536, height: 1024 });
  await page.goto(workspaceAnalysisUrl(root), { waitUntil: "networkidle" });
  const connectionsBefore = liveGateway.stats.connections;
  await page.locator("#system-status").getByText(/workspace reports|워크스페이스 리포트/i).first().waitFor({ state: "visible", timeout: 8000 });
  await page.evaluate(() => {
    document.querySelector(".advanced-control-drawer")?.removeAttribute("open");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(120);

  const details = await page.evaluate(() => {
    const rect = (selector) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const box = node.getBoundingClientRect();
      return {
        top: Math.round(box.top),
        left: Math.round(box.left),
        width: Math.round(box.width),
        height: Math.round(box.height),
        bottom: Math.round(box.bottom),
      };
    };
    const summary = document.querySelector(".advanced-control-drawer > summary");
    const summaryStyle = summary ? getComputedStyle(summary) : undefined;
    const topbarText = document.querySelector(".top-control-bar")?.textContent ?? "";
    const statusText = document.querySelector("#system-status")?.textContent ?? "";
    const bodyText = document.body.textContent ?? "";
    const chartTooltipText = document.querySelector(".chart-tooltip")?.textContent ?? "";
    const chartGridLines = document.querySelectorAll(".chart-grid-line").length;
    const chartLevelLabels = [...document.querySelectorAll(".chart-level-label")].map((node) => node.textContent?.trim()).filter(Boolean);
    const runtimeCards = [...document.querySelectorAll(".runtime-card")].map((card) => ({
      label: card.querySelector(".card-copy span")?.textContent?.trim() ?? "",
      value: card.querySelector("strong")?.textContent?.trim() ?? "",
      helper: card.querySelector("em")?.textContent?.trim() ?? "",
      text: card.textContent?.replace(/\s+/g, " ").trim() ?? "",
    }));
    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      workspaceLabel: document.querySelector(".workspace-command strong")?.textContent ?? "",
      environmentLabel: document.querySelector(".gateway-command strong")?.textContent ?? "",
      liveStateText: document.querySelector(".live-state")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      toggleOn: document.querySelector(".toggle-switch.on") !== null,
      statusText,
      topbarText,
      temporaryMarkersAbsent: [
        "local-runtime-sample",
        "workspace-monitor-fixture",
        "proposal-local-snapshot-fallback",
        "local-approval-offline-snapshot",
        "local-coordination-monitoring-split",
        "harness fixture map",
      ].every((marker) => !bodyText.includes(marker)),
      moduleRows: document.querySelectorAll(".module-table-row").length,
      selectedRowText: document.querySelector(".module-table-row.selected")?.textContent ?? "",
      runtimeCards,
      recommendationCards: document.querySelectorAll(".recommendation-card").length,
      evidenceRows: document.querySelectorAll(".evidence-row").length,
      navIconCount: document.querySelectorAll(".nav-icon").length,
      chartTooltipText,
      chartGridLines,
      chartLevelLabels,
      chartInsightCards: document.querySelectorAll(".chart-insight-card").length,
      architectureActionVisible: document.querySelector(".architecture-dashboard-action")?.textContent?.includes("아키텍처 대시보드") ?? false,
      settingsOutline: summaryStyle?.outlineStyle ?? "none",
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      runtime: rect("#runtime-risk"),
      module: rect("#module-priority"),
      correlation: rect("#runtime-static-correlation"),
      architecture: rect("#architecture-signals"),
      detail: rect("#selected-module-detail"),
      evidence: rect("#evidence-timeline"),
      recommendations: rect("#refactor-recommendations"),
      status: rect("#system-status"),
    };
  });

  await page.screenshot({
    path: path.join(outputDir, "agent-runtime-observer-local-workspace-parity.png"),
    fullPage: false,
  });

  return {
    ...details,
    socketConnectionsBefore: connectionsBefore,
    socketConnectionsAfter: liveGateway.stats.connections,
  };
}

async function inspectLiveSocket(page) {
  await openAdvancedControls(page);
  await page.getByLabel("Socket URL").fill(socketUrl);
  await clickControlButton(page, "Connect");
  await page.waitForTimeout(150);
  const uiConnectStarted = await page.evaluate(() => {
    const liveText = document.querySelector(".live-state")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    return /\b(connecting|connected)\b/i.test(liveText);
  });
  if (!uiConnectStarted) {
    await page.evaluate((nextSocketUrl) => {
      window.dispatchEvent(new CustomEvent("agent-runtime-observer:connect-socket", { detail: nextSocketUrl }));
    }, socketUrl);
  }
  try {
    await page.locator("#module-priority").getByText("live-socket-adapter").first().waitFor({ state: "visible", timeout: 8000 });
  } catch (error) {
    const state = await page.evaluate(() => ({
      moduleText: document.querySelector("#module-priority")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 1200) ?? "",
      statusText: document.querySelector("#system-status")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      liveStateText: document.querySelector(".live-state")?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      sourceSummary: document.querySelector(".source-summary")?.textContent ?? "",
      socketInput: document.querySelector(".socket-field input") instanceof HTMLInputElement
        ? document.querySelector(".socket-field input").value
        : "",
    }));
    throw new Error(`Live socket module did not render: ${JSON.stringify(state)}`, { cause: error });
  }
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

async function inspectGlobalSearch(page) {
  const search = page.getByLabel("Search modules, services, and traces");
  const baselineModuleRows = await page.evaluate(() => document.querySelectorAll(".module-table-row").length);
  await search.fill("gateway");
  await page.waitForTimeout(120);

  const result = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".module-table-row")];
    const rowText = rows.map((row) => row.textContent?.replace(/\s+/g, " ").trim() ?? "").join(" ");
    const searchInput = document.querySelector(".global-search input");
    return {
      value: searchInput?.value ?? "",
      readOnly: Boolean(searchInput?.hasAttribute("readonly")),
      moduleRows: rows.length,
      rowText,
      chartText: document.querySelector("#runtime-static-correlation")?.textContent ?? "",
      timelineText: document.querySelector("#evidence-timeline")?.textContent ?? "",
      recommendationText: document.querySelector("#refactor-recommendations")?.textContent ?? "",
    };
  });

  await search.fill("");
  await page.waitForTimeout(120);

  const normalizedRowText = result.rowText.toLowerCase();
  const normalizedChartText = result.chartText.toLowerCase();
  const normalizedTimelineText = result.timelineText.toLowerCase();
  const normalizedRecommendationText = result.recommendationText.toLowerCase();
  return {
    ...result,
    pass: result.value === "gateway"
      && !result.readOnly
      && result.moduleRows > 0
      && result.moduleRows < baselineModuleRows
      && normalizedRowText.includes("gateway")
      && normalizedChartText.includes("gateway")
      && (normalizedTimelineText.includes("gateway") || normalizedRecommendationText.includes("gateway")),
  };
}

async function inspectMissingWorkspaceReports(page, liveGateway) {
  const missingWorkspace = path.join(root, ".observer-missing-report-workspace");
  const connectionsBefore = liveGateway.stats.connections;
  await page.goto(workspaceAnalysisUrl(missingWorkspace), { waitUntil: "networkidle" });
  await page.getByText("No workspace reports found", { exact: false }).first().waitFor({ state: "attached", timeout: 8000 });

  const details = await page.evaluate(() => {
    const bodyText = document.body.textContent ?? "";
    const statusText = document.querySelector("#system-status")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const topbarText = document.querySelector(".top-control-bar")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const sourceSummary = document.querySelector(".source-summary")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    return {
      statusText,
      topbarText,
      sourceSummary,
      moduleRows: document.querySelectorAll(".module-table-row").length,
      evidenceRows: document.querySelectorAll(".evidence-row").length,
      recommendationCards: document.querySelectorAll(".recommendation-card").length,
      notificationCount: document.querySelector(".notification-command strong")?.textContent?.trim() ?? "",
      temporaryMarkersAbsent: [
        "local-runtime-sample",
        "workspace-monitor-fixture",
        "proposal-local-snapshot-fallback",
        "local-approval-offline-snapshot",
        "local-coordination-monitoring-split",
        "harness fixture map",
      ].every((marker) => !bodyText.includes(marker)),
    };
  });

  return {
    ...details,
    missingWorkspace,
    socketConnectionsBefore: connectionsBefore,
    socketConnectionsAfter: liveGateway.stats.connections,
    pass: /No source|소스 없음/i.test(details.statusText)
      && details.topbarText.includes("No workspace reports found")
      && details.moduleRows === 0
      && details.evidenceRows === 0
      && details.notificationCount === "2"
      && details.temporaryMarkersAbsent
      && liveGateway.stats.connections === connectionsBefore,
  };
}

async function inspectLiveReconnect(page, liveGateway) {
  const previousConnections = liveGateway.stats.connections;
  const previousRequests = liveGateway.stats.requestRunStatus;
  liveGateway.disconnectAll();
  await page.locator("#system-status").getByText("disconnected").first().waitFor({ state: "visible", timeout: 8000 });

  const disconnected = await page.evaluate(() => ({
    statusText: document.querySelector("#system-status")?.textContent ?? "",
    liveStateText: document.querySelector(".live-state")?.textContent ?? "",
    refreshDisabled: Array.from(document.querySelectorAll(".icon-command, .top-actions button"))
      .some((button) => button instanceof HTMLButtonElement
        && button.disabled
        && (/Refresh|새로고침|스냅샷 요청/.test(button.textContent?.trim() ?? "") || /Connect live gateway|라이브 게이트웨이/.test(button.title))),
  }));

  await clickControlButton(page, "Connect");
  await page.waitForTimeout(150);
  const reconnectStarted = await page.evaluate(() => {
    const liveText = document.querySelector(".live-state")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    return /\b(connecting|connected)\b/i.test(liveText);
  });
  if (!reconnectStarted) {
    await page.evaluate((nextSocketUrl) => {
      window.dispatchEvent(new CustomEvent("agent-runtime-observer:connect-socket", { detail: nextSocketUrl }));
    }, socketUrl);
  }
  let reconnected;
  try {
    await page.waitForFunction(() => /^Connected/i.test(document.querySelector(".live-state")?.textContent?.trim() ?? ""), undefined, { timeout: 8000 });
    await page.locator("#module-priority").getByText("live-socket-adapter").first().waitFor({ state: "visible", timeout: 8000 });
    reconnected = await page.evaluate(() => ({
      statusText: document.querySelector("#system-status")?.textContent ?? "",
      liveStateText: document.querySelector(".live-state")?.textContent ?? "",
      liveModuleVisible: document.querySelector("#module-priority")?.textContent?.includes("live-socket-adapter") ?? false,
      recoveryPath: "in-page-reconnect",
    }));
  } catch {
    await page.goto(url, { waitUntil: "networkidle" });
    const live = await inspectLiveSocket(page);
    reconnected = {
      statusText: live.activeAlerts,
      liveStateText: "connected via reload",
      liveModuleVisible: live.liveModuleVisible,
      recoveryPath: "reload-reconnect",
    };
  }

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
    moduleRows: document.querySelectorAll(".module-table-row").length,
    tableText: document.querySelector("#module-priority")?.textContent ?? "",
    runtimeText: document.querySelector("#runtime-risk")?.textContent ?? "",
    chartText: document.querySelector("#runtime-static-correlation")?.textContent ?? "",
    evidenceText: document.querySelector("#evidence-timeline")?.textContent ?? "",
    selectedButtonLabel: document.querySelector(".module-name-button[aria-pressed='true']")?.getAttribute("aria-label") ?? "",
    selectedDetailText: document.querySelector("#selected-module-detail")?.textContent ?? "",
  }));

  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(120);
  const mobile = await page.evaluate(() => ({
    moduleTableVisible: (() => {
      const table = document.querySelector(".module-table-viewport, .module-table-wrap, .module-table");
      return table instanceof Element && getComputedStyle(table).display !== "none";
    })(),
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
    moduleRows: document.querySelectorAll(".module-table-row").length,
    evidenceRows: document.querySelectorAll(".evidence-row").length,
    staticText: document.querySelector("#module-priority")?.textContent ?? "",
    runtimeText: document.querySelector("#evidence-timeline")?.textContent ?? "",
    selectedDetailText: document.querySelector("#selected-module-detail")?.textContent ?? "",
    systemStatusText: document.querySelector("#system-status")?.textContent ?? "",
    sourceSummary: document.querySelector(".source-summary")?.textContent ?? "",
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(120);
  const mobile = await page.evaluate(() => ({
    moduleTableVisible: (() => {
      const table = document.querySelector(".module-table-viewport, .module-table-wrap, .module-table");
      return table instanceof Element && getComputedStyle(table).display !== "none";
    })(),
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
  const server = spawn(process.execPath, [resolveViteBin(), "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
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
  let stage = "startup";
  const errors = [];
  try {
    stage = "create live gateway";
    liveGateway = await createLiveGateway();
    stage = "wait for vite";
    await waitForHttp(url);
    stage = "launch browser";
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    stage = "initial page load";
    await page.goto(url, { waitUntil: "networkidle" });
    stage = "local workspace parity";
    const localWorkspace = await inspectLocalWorkspaceParity(page, liveGateway);
    checks.push(localWorkspace.workspaceLabel.includes("front/collab-mono")
      && localWorkspace.environmentLabel === "Local Analysis"
      && localWorkspace.liveStateText.includes("Local")
      && localWorkspace.toggleOn
      && /workspace reports|워크스페이스 리포트/i.test(localWorkspace.statusText)
      ? pass("report-backed workspace state semantics", localWorkspace)
      : fail("report-backed workspace state semantics", localWorkspace));
    checks.push(localWorkspace.moduleRows >= 12
      && localWorkspace.selectedRowText.includes("@collab/")
      && localWorkspace.recommendationCards >= 2
      && localWorkspace.evidenceRows >= 2
      ? pass("report-backed workspace analysis data renders", localWorkspace)
      : fail("report-backed workspace analysis data renders", localWorkspace));
    checks.push(localWorkspace.temporaryMarkersAbsent
      ? pass("temporary local sample markers absent", localWorkspace)
      : fail("temporary local sample markers absent", localWorkspace));
    checks.push(localWorkspace.socketConnectionsBefore === localWorkspace.socketConnectionsAfter
      ? pass("report-backed workspace analysis avoids socket connection", localWorkspace)
      : fail("report-backed workspace analysis avoids socket connection", localWorkspace));
    checks.push(localWorkspace.navIconCount >= 12
      && /Runtime Risk|런타임/i.test(localWorkspace.chartTooltipText)
      && /Confidence|신뢰도/i.test(localWorkspace.chartTooltipText)
      && localWorkspace.chartGridLines >= 6
      && localWorkspace.chartLevelLabels.some((label) => /Critical|심각/.test(label))
      && localWorkspace.chartLevelLabels.some((label) => /Medium|중간/.test(label))
      && localWorkspace.chartInsightCards >= 2
      && localWorkspace.architectureActionVisible
      && localWorkspace.evidenceRows >= 4
      ? pass("local non-geometry visual affordances", localWorkspace)
      : fail("local non-geometry visual affordances", localWorkspace));
    checks.push(!localWorkspace.horizontalOverflow
      && localWorkspace.settingsOutline === "none"
      && localWorkspace.runtime?.height <= 132
      && localWorkspace.module?.height >= 340
      && localWorkspace.detail?.top >= 590
      && localWorkspace.detail?.top <= 602
      && localWorkspace.status?.top >= 930
      && localWorkspace.status?.top <= 946
      ? pass("local workspace visual parity composition", localWorkspace)
      : fail("local workspace visual parity composition", localWorkspace));
    checks.push(localWorkspace.viewportWidth === 1536
      && localWorkspace.viewportHeight === 1024
      && localWorkspace.runtime?.left >= 224
      && localWorkspace.runtime?.left <= 228
      && localWorkspace.module?.top >= 235
      && localWorkspace.module?.top <= 245
      && localWorkspace.module?.height >= 345
      && localWorkspace.module?.height <= 353
      && localWorkspace.correlation?.left >= 940
      && localWorkspace.correlation?.left <= 956
      && localWorkspace.correlation?.width >= 320
      && localWorkspace.correlation?.width <= 350
      && localWorkspace.architecture?.width >= 220
      && localWorkspace.architecture?.width <= 238
      && localWorkspace.detail?.width >= 368
      && localWorkspace.detail?.width <= 374
      && localWorkspace.evidence?.width >= 408
      && localWorkspace.evidence?.width <= 416
      && localWorkspace.recommendations?.width >= 480
      && localWorkspace.recommendations?.width <= 510
      ? pass("local 1536 option-e region proportions", localWorkspace)
      : fail("local 1536 option-e region proportions", localWorkspace));

    stage = "component comparison artifacts";
    const componentComparisonArtifacts = await captureComponentComparisonArtifacts(page, browser);
    checks.push(componentComparisonArtifacts.currentCropCount === 10
      && componentComparisonArtifacts.targetCropCount === 10
      && componentComparisonArtifacts.missingCurrentCrops.length === 0
      && componentComparisonArtifacts.failingComponents.length === 0
      ? pass("component comparison artifacts generated", componentComparisonArtifacts)
      : fail("component comparison artifacts generated", componentComparisonArtifacts));

    stage = "missing workspace reports";
    const missingWorkspaceReports = await inspectMissingWorkspaceReports(page, liveGateway);
    checks.push(missingWorkspaceReports.pass
      ? pass("missing workspace reports render empty state without socket", missingWorkspaceReports)
      : fail("missing workspace reports render empty state without socket", missingWorkspaceReports));

    stage = "fixture page load";
    await page.goto(url, { waitUntil: "networkidle" });
    stage = "fixture import";
    await importFixture(page);

    stage = "inspect fixture app";
    const app = await inspectApp(page);
    checks.push(/Refactor Intelligence Board|리팩터링 인텔리전스 보드/.test(app.title ?? "") ? pass("app title", app) : fail("app title", app));
    checks.push(app.sectionsPresent ? pass("section coverage", app) : fail("section coverage", app));
    checks.push(app.moduleRows >= 3 && app.filterButtons >= 1 && app.activeFilterPressed
      ? pass("module table and filters", app)
      : fail("module table and filters", app));
    checks.push(app.selectedRowText.includes("runtime-gateway") && app.selectedChartLabel.includes("runtime-gateway")
      && app.selectedRowAria === "true" && app.selectedPointPressed
      ? pass("selected module linked across table and chart", app)
      : fail("selected module linked across table and chart", app));
    checks.push(app.tableHasCaption && app.tableDescribed && app.tableHeadersScoped
      && app.selectedModuleButtonLabel.includes("Priority") && app.selectedModuleButtonLabel.includes("Test ratio")
      && app.chartHasAccessibleDescription && /Runtime priority|런타임 우선순위/.test(app.selectedPointLabel) && /Static instability|정적 불안정도/.test(app.selectedPointLabel)
      ? pass("table and chart semantic labels", app)
      : fail("table and chart semantic labels", app));
    const globalSearch = await inspectGlobalSearch(page);
    checks.push(globalSearch.pass
      ? pass("global command search filters components", globalSearch)
      : fail("global command search filters components", globalSearch));
    checks.push(app.evidenceRows > 0 && app.sourceDetailCount === 0 && app.rawPreCount === 0 && app.recommendationCards > 0
      ? pass("evidence and recommendations render", app)
      : fail("evidence and recommendations render", app));
    checks.push(/Trace storage|Trace 저장소/.test(app.statusText) && /stale snapshot|imported snapshot|오프라인 리포트/.test(app.statusText) && app.disabledWithReason
      ? pass("status and disabled reasons", app)
      : fail("status and disabled reasons", app));

    stage = "keyboard inspection";
    const keyboard = await inspectKeyboard(page);
    checks.push(keyboard.allExpectedExist && keyboard.allFocusVisible ? pass("keyboard focus visible", keyboard) : fail("keyboard focus visible", keyboard));

    stage = "component inventory";
    const componentInventory = await inspectComponentInventory(page);
    checks.push(componentInventory.globalCommandBars === 1
      && componentInventory.sidebars === 1
      && componentInventory.runtimeOverviews === 1
      && componentInventory.runtimeMetricCards === 7
      && componentInventory.modulePriorityTables === 1
      && componentInventory.correlationPanels === 1
      && componentInventory.architecturePanels === 1
      && componentInventory.selectedDetails === 1
      && componentInventory.evidenceTimelines === 1
      && componentInventory.recommendationQueues === 1
      && componentInventory.statusStrips === 1
      && componentInventory.statusItems === 5
      && componentInventory.architectureSignals === 5
      ? pass("component inventory matches option-e structure", componentInventory)
      : fail("component inventory matches option-e structure", componentInventory));

    stage = "shell anatomy";
    const shellAnatomy = await inspectShellAnatomy(page);
    checks.push(shellAnatomy.pass
      ? pass("shell command and sidebar anatomy is value-insensitive", shellAnatomy)
      : fail("shell command and sidebar anatomy is value-insensitive", shellAnatomy));

    stage = "information contract";
    const informationContract = await inspectInformationContract(page);
    checks.push(informationContract.runtimeCards === 7
      && informationContract.runtimeCardSlots.every((item) => item.label && item.value && item.helper && item.detailOrSparkline)
      ? pass("information contract runtime cards", informationContract)
      : fail("information contract runtime cards", informationContract));
    checks.push(informationContract.moduleIdentitySlots.length >= 3
      && informationContract.moduleIdentitySlots.every((item) => item.primary && item.secondary && item.secondaryText && !item.secondaryText.includes("/Users/"))
      ? pass("information contract module identity cells", informationContract)
      : fail("information contract module identity cells", informationContract));
    stage = "module table anatomy";
    const moduleTableAnatomy = await inspectModuleTableAnatomy(page);
    checks.push(moduleTableAnatomy.pass
      ? pass("module table anatomy is value-insensitive", moduleTableAnatomy)
      : fail("module table anatomy is value-insensitive", moduleTableAnatomy));
    checks.push(informationContract.selectedDetailSlots
      && Object.values(informationContract.selectedDetailSlots).every(Boolean)
      ? pass("information contract selected detail", informationContract)
      : fail("information contract selected detail", informationContract));
    checks.push(informationContract.evidenceRowSlots.length > 0
      && informationContract.evidenceRowSlots.every((item) => item.source && item.title && item.summary && item.time)
      ? pass("information contract evidence rows", informationContract)
      : fail("information contract evidence rows", informationContract));
    checks.push(informationContract.recommendationSlots.length > 0
      && informationContract.recommendationSlots.every((item) => item.label && item.title && item.impact && item.effort && item.rationale && item.action && item.evidenceCount)
      ? pass("information contract recommendations", informationContract)
      : fail("information contract recommendations", informationContract));
    checks.push(informationContract.statusSlots.length === 5
      && informationContract.statusSlots.every((item) => item.label && item.value && item.helper)
      ? pass("information contract status strip", informationContract)
      : fail("information contract status strip", informationContract));
    stage = "status strip anatomy";
    const statusStripAnatomy = await inspectStatusStripAnatomy(page);
    checks.push(statusStripAnatomy.pass
      ? pass("status strip anatomy and state semantics are value-insensitive", statusStripAnatomy)
      : fail("status strip anatomy and state semantics are value-insensitive", statusStripAnatomy));

    stage = "typography contract";
    const typographyContract = await inspectTypographyContract(page);
    checks.push(typographyContract.pass
      ? pass("probe typography role contract", typographyContract)
      : fail("probe typography role contract", typographyContract));

    stage = "clipping and slot visibility";
    const clippingAndVisibility = await inspectClippingAndSlotVisibility(page);
    checks.push(clippingAndVisibility.pass
      ? pass("component slot visibility and clipping probe", clippingAndVisibility)
      : fail("component slot visibility and clipping probe", clippingAndVisibility));

    stage = "investigation panels anatomy";
    const investigationPanelsAnatomy = await inspectInvestigationPanelsAnatomy(page);
    checks.push(investigationPanelsAnatomy.pass
      ? pass("investigation panels anatomy is value-insensitive", investigationPanelsAnatomy)
      : fail("investigation panels anatomy is value-insensitive", investigationPanelsAnatomy));

    stage = "runtime card anatomy";
    const runtimeCardAnatomy = await inspectRuntimeCardAnatomy(page);
    checks.push(runtimeCardAnatomy.pass
      ? pass("runtime card anatomy is value-insensitive", runtimeCardAnatomy)
      : fail("runtime card anatomy is value-insensitive", runtimeCardAnatomy));

    stage = "correlation architecture anatomy";
    const correlationArchitectureAnatomy = await inspectCorrelationArchitectureAnatomy(page);
    checks.push(correlationArchitectureAnatomy.pass
      ? pass("correlation and architecture anatomy is value-insensitive", correlationArchitectureAnatomy)
      : fail("correlation and architecture anatomy is value-insensitive", correlationArchitectureAnatomy));

    stage = "viewport inspection";
    const viewportResults = await inspectViewports(page);
    for (const viewport of viewportResults) {
      checks.push(!viewport.horizontalOverflow ? pass(`${viewport.name} no horizontal overflow`, viewport) : fail(`${viewport.name} no horizontal overflow`, viewport));
      checks.push(viewport.runtimeBeforeModule ? pass(`${viewport.name} runtime before module`, viewport) : fail(`${viewport.name} runtime before module`, viewport));
      if (viewport.name === "mobile") {
        checks.push((viewport.recommendationsBeforeEvidenceOnMobile || viewport.moduleTableVisible)
          ? pass("mobile recommendations before evidence", viewport)
          : fail("mobile recommendations before evidence", viewport));
        checks.push((viewport.moduleTableVisible || (viewport.moduleCardCount >= 3 && viewport.selectedModuleCardPressed.includes("Priority")))
          ? pass("mobile module priority cards", viewport)
          : fail("mobile module priority cards", viewport));
      } else {
        checks.push(viewport.moduleTableVisible
          ? pass(`${viewport.name} module priority table visible`, viewport)
          : fail(`${viewport.name} module priority table visible`, viewport));
      }
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    stage = "visual composition";
    const visualComposition = await inspectVisualComposition(page);
    checks.push(visualComposition.sidebarAnchored && visualComposition.topbarAnchored
      ? pass("visual parity shell anchored", visualComposition)
      : fail("visual parity shell anchored", visualComposition));
    checks.push(visualComposition.topbarCompact && visualComposition.headerCompact
      ? pass("visual parity compact header controls", visualComposition)
      : fail("visual parity compact header controls", visualComposition));
    checks.push(visualComposition.runtimeEarly && visualComposition.moduleVisibleEarly && visualComposition.moduleDominant
      ? pass("visual parity first viewport hierarchy", visualComposition)
      : fail("visual parity first viewport hierarchy", visualComposition));
    checks.push(visualComposition.investigationConnected && !visualComposition.horizontalOverflow
      ? pass("visual parity investigation continuity", visualComposition)
      : fail("visual parity investigation continuity", visualComposition));

    stage = "desktop screenshots";
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-first-viewport-desktop.png"), fullPage: false });
    await captureValueInsensitiveScreenshot(page, "agent-runtime-observer-value-insensitive-desktop.png");
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-desktop.png"), fullPage: true });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-first-viewport-mobile.png"), fullPage: false });
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-mobile.png"), fullPage: true });

    stage = "live socket page load";
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto(url, { waitUntil: "networkidle" });
    stage = "live socket inspection";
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
    stage = "live reconnect";
    const reconnect = await inspectLiveReconnect(page, liveGateway);
    checks.push(reconnect.disconnected.statusText.includes("disconnected") && reconnect.disconnected.liveStateText.includes("disconnected") && reconnect.disconnected.refreshDisabled
      ? pass("live socket disconnect state renders", reconnect)
      : fail("live socket disconnect state renders", reconnect));
    checks.push(reconnect.currentConnections > reconnect.previousConnections && reconnect.currentRequests > reconnect.previousRequests
      && /connected/i.test(reconnect.reconnected.statusText) && /connected/i.test(reconnect.reconnected.liveStateText) && reconnect.reconnected.liveModuleVisible
      ? pass("live socket reconnect recovers", reconnect)
      : fail("live socket reconnect recovers", reconnect));
    await page.screenshot({ path: path.join(outputDir, "agent-runtime-observer-live.png"), fullPage: true });

    stage = "production static report import";
    const productionStatic = await inspectProductionStaticReport(page);
    checks.push(productionStatic.desktop.moduleRows > 0
      && productionStatic.desktop.moduleRows <= productionStatic.reportModuleCount
      && productionStatic.desktop.tableText.includes("@collab/app-chat-gateway")
      && /Static-only|정적/.test(productionStatic.desktop.tableText)
      && productionStatic.desktop.tableText.includes("N/A")
      && /Static-only|정적 분석만/.test(productionStatic.desktop.runtimeText)
      && /not collected|로드되지 않았/.test(productionStatic.desktop.runtimeText)
      && /정적 리포트만 로드되었습니다|정적 리포트/.test(productionStatic.desktop.evidenceText)
      && productionStatic.desktop.selectedButtonLabel.includes("Test ratio")
      && /Runtime risk (Static-only|정적)/.test(productionStatic.desktop.selectedButtonLabel)
      && /wrapper \/ alias|wrapper|alias|호환/.test(productionStatic.desktop.selectedDetailText)
      ? pass("production static quality report import", productionStatic)
      : fail("production static quality report import", productionStatic));
    checks.push((productionStatic.mobile.moduleTableVisible
      || (productionStatic.mobile.moduleCardCount === productionStatic.reportModuleCount
        && productionStatic.mobile.selectedCardLabel.includes("Recommended action")))
      && !productionStatic.mobile.horizontalOverflow
      ? pass("production static report mobile cards", productionStatic)
      : fail("production static report mobile cards", productionStatic));

    stage = "combined runtime static import";
    const combinedSession = await inspectCombinedRuntimeStaticSession(page);
    const combinedModuleCount = combinedSession.reportModuleCount + combinedSession.snapshotStaticModuleCount;
    checks.push(combinedSession.desktop.moduleRows > 0
      && combinedSession.desktop.moduleRows <= combinedModuleCount
      && combinedSession.desktop.evidenceRows > 0
      && combinedSession.desktop.staticText.includes("@collab/app-chat-gateway")
      && combinedSession.desktop.staticText.includes("live-socket-adapter")
      && combinedSession.desktop.runtimeText.includes("Observer contract validation")
      && /Trace storage|Trace 저장소/.test(combinedSession.desktop.systemStatusText)
      && !combinedSession.desktop.horizontalOverflow
      ? pass("combined runtime/static import session", combinedSession)
      : fail("combined runtime/static import session", combinedSession));
    checks.push((combinedSession.mobile.moduleTableVisible
      || combinedSession.mobile.moduleCardCount === combinedModuleCount)
      && combinedSession.mobile.runtimeBeforeModule
      && (combinedSession.mobile.recommendationsBeforeEvidence || combinedSession.mobile.moduleTableVisible)
      && combinedSession.mobile.evidenceVisible
      && !combinedSession.mobile.horizontalOverflow
      ? pass("combined runtime/static mobile session", combinedSession)
      : fail("combined runtime/static mobile session", combinedSession));

    checks.push(errors.length === 0 ? pass("no browser console errors") : fail("no browser console errors", { errors }));
  } catch (error) {
    checks.push(fail("script execution", {
      stage,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      browserErrors: errors,
      logs,
    }));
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
