const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const base = path.join(root, "resources/plan/observer/visual-design-loop");

const fileUrl = (relativePath) => {
  return `file://${path.join(base, relativePath)}`;
};

const expectedComponents = [
  {
    id: "runtime-risk-overview",
    width: 1287,
    height: 123,
    sourcePosition: "-226px -104px",
    impl: "04-components/components/runtime-risk-overview/runtime-risk-overview-implementation.html",
    comparison: "04-components/components/runtime-risk-overview/runtime-risk-overview-comparison.html",
    frameSelector: ".runtime-risk-overview",
    comparisonFrameSelector: ".runtime-frame",
    comparisonIframeSelector: ".runtime-iframe",
    cropSelector: ".runtime-source-crop",
  },
  {
    id: "module-priority-panel",
    width: 710,
    height: 349,
    sourcePosition: "-226px -235px",
    impl: "04-components/components/module-priority-panel/module-priority-panel-implementation.html",
    comparison: "04-components/components/module-priority-panel/module-priority-panel-comparison.html",
    frameSelector: ".module-priority-panel",
    comparisonFrameSelector: ".comparison-frame",
    comparisonIframeSelector: ".comparison-iframe",
    cropSelector: ".source-crop",
  },
  {
    id: "runtime-static-correlation-panel",
    width: 327,
    height: 349,
    sourcePosition: "-948px -235px",
    impl: "04-components/components/runtime-static-correlation-panel/runtime-static-correlation-panel-implementation.html",
    comparison: "04-components/components/runtime-static-correlation-panel/runtime-static-correlation-panel-comparison.html",
    frameSelector: ".correlation-panel",
    comparisonFrameSelector: ".correlation-frame",
    comparisonIframeSelector: ".correlation-iframe",
    cropSelector: ".correlation-source-crop",
  },
  {
    id: "architecture-signals-panel",
    width: 229,
    height: 349,
    sourcePosition: "-1284px -235px",
    impl: "04-components/components/architecture-signals-panel/architecture-signals-panel-implementation.html",
    comparison: "04-components/components/architecture-signals-panel/architecture-signals-panel-comparison.html",
    frameSelector: ".architecture-signals-panel",
    comparisonFrameSelector: ".architecture-frame",
    comparisonIframeSelector: ".architecture-iframe",
    cropSelector: ".architecture-source-crop",
  },
  {
    id: "selected-module-detail-panel",
    width: 371,
    height: 310,
    sourcePosition: "-226px -596px",
    impl: "04-components/components/selected-module-detail-panel/selected-module-detail-panel-implementation.html",
    comparison: "04-components/components/selected-module-detail-panel/selected-module-detail-panel-comparison.html",
    frameSelector: ".selected-module-detail-panel",
    comparisonFrameSelector: ".detail-frame",
    comparisonIframeSelector: ".detail-iframe",
    cropSelector: ".detail-source-crop",
  },
  {
    id: "evidence-timeline-panel",
    width: 411,
    height: 310,
    sourcePosition: "-606px -596px",
    impl: "04-components/components/evidence-timeline-panel/evidence-timeline-panel-implementation.html",
    comparison: "04-components/components/evidence-timeline-panel/evidence-timeline-panel-comparison.html",
    frameSelector: ".evidence-timeline-panel",
    comparisonFrameSelector: ".timeline-frame",
    comparisonIframeSelector: ".timeline-iframe",
    cropSelector: ".timeline-source-crop",
  },
  {
    id: "refactor-recommendations-panel",
    width: 485,
    height: 310,
    sourcePosition: "-1028px -596px",
    impl: "04-components/components/refactor-recommendations-panel/refactor-recommendations-panel-implementation.html",
    comparison: "04-components/components/refactor-recommendations-panel/refactor-recommendations-panel-comparison.html",
    frameSelector: ".recommendations-panel",
    comparisonFrameSelector: ".recommendations-frame",
    comparisonIframeSelector: ".recommendations-iframe",
    cropSelector: ".recommendations-source-crop",
  },
  {
    id: "system-status-strip",
    width: 1287,
    height: 63,
    sourcePosition: "-226px -934px",
    impl: "04-components/components/system-status-strip/system-status-strip-implementation.html",
    comparison: "04-components/components/system-status-strip/system-status-strip-comparison.html",
    frameSelector: ".system-status-strip",
    comparisonFrameSelector: ".system-frame",
    comparisonIframeSelector: ".system-iframe",
    cropSelector: ".system-source-crop",
  },
];

const pass = (name, details = {}) => ({ name, status: "pass", details });
const fail = (name, details = {}) => ({ name, status: "fail", details });

async function inspectComponentImplementation(page, component) {
  await page.goto(fileUrl(component.impl));
  await page.waitForLoadState("networkidle");
  return page.evaluate(({ frameSelector, width, height }) => {
    const frame = document.querySelector(frameSelector);
    if (!frame) return { exists: false };
    const rect = frame.getBoundingClientRect();
    const outside = [...frame.querySelectorAll("*")].filter((node) => {
      const child = node.getBoundingClientRect();
      if (child.width === 0 && child.height === 0) return false;
      return !(
        child.left >= rect.left - 0.5 &&
        child.top >= rect.top - 0.5 &&
        child.right <= rect.right + 0.5 &&
        child.bottom <= rect.bottom + 0.5
      );
    });
    return {
      exists: true,
      width: rect.width,
      height: rect.height,
      expectedWidth: width,
      expectedHeight: height,
      allInside: outside.length === 0,
      outsideCount: outside.length,
    };
  }, component);
}

async function inspectComponentComparison(page, component) {
  await page.goto(fileUrl(component.comparison));
  await page.waitForLoadState("networkidle");
  return page.evaluate((component) => {
    const source = document.querySelector(component.comparisonFrameSelector);
    const iframe = document.querySelector(component.comparisonIframeSelector);
    const crop = document.querySelector(component.cropSelector);
    if (!source || !iframe || !crop) return { exists: false };
    const sourceRect = source.getBoundingClientRect();
    const iframeRect = iframe.getBoundingClientRect();
    const style = getComputedStyle(crop);
    return {
      exists: true,
      sourceWidth: sourceRect.width,
      sourceHeight: sourceRect.height,
      iframeWidth: iframeRect.width,
      iframeHeight: iframeRect.height,
      sourcePosition: style.backgroundPosition,
      backgroundSize: style.backgroundSize,
      expectedPosition: component.sourcePosition,
    };
  }, component);
}

async function inspectResponsive(page) {
  await page.goto(fileUrl("03-layout/option-e-responsive-layout-workbench.html"));
  await page.waitForLoadState("networkidle");
  const viewports = [
    { name: "desktop", width: 1360, height: 1200 },
    { name: "tablet", width: 820, height: 1200 },
    { name: "mobile", width: 390, height: 1200 },
  ];
  const results = [];
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.waitForTimeout(50);
    const result = await page.evaluate((name) => {
      const order = [...document.querySelectorAll(".mobile [data-mobile-order]")].map((node) =>
        node.getAttribute("data-mobile-order")
      );
      return {
        name,
        previewCount: document.querySelectorAll(".preview").length,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
        order,
      };
    }, viewport.name);
    results.push(result);
  }
  return results;
}

async function inspectRepeated(page) {
  await page.goto(fileUrl("04-components/option-e-repeated-components-workbench.html"));
  await page.waitForLoadState("networkidle");
  return page.evaluate(() => ({
    familyCount: document.querySelectorAll(".family").length,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
}

async function inspectState(page) {
  await page.goto(fileUrl("04-components/option-e-state-interaction-workbench.html"));
  await page.waitForLoadState("networkidle");
  return page.evaluate(() => ({
    panelCount: document.querySelectorAll(".panel").length,
    focusedSamples: document.querySelectorAll(".focused").length,
    staleSamples: document.querySelectorAll(".stale").length,
    disconnectedSamples: document.querySelectorAll(".disconnected").length,
    emptyStates: document.querySelectorAll(".empty-state").length,
    disabledControls: document.querySelectorAll(":disabled").length,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
}

function findForbiddenArtifacts() {
  const paths = [
    path.join(base, "04-components"),
    path.join(base, "04-components/components"),
  ];
  const found = [];
  const visit = (target) => {
    if (!fs.existsSync(target)) return;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const child of fs.readdirSync(target)) visit(path.join(target, child));
      return;
    }
    if (target.endsWith(".png") || target.endsWith(".pdf")) {
      found.push(path.relative(base, target));
    }
  };
  paths.forEach(visit);
  return [...new Set(found)].sort();
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 1200 }, deviceScaleFactor: 1 });
  const checks = [];

  for (const component of expectedComponents) {
    const impl = await inspectComponentImplementation(page, component);
    checks.push(
      impl.exists &&
        impl.width === component.width &&
        impl.height === component.height &&
        impl.allInside
        ? pass(`${component.id} implementation frame`, impl)
        : fail(`${component.id} implementation frame`, impl)
    );

    const comparison = await inspectComponentComparison(page, component);
    checks.push(
      comparison.exists &&
        comparison.sourceWidth === component.width &&
        comparison.sourceHeight === component.height &&
        comparison.iframeWidth === component.width &&
        comparison.iframeHeight === component.height &&
        comparison.sourcePosition === component.sourcePosition
        ? pass(`${component.id} comparison crop`, comparison)
        : fail(`${component.id} comparison crop`, comparison)
    );
  }

  const responsive = await inspectResponsive(page);
  const expectedMobileOrder = [
    "1-live-state",
    "2-runtime-risk",
    "3-filters",
    "4-priority-modules",
    "5-selected-module-detail",
    "6-recommendations",
    "7-evidence-timeline",
    "8-system-status",
  ];
  checks.push(
    responsive.every((item) => item.previewCount === 3 && !item.horizontalOverflow) &&
      JSON.stringify(responsive.find((item) => item.name === "mobile")?.order) ===
        JSON.stringify(expectedMobileOrder)
      ? pass("responsive workbench viewports", responsive)
      : fail("responsive workbench viewports", responsive)
  );

  const repeated = await inspectRepeated(page);
  checks.push(
    repeated.familyCount >= 9 && !repeated.horizontalOverflow
      ? pass("repeated components workbench", repeated)
      : fail("repeated components workbench", repeated)
  );

  const state = await inspectState(page);
  checks.push(
    state.panelCount >= 8 &&
      state.focusedSamples > 0 &&
      state.staleSamples > 0 &&
      state.disconnectedSamples > 0 &&
      state.emptyStates > 0 &&
      state.disabledControls > 0 &&
      !state.horizontalOverflow
      ? pass("state interaction workbench", state)
      : fail("state interaction workbench", state)
  );

  const forbiddenArtifacts = findForbiddenArtifacts();
  checks.push(
    forbiddenArtifacts.length === 0
      ? pass("no default PNG/PDF in component review artifacts", { forbiddenArtifacts })
      : fail("no default PNG/PDF in component review artifacts", { forbiddenArtifacts })
  );

  await browser.close();

  const failed = checks.filter((check) => check.status !== "pass");
  const report = {
    generatedAt: new Date().toISOString(),
    status: failed.length === 0 ? "pass" : "fail",
    checks,
  };

  console.log(JSON.stringify(report, null, 2));
  if (failed.length > 0) process.exit(1);
})();
