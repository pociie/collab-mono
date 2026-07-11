const fs = require("fs");
const path = require("path");

const outDir = path.resolve(__dirname, "..");
const componentsDir = path.join(outDir, "components");

const sourceImage = {
  width: 1536,
  height: 1024,
};

const components = [
  {
    id: "workspace-sidebar",
    name: "WorkspaceSidebar",
    region: "R0",
    x: 0,
    y: 0,
    w: 205,
    h: 1024,
    purpose: "Persistent navigation and workspace orientation.",
  },
  {
    id: "top-control-bar",
    name: "TopControlBar",
    region: "R1",
    x: 205,
    y: 0,
    w: 1331,
    h: 45,
    purpose: "Project, environment, live state, search, alerts, and user controls.",
  },
  {
    id: "page-header",
    name: "PageHeader",
    region: "R2",
    x: 226,
    y: 54,
    w: 1287,
    h: 46,
    purpose: "Board title, subtitle, last update, and refresh action.",
  },
  {
    id: "runtime-risk-overview",
    name: "RuntimeRiskOverview",
    region: "R3",
    x: 226,
    y: 104,
    w: 1287,
    h: 123,
    purpose: "Top-level runtime trust and risk summary.",
  },
  {
    id: "module-priority-panel",
    name: "ModulePriorityPanel",
    region: "R4",
    x: 226,
    y: 235,
    w: 710,
    h: 349,
    purpose: "Primary refactor ranking table and filters.",
  },
  {
    id: "runtime-static-correlation-panel",
    name: "RuntimeStaticCorrelationPanel",
    region: "R5",
    x: 948,
    y: 235,
    w: 327,
    h: 349,
    purpose: "Runtime/static risk relationship and selected point explanation.",
  },
  {
    id: "architecture-signals-panel",
    name: "ArchitectureSignalsPanel",
    region: "R6",
    x: 1284,
    y: 235,
    w: 229,
    h: 349,
    purpose: "Static architecture signals supporting refactor priority.",
  },
  {
    id: "selected-module-detail-panel",
    name: "SelectedModuleDetailPanel",
    region: "R7",
    x: 226,
    y: 596,
    w: 371,
    h: 310,
    purpose: "Selected module identity, facts, tabs, and risk issues.",
  },
  {
    id: "evidence-timeline-panel",
    name: "EvidenceTimelinePanel",
    region: "R8",
    x: 606,
    y: 596,
    w: 411,
    h: 310,
    purpose: "Ordered runtime/static evidence event sequence.",
  },
  {
    id: "refactor-recommendations-panel",
    name: "RefactorRecommendationsPanel",
    region: "R9",
    x: 1028,
    y: 596,
    w: 485,
    h: 310,
    purpose: "AI proposed refactor actions and supporting rationale.",
  },
  {
    id: "system-status-strip",
    name: "SystemStatusStrip",
    region: "R10",
    x: 226,
    y: 934,
    w: 1287,
    h: 63,
    purpose: "Telemetry pipeline health and active alert summary.",
  },
];

function css({ sourcePath, scale = 1, exact = false }) {
  return `
    :root {
      --canvas: #edf4f7;
      --panel: #ffffff;
      --line: #d7e2ea;
      --text: #172033;
      --muted: #687993;
      --teal: #0b7f73;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--canvas); color: var(--text); }
    a { color: inherit; }
    .page { padding: ${exact ? "24px" : "28px"}; }
    .hero { display: flex; justify-content: space-between; gap: 18px; align-items: flex-end; margin-bottom: 20px; }
    .hero h1 { margin: 0; font-size: 28px; line-height: 1.08; letter-spacing: 0; }
    .hero p { margin: 8px 0 0; color: var(--muted); font-weight: 750; }
    .source { color: var(--teal); font-size: 11px; font-weight: 950; text-transform: uppercase; letter-spacing: 0; }
    .grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 14px; align-items: start; }
    .card { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 14px; box-shadow: 0 10px 24px rgba(23, 32, 51, 0.08); }
    .card h2 { margin: 2px 0 5px; font-size: 15px; color: var(--teal); letter-spacing: 0; }
    .card p { margin: 0 0 12px; min-height: 34px; color: var(--muted); font-size: 12px; font-weight: 750; line-height: 1.35; }
    .meta { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); font-size: 11px; font-weight: 850; margin-top: 10px; border-top: 1px solid #e7edf2; padding-top: 9px; }
    .componentLink { display: block; text-decoration: none; }
    .cropFrame { width: calc(var(--w) * ${scale}px); height: calc(var(--h) * ${scale}px); overflow: hidden; border: 1px solid var(--line); border-radius: 7px; background: #fff; }
    .sourceCrop {
      width: calc(var(--w) * ${scale}px);
      height: calc(var(--h) * ${scale}px);
      background-image: url("${sourcePath}");
      background-repeat: no-repeat;
      background-size: ${sourceImage.width * scale}px ${sourceImage.height * scale}px;
      background-position: calc(var(--x) * -${scale}px) calc(var(--y) * -${scale}px);
    }
    .exactShell { width: fit-content; max-width: 100%; }
    .exactCrop { width: var(--wpx); height: var(--hpx); overflow: hidden; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: 0 12px 28px rgba(23, 32, 51, 0.1); }
    .exactCrop .sourceCrop {
      width: var(--wpx);
      height: var(--hpx);
      background-size: ${sourceImage.width}px ${sourceImage.height}px;
      background-position: calc(var(--xpx) * -1) calc(var(--ypx) * -1);
    }
    .note { margin-top: 14px; max-width: 760px; color: var(--muted); font-weight: 750; line-height: 1.45; }
    code { background: #fff; border: 1px solid var(--line); border-radius: 5px; padding: 2px 5px; }
  `;
}

function card(component) {
  const span = component.w > 700 ? 12 : component.w > 450 ? 5 : component.w > 350 ? 4 : 3;
  return `<a class="componentLink card" style="grid-column: span ${span}; --x:${component.x}; --y:${component.y}; --w:${component.w}; --h:${component.h};" href="components/${component.id}/${component.id}.html">
    <div class="source">${component.region} · ${component.id}</div>
    <h2>${component.name}</h2>
    <p>${component.purpose}</p>
    <div class="cropFrame"><div class="sourceCrop"></div></div>
    <div class="meta"><span>${component.w} x ${component.h}</span><span>x:${component.x} y:${component.y}</span></div>
  </a>`;
}

function workbenchHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Option E Source-backed Component Workbench</title>
<style>${css({ sourcePath: "../01-style-directions/option-e.png", scale: 0.42 })}</style>
</head>
<body>
<main class="page">
  <header class="hero">
    <div>
      <div class="source">Option E source-backed component workbench</div>
      <h1>Components managed as HTML reference views</h1>
      <p>Each card links to an individual HTML component that displays its exact region from option-e.png. No per-component PNG files are generated.</p>
    </div>
    <div class="source">source image: option-e.png · 1536 x 1024</div>
  </header>
  <section class="grid">
    ${components.map(card).join("\n")}
  </section>
</main>
</body>
</html>`;
}

function componentHtml(component) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${component.name} · Option E Component</title>
<style>${css({ sourcePath: "../../../01-style-directions/option-e.png", exact: true })}</style>
</head>
<body>
<main class="page">
  <header class="hero">
    <div>
      <div class="source">${component.region} · ${component.id}</div>
      <h1>${component.name}</h1>
      <p>${component.purpose}</p>
    </div>
    <div class="source">x:${component.x} y:${component.y} · ${component.w} x ${component.h}</div>
  </header>
  <section class="exactShell" style="--xpx:${component.x}px; --ypx:${component.y}px; --wpx:${component.w}px; --hpx:${component.h}px;">
    <div class="exactCrop"><div class="sourceCrop"></div></div>
  </section>
  <p class="note">
    This file is the HTML-managed source reference for <code>${component.id}</code>.
    The visible component is not redrawn yet; it is clipped from <code>option-e.png</code> through CSS background positioning.
    Future editable implementation should be created as <code>${component.id}-implementation.html</code> and compared against this reference.
  </p>
</main>
</body>
</html>`;
}

function componentReadme(component) {
  return `# ${component.name}

## Source

- componentId: \`${component.id}\`
- region: \`${component.region}\`
- source image: \`../../../01-style-directions/option-e.png\`
- coordinates: \`x:${component.x} y:${component.y} w:${component.w} h:${component.h}\`

## Purpose

${component.purpose}

## Files

- \`${component.id}.html\`
  - HTML-managed source reference using CSS background positioning.
- \`${component.id}-implementation.html\`
  - editable DOM/CSS implementation when this component reaches implementation pass.
- \`${component.id}-comparison.html\`
  - side-by-side source reference and implementation review when this component reaches implementation pass.

## Rule

Do not create a per-component PNG by default.

When tuning this component, update:

- \`../../option-e-component-tuning-log.md\`
- \`../../option-e-component-contracts.md\` when the contract changes
`;
}

function main() {
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "option-e-component-workbench.html"), workbenchHtml());

  for (const component of components) {
    const componentDir = path.join(componentsDir, component.id);
    fs.mkdirSync(componentDir, { recursive: true });
    fs.writeFileSync(path.join(componentDir, `${component.id}.html`), componentHtml(component));
    fs.writeFileSync(path.join(componentDir, "README.md"), componentReadme(component));
  }

  console.log(`Generated ${components.length} HTML component reference views.`);
}

main();
