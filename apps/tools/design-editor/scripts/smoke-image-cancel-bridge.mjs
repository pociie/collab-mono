import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const evidenceRunId =
  args.find(arg => !arg.startsWith('http')) || '20260727-phase8-progressive-image-cancel';
const baseUrl =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const bridgeUrl = new URL('/api/design-editor', baseUrl).toString();
const operationId = `image-operation-cancel-smoke-${Date.now().toString(36)}`;
const runId = `image-cancel-bridge-smoke-${Date.now().toString(36)}`;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const evidenceDir = path.join(
  repoRoot,
  'resources/artifacts/design-editor/runs',
  evidenceRunId,
);
const reportPath = path.join(evidenceDir, 'tools-design-editor-image-cancel-bridge-smoke.json');
const sourceModel = path.join(
  repoRoot,
  '.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/editable-design-model.json',
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function callTool(tool, toolArguments) {
  const response = await fetch(bridgeUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tool, arguments: toolArguments }),
  });
  const body = await response.json();
  if (!response.ok || !body.ok) {
    throw new Error(body?.payload?.summary ?? `Bridge tool failed: ${tool}`);
  }
  return body.payload.data;
}

const targetSelector = "[data-component='runtime-static-correlation']";
const request = {
  id: 'request-image-cancel-smoke',
  requestText: '현재 표시되는 그래프 모양을 변경해줘',
  targetNodeIds: ['runtime-static-correlation'],
  targetOverlaySelectors: [targetSelector],
};
const direction = {
  id: 'direction-image-cancel-smoke',
  family: 'core',
  axes: ['visual-metaphor-chart-grammar'],
  hypothesis: 'Preserve data while exploring another chart grammar.',
  promptIntent: 'Create a legible alternate correlation graph presentation.',
  feasibility: 'reference-only',
};
const brief = {
  schemaVersion: 'design-editor/ideation-brief/v1',
  request: request.requestText,
  preserve: ['runtime values', 'labels'],
  change: ['graph grammar'],
  avoid: ['source changes'],
};
const generationPlan = {
  promptProfileVersion: 'design-editor/variant-control-proposal/v1',
  targetCount: 4,
  batchSize: 4,
  countReason: 'default-balanced',
  directions: [direction],
  imageSpec: {
    purpose: 'work-reference',
    aspectRatios: ['16:10'],
    minLongEdge: 1280,
  },
  budget: { maxCandidates: 12, maxRegenerationRounds: 1 },
};

await mkdir(runDir, { recursive: true });
await mkdir(evidenceDir, { recursive: true });
try {
  await cp(sourceModel, path.join(runDir, 'editable-design-model.json'));
  await writeFile(
    path.join(runDir, 'ai-design-variants.json'),
    `${JSON.stringify(
      {
        schemaVersion: 'design-editor/ai-design-variants/v1',
        appId: 'agent-runtime-observer',
        runId,
        generatedAt: new Date().toISOString(),
        requests: [request],
        variants: [
          {
            id: 'variant-image-cancel-smoke',
            requestId: request.id,
            title: 'Existing executable smoke variant',
            summary: 'Avoids an external chat provider call during cancellation smoke.',
            directionId: direction.id,
            directionFamily: 'core',
            targetNodeId: 'runtime-static-correlation',
            targetSelector,
            operations: [
              {
                kind: 'css-variable',
                name: '--correlation-chart-grid-opacity',
                value: '0.45',
              },
            ],
            status: 'generated',
            source: 'provider',
            sourceApplyAllowed: false,
            approvalRequired: true,
            preservesRuntimeData: true,
            createdAt: new Date().toISOString(),
          },
        ],
        notes: ['Temporary pre-cancel bridge smoke fixture.'],
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  const common = {
    appId: 'agent-runtime-observer',
    runId,
    workspaceRoot: repoRoot,
  };
  const cancellation = await callTool('designEditor.cancelDesignImageGeneration', {
    ...common,
    operationId,
    reason: 'cancelled-by-bridge-smoke',
  });
  const generation = await callTool('designEditor.generateDesignVariants', {
    ...common,
    requestId: request.id,
    ideationBrief: brief,
    generationPlan,
    expectedRevision: 0,
    idempotencyKey: 'image-cancel-bridge-smoke',
    imageOperationId: operationId,
  });
  const operationArtifact = JSON.parse(
    await readFile(path.join(runDir, 'image-generation-operations.json'), 'utf8'),
  );
  const operation = operationArtifact.operations.find(candidate => candidate.id === operationId);
  const conceptSet = generation.commandResult?.conceptSet;

  assert(cancellation.cancellation.status === 'requested', 'Pre-cancel was not accepted.');
  assert(operation?.state === 'cancelled', 'Operation did not converge to cancelled.');
  assert(
    conceptSet?.generationChannels?.image?.state === 'cancelled',
    'Concept image channel did not expose cancelled.',
  );
  assert(
    conceptSet?.generationChannels?.executable?.state === 'completed',
    'Executable channel was not preserved during image cancellation.',
  );
  assert(conceptSet?.imageConcepts?.length === 0, 'Cancelled operation fabricated image concepts.');

  const report = {
    schemaVersion: 'tools-design-editor-image-cancel-bridge-smoke/v1',
    id: 'tools-design-editor-image-cancel-bridge-smoke',
    runId: evidenceRunId,
    generatedAt: new Date().toISOString(),
    status: 'pass',
    result: {
      cancellationStatus: cancellation.cancellation.status,
      durableOperationState: operation.state,
      imageChannelState: conceptSet.generationChannels.image.state,
      executableChannelState: conceptSet.generationChannels.executable.state,
      imageConceptCount: conceptSet.imageConcepts.length,
      sourceApplyAllowed: conceptSet.sourceApplyAllowed ?? false,
    },
    notes: [
      'Cancellation and generation are separate HTTP requests over one persistent MCP bridge process.',
      'The cancellation arrives before operation registration and prevents provider capability/dispatch.',
      'No image provider credential or paid request is used.',
      'The temporary run is removed after the assertion.',
    ],
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `tools design editor image cancel bridge smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await rm(runDir, { recursive: true, force: true });
}
