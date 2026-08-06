import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const placementOnly = args.includes('--placement-only');
const runId =
  args.find(arg => !arg.startsWith('--') && !arg.startsWith('http')) ||
  '20260727-conversational-variant-placement';
const editorBaseUrl =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const observerBaseUrl =
  args.find(arg => arg.startsWith('--observer='))?.slice('--observer='.length) ||
  process.env.AGENT_RUNTIME_OBSERVER_URL ||
  'http://127.0.0.1:5176/';
const editorUrl = new URL(editorBaseUrl);
const editorOrigin = editorUrl.origin;
const observerUrl = new URL(observerBaseUrl);
observerUrl.searchParams.set('designPreviewHost', 'enabled');
observerUrl.searchParams.set('designEditorOrigins', editorOrigin);
const placementThemeMatrix = [
  ['light', 'midnight'],
  ['light', 'ivory'],
  ['light', 'sage'],
  ['light', 'rose'],
  ['dark', 'midnight'],
  ['dark', 'ivory'],
  ['dark', 'sage'],
  ['dark', 'aurora'],
  ['dark', 'ember'],
  ['dark', 'cobalt'],
  ['dark', 'rose'],
];
const placementFontScales = ['compact', 'default', 'comfortable'];
const registryManifest = await (
  await fetch(new URL('/design-editor/component-recipe-registry-manifest', observerUrl))
).json();

const targetNodeId = 'runtime-static-correlation';
const targetSelector = "[data-component='runtime-static-correlation']";
const variant = {
  id: 'smoke-correlation-grid-focus',
  requestId: 'smoke-placement-request',
  title: '상관관계 그리드 포커스',
  summary: '데이터를 유지하면서 그래프의 기준선 대비를 조정합니다.',
  directionId: 'smoke-direction-core',
  directionFamily: 'core',
  targetNodeId,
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
  createdAt: '2026-07-27T00:00:00.000Z',
  validation: {
    profileVersion: 'design-editor/provider-control-safety/v1',
    targetNodeId,
    targetSelector,
    controlIds: ['correlation-chart-grid-opacity'],
  },
};
const direction = {
  id: variant.directionId,
  family: 'core',
  axes: ['visual-metaphor-chart-grammar', 'accessibility-legibility'],
  hypothesis: 'A quieter grid makes the existing correlation points easier to compare.',
  promptIntent: 'Preserve all runtime data and adjust only the registered grid treatment.',
  feasibility: 'executable',
  userGoalHypothesis: 'The user may want the graph relationships to be easier to compare.',
  visualGrammarCandidates: ['annotated-layer', 'density-contour'],
  preservationContract: ['runtime correlation values', 'labels', 'chart points'],
  risks: ['grid contrast can overpower marks'],
  candidateAllocation: 2,
  whyThisDiffers: 'Clarifies the current position-led graph instead of inventing a new data field.',
};
const parentImagePromptProfile = 'design-editor/image-concept/v1';
const parentImagePromptHash = `sha256:${'1'.repeat(64)}`;
const parentImageConcepts = Array.from({ length: 10 }, (_, index) => ({
  kind: 'image-concept',
  id: `smoke-parent-image-${index + 1}`,
  directionId: direction.id,
  title: `기존 상관관계 참고 시안 ${index + 1}`,
  rationale: `기존 방향의 구조적 표현 ${index + 1}을 비교하기 위한 provider 참고 이미지입니다.`,
  altDescription: `상관관계 그래프 참고 시안 ${index + 1}`,
  artifactRef: `resources/artifacts/design-editor/smoke/parent-image-${index + 1}.png`,
  mimeType: 'image/png',
  width: 1440,
  height: 900,
  aspectRatio: '16:10',
  contentHash: `sha256:${String(index + 1)
    .padStart(2, '0')
    .repeat(32)}`,
  generationPrompt: {
    profileVersion: parentImagePromptProfile,
    promptHash:
      index === 0
        ? parentImagePromptHash
        : `sha256:${createHash('sha256')
            .update(`parent-prompt-${index + 1}`)
            .digest('hex')}`,
  },
  origin: {
    kind: 'provider',
    providerId: 'smoke-image-provider',
    modelId: 'smoke-image-model',
    promptProfileVersion: parentImagePromptProfile,
  },
  executable: false,
  sourceApplyAllowed: false,
}));
let followUpGenerated = false;
let capturedFollowUpEnqueue;
let capturedFollowUpGenerate;
let capturedFollowUpChildSet;
let capturedImagePromptPlanRequest;
let structuredDirectionPlanningRequests = 0;
const bubbleRecipe = registryManifest.recipes.find(recipe => recipe.recipeId.includes('/bubble/'));
assert(bubbleRecipe, 'Observer registry did not expose the bubble recipe.');
const recipeVariant = {
  schemaVersion: 'design-editor/component-recipe-variant/v1',
  kind: 'component-recipe',
  id: 'smoke-correlation-bubble-recipe',
  requestId: variant.requestId,
  directionId: variant.directionId,
  title: 'Magnitude bubble recipe',
  summary: '동일한 runtime data를 bubble 크기로 비교합니다.',
  targetNodeId,
  targetSelector,
  recipeRef: {
    registryId: registryManifest.registryId,
    registryVersion: registryManifest.registryVersion,
    manifestHash: registryManifest.manifestHash,
    recipeId: bubbleRecipe.recipeId,
    recipeRevision: bubbleRecipe.recipeRevision,
    recipeHash: bubbleRecipe.recipeHash,
    rendererId: bubbleRecipe.rendererId,
    placementCapability: bubbleRecipe.placementCapability,
    dataBinding: bubbleRecipe.dataBinding,
    compiledProps: { magnitude: 'architectureDebtSignal' },
    executableLeafIds: bubbleRecipe.executableLeafIds,
    proposalOnlyLeafIds: bubbleRecipe.proposalOnlyLeafIds,
  },
  previewDisposition: 'reversible-preview',
  status: 'generated',
  provenance: { kind: 'direct' },
  sourceApplyAllowed: false,
  approvalRequired: true,
  preservesRuntimeData: true,
  createdAt: variant.createdAt,
};
const proposalRecipeVariant = {
  ...recipeVariant,
  id: 'smoke-correlation-legend-placement-proposal',
  title: 'Legend structure placement proposal',
  summary: '구조 변경이 필요한 legend 배치를 실행하지 않고 제안으로 보관합니다.',
  recipeRef: {
    ...recipeVariant.recipeRef,
    executableLeafIds: [],
    proposalOnlyLeafIds: ['insert-legend'],
  },
  previewDisposition: 'proposal-only',
};

const toolSettings = {
  schemaVersion: 'collab-tool-settings/v1',
  toolId: 'design-editor',
  appId: 'agent-runtime-observer',
  updatedAt: '2026-07-27T00:00:00.000Z',
  launch: {
    previewUrl: observerUrl.toString(),
    workspaceRoot: repoRoot,
    runId,
    diagnostics: true,
  },
  designEditor: {
    selectedNodeId: targetNodeId,
    selectedTargetId: `${targetNodeId}/root`,
    selectedSelector: targetSelector,
    viewportId: 'desktop',
    interactionMode: 'select',
  },
  designValues: {},
};
editorUrl.searchParams.set('toolSettings', encodeURIComponent(JSON.stringify(toolSettings)));

const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'tools-design-editor-variant-placement-smoke.json');
const screenshotPath = path.join(runDir, 'tools-design-editor-variant-placement-smoke.png');
const qualityScreenshotPath = path.join(
  runDir,
  'tools-design-editor-vision-quality-status-smoke.png',
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function auditPlacementSurfaceMatrix(page, surfaceSelector, textSelectors) {
  return page.evaluate(
    async ({ themes, scales, surfaceSelector, textSelectors }) => {
      const root = document.documentElement;
      const original = {
        theme: root.dataset.theme,
        colorTheme: root.dataset.colorTheme,
        fontScale: root.dataset.fontScale,
      };
      const parseRgb = value => {
        const match = value.match(
          /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/,
        );
        if (!match) throw new Error(`Unsupported computed color: ${value}`);
        return [Number(match[1]), Number(match[2]), Number(match[3])];
      };
      const luminance = color => {
        const linear = color.map(channel => {
          const normalized = channel / 255;
          return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        });
        return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
      };
      const contrast = (foreground, background) => {
        const first = luminance(parseRgb(foreground));
        const second = luminance(parseRgb(background));
        return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
      };
      const results = [];
      for (const [theme, colorTheme] of themes) {
        for (const fontScale of scales) {
          root.dataset.theme = theme;
          root.dataset.colorTheme = colorTheme;
          root.dataset.fontScale = fontScale;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const surface = document.querySelector(surfaceSelector);
          if (!(surface instanceof HTMLElement)) {
            throw new Error(`Placement audit surface missing: ${surfaceSelector}`);
          }
          const surfaceStyle = getComputedStyle(surface);
          const background = surfaceStyle.backgroundColor;
          const ratios = textSelectors.map(selector => {
            const text = surface.querySelector(selector);
            if (!(text instanceof HTMLElement)) {
              throw new Error(`Placement audit text missing: ${selector}`);
            }
            return Number(contrast(getComputedStyle(text).color, background).toFixed(2));
          });
          const rect = surface.getBoundingClientRect();
          results.push({
            theme,
            colorTheme,
            fontScale,
            ratios,
            contrastPass: ratios.every(ratio => ratio >= 4.5),
            fitsViewport:
              rect.left >= -1 &&
              rect.top >= -1 &&
              rect.right <= window.innerWidth + 1 &&
              rect.bottom <= window.innerHeight + 1,
            noHorizontalOverflow: surface.scrollWidth <= surface.clientWidth + 1,
          });
        }
      }
      if (original.theme) root.dataset.theme = original.theme;
      else delete root.dataset.theme;
      if (original.colorTheme) root.dataset.colorTheme = original.colorTheme;
      else delete root.dataset.colorTheme;
      if (original.fontScale) root.dataset.fontScale = original.fontScale;
      else delete root.dataset.fontScale;
      return results;
    },
    {
      themes: placementThemeMatrix,
      scales: placementFontScales,
      surfaceSelector,
      textSelectors,
    },
  );
}

async function auditForcedColorsSurface(page, surfaceSelector, textSelectors) {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  const evidence = await page.evaluate(
    ({ surfaceSelector, textSelectors }) => {
      const surface = document.querySelector(surfaceSelector);
      if (!(surface instanceof HTMLElement)) return { present: false };
      const style = getComputedStyle(surface);
      const rect = surface.getBoundingClientRect();
      return {
        present: true,
        forcedColorsMatched: matchMedia('(forced-colors: active)').matches,
        visibleBorder: style.borderStyle !== 'none' && style.borderWidth !== '0px',
        textVisible: textSelectors.every(selector => {
          const text = surface.querySelector(selector);
          return text instanceof HTMLElement && getComputedStyle(text).color !== 'rgba(0, 0, 0, 0)';
        }),
        fitsViewport:
          rect.left >= -1 &&
          rect.top >= -1 &&
          rect.right <= window.innerWidth + 1 &&
          rect.bottom <= window.innerHeight + 1,
      };
    },
    { surfaceSelector, textSelectors },
  );
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'none' });
  return evidence;
}

function canonicalHash(value) {
  return `sha256:${createHash('sha256')
    .update(JSON.stringify(sortJson(value)))
    .digest('hex')}`;
}

function hashText(value) {
  return `sha256:${createHash('sha256').update(value).digest('hex')}`;
}

function imagePromptPlanFixture(input) {
  const allocatedDirections = input.directions.flatMap(direction =>
    Array.from({ length: direction.candidateAllocation ?? 0 }, () => direction),
  );
  const directions =
    allocatedDirections.length === input.targetCount
      ? allocatedDirections
      : Array.from(
          { length: input.targetCount },
          (_, index) => input.directions[index % input.directions.length],
        );
  const candidates = directions.map((direction, index) => {
    const prompt = JSON.stringify({
      request: input.brief.request,
      target: input.target,
      direction,
      candidate: index + 1,
    });
    return {
      candidateId: `smoke-image-prompt-${index + 1}`,
      directionId: direction.id,
      title: `${direction.hypothesis} · ${index + 1}`,
      rationale: direction.promptIntent,
      altDescription: `Smoke UI reference for ${direction.hypothesis}.`,
      prompt,
      promptHash: hashText(prompt),
      size: '1536x1024',
      intendedUsage: 'reference',
    };
  });
  const plan = {
    schemaVersion: 'design-editor/image-prompt-plan/v1',
    profileVersion: 'design-editor/image-concept-prompt/v3',
    purpose: 'ui-reference',
    requestId: input.requestId,
    target: input.target,
    candidates,
  };
  return { ...plan, planHash: hashText(JSON.stringify(plan)) };
}

function sortJson(value) {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}

function conceptSetData() {
  const parentConceptSet = {
    id: 'smoke-concept-set',
    requestId: variant.requestId,
    idempotencyKey: 'smoke-placement-idempotency',
    planFingerprint: 'smoke-placement-plan',
    targetSnapshot: {
      nodeId: targetNodeId,
      selector: targetSelector,
      targetId: `${targetNodeId}/root`,
      targetKind: 'root',
      label: 'Runtime + Static Correlation',
      propertyIds: ['correlation-chart-grid-opacity'],
    },
    brief: null,
    directions: [direction],
    countPlan: null,
    generationState: 'completed',
    imageOperationRef: {
      operationId: 'smoke-image-operation',
      operationRevision: 3,
      state: 'completed',
      generationMetrics: {
        initialCandidateCount: 4,
        regeneratedCandidateCount: 1,
        regenerationRounds: 1,
        providerCandidateDispatchCount: 5,
        qualityEvaluatedCandidateCount: 5,
        qualityRejectedCandidateCount: 1,
        qualityCritiqueFailureCount: 0,
      },
    },
    executableVariantIds: [variant.id],
    imageConcepts: parentImageConcepts,
    createdAt: variant.createdAt,
    updatedAt: variant.createdAt,
  };
  const sets = [
    parentConceptSet,
    ...(followUpGenerated && capturedFollowUpChildSet ? [capturedFollowUpChildSet] : []),
  ];
  const requests = [
    {
      id: variant.requestId,
      status: 'generated',
      requestText: '현재 표시되는 그래프 모양을 변경해줘.',
      targetNodeIds: [targetNodeId],
      targetPropertyIds: ['correlation-chart-grid-opacity'],
    },
    ...(followUpGenerated
      ? [
          {
            id: 'smoke-follow-up-request',
            status: 'generated',
            requestText: '선택한 방향을 유지하면서 후속 시안을 생성해줘.',
            targetNodeIds: [targetNodeId],
            targetPropertyIds: ['correlation-chart-grid-opacity'],
          },
        ]
      : []),
  ];
  return {
    appId: 'agent-runtime-observer',
    runId,
    workspaceRoot: repoRoot,
    conceptSets: {
      revision: followUpGenerated ? 2 : 1,
      setCount: sets.length,
      sets,
      notes: ['Browser smoke fixture injected at the MCP HTTP boundary.'],
    },
    aiDesign: {
      requestCount: requests.length,
      variantCount: 1,
      requests,
      variants: [variant],
      sourceApplyAllowed: false,
      notes: ['Smoke variant is provider-shaped and safety validated.'],
    },
    sourceApply: {
      applied: false,
      approvalRequired: true,
    },
  };
}

function createFollowUpChildSet(body) {
  const followUp = body?.ideationBrief?.followUp;
  const directions = body?.generationPlan?.directions ?? [];
  assert(followUp, 'Follow-up generation did not carry a frozen follow-up context.');
  assert(directions.length === 1, 'More-from follow-up did not allocate one derived direction.');
  const childDirection = directions[0];
  const imageConcepts = Array.from({ length: 4 }, (_, index) => ({
    kind: 'image-concept',
    id: `smoke-child-image-${index + 1}`,
    directionId: childDirection.id,
    title: `선택 방향 후속 시안 ${index + 1}`,
    rationale: `선택된 provider 이미지의 의미 계보를 유지하면서 구조와 강조를 달리한 후속 시안 ${index + 1}입니다.`,
    altDescription: `선택 방향에서 파생된 상관관계 그래프 후속 시안 ${index + 1}`,
    artifactRef: `resources/artifacts/design-editor/smoke/child-image-${index + 1}.png`,
    mimeType: 'image/png',
    width: 1440,
    height: 900,
    aspectRatio: '16:10',
    contentHash: `sha256:${createHash('sha256')
      .update(`child-image-${index + 1}`)
      .digest('hex')}`,
    generationPrompt: {
      profileVersion: parentImagePromptProfile,
      promptHash: `sha256:${createHash('sha256')
        .update(`child-prompt-${index + 1}`)
        .digest('hex')}`,
    },
    origin: {
      kind: 'provider',
      providerId: 'smoke-image-provider',
      modelId: 'smoke-image-model',
      promptProfileVersion: parentImagePromptProfile,
    },
    executable: false,
    sourceApplyAllowed: false,
  }));
  return {
    id: 'smoke-follow-up-concept-set',
    requestId: 'smoke-follow-up-request',
    idempotencyKey: body.idempotencyKey,
    planFingerprint: canonicalHash({
      brief: body.ideationBrief,
      generationPlan: body.generationPlan,
    }),
    followUp,
    targetSnapshot: {
      nodeId: targetNodeId,
      selector: targetSelector,
      targetId: `${targetNodeId}/root`,
      targetKind: 'root',
      label: 'Runtime + Static Correlation',
      propertyIds: ['correlation-chart-grid-opacity'],
    },
    brief: body.ideationBrief,
    directions,
    countPlan: null,
    generationPlan: body.generationPlan,
    generationState: 'completed',
    generationChannels: {
      executable: { state: 'completed' },
      image: { state: 'completed' },
    },
    imageOperationRef: {
      operationId: body.imageOperationId,
      operationRevision: 2,
      state: 'completed',
      generationMetrics: {
        initialCandidateCount: 4,
        regeneratedCandidateCount: 0,
        regenerationRounds: 0,
        providerCandidateDispatchCount: 4,
        qualityEvaluatedCandidateCount: 4,
        qualityRejectedCandidateCount: 0,
        qualityCritiqueFailureCount: 0,
      },
    },
    executableVariantIds: [],
    imageConcepts,
    createdAt: variant.createdAt,
    updatedAt: variant.createdAt,
  };
}

function bridgeResponse(tool, data) {
  return {
    ok: true,
    tool,
    payload: {
      ok: true,
      summary: `Smoke response for ${tool}.`,
      data,
    },
  };
}

function componentRecipeData() {
  return {
    appId: 'agent-runtime-observer',
    runId,
    workspaceRoot: repoRoot,
    componentRecipes: {
      revision: 1,
      variantCount: 2,
      variants: [recipeVariant, proposalRecipeVariant],
      sourceApplyAllowed: false,
      registryAvailability: {
        status: 'available',
        registryId: registryManifest.registryId,
        registryVersion: registryManifest.registryVersion,
        manifestHash: registryManifest.manifestHash,
      },
      notes: ['Browser smoke recipe injected at the MCP HTTP boundary.'],
    },
    sourceApply: { applied: false, allowed: false },
  };
}

function directionReferenceData() {
  return {
    appId: 'agent-runtime-observer',
    runId,
    workspaceRoot: repoRoot,
    directionReferences: {
      revision: 0,
      referenceCount: 0,
      references: [],
      sourceApplyAllowed: false,
      notes: ['No provider image reference is selected in this smoke.'],
    },
    sourceApply: { applied: false, allowed: false, approvalRequired: true },
  };
}

function conversationData(interruptedState = 'queued') {
  return {
    appId: 'agent-runtime-observer',
    runId,
    workspaceRoot: repoRoot,
    conversations: {
      revision: 1,
      threadCount: 1,
      turnCount: 2,
      threads: [
        {
          schemaVersion: 'design-editor/conversation-thread/v1',
          id: 'smoke-durable-thread',
          createdAt: variant.createdAt,
          updatedAt: variant.createdAt,
          turns: [
            {
              schemaVersion: 'design-editor/conversation-turn/v1',
              id: 'smoke-durable-turn',
              threadId: 'smoke-durable-thread',
              revision: 2,
              userMessage: {
                id: 'smoke-durable-user',
                role: 'user',
                content: '저장된 그래프 대화를 복원해줘.',
                createdAt: variant.createdAt,
              },
              assistantMessage: {
                id: 'smoke-durable-assistant',
                role: 'assistant',
                content: '저장된 대화가 복원되었습니다.',
                createdAt: variant.createdAt,
              },
              assistantState: 'completed',
              targetSnapshot: null,
              variantSetRefs: [],
              createdAt: variant.createdAt,
              completedAt: variant.createdAt,
            },
            {
              schemaVersion: 'design-editor/conversation-turn/v1',
              id: 'smoke-interrupted-turn',
              threadId: 'smoke-durable-thread',
              revision: interruptedState === 'queued' ? 1 : 2,
              userMessage: {
                id: 'smoke-interrupted-user',
                role: 'user',
                content: '중단된 요청을 다시 이어서 처리해줘.',
                createdAt: variant.createdAt,
              },
              assistantMessage: {
                id: 'smoke-interrupted-assistant',
                role: 'assistant',
                content:
                  interruptedState === 'queued'
                    ? ''
                    : '이전 응답이 중단되어 사용자가 새 turn으로 다시 시도했습니다.',
                createdAt: variant.createdAt,
              },
              assistantState: interruptedState,
              targetSnapshot: null,
              variantSetRefs: [],
              createdAt: variant.createdAt,
              ...(interruptedState === 'queued' ? {} : { completedAt: variant.createdAt }),
            },
          ],
        },
      ],
      sourceApplyAllowed: false,
      notes: ['No conversation is required for this placement smoke.'],
    },
    sourceApply: { applied: false, allowed: false },
  };
}

function editableModelData() {
  return {
    appId: 'agent-runtime-observer',
    runId,
    workspaceRoot: repoRoot,
    nodeCount: 1,
    visibleControlGroups: [
      {
        nodeId: targetNodeId,
        label: 'Runtime + Static Correlation',
        controlCount: 4,
        categories: ['chart', 'density'],
        controls: [
          {
            id: 'correlation-chart-grid-opacity',
            label: 'Grid opacity',
            category: 'chart',
            controlType: 'number',
          },
          {
            id: 'correlation-chart-point-scale',
            label: 'Point scale',
            category: 'chart',
            controlType: 'number',
          },
          {
            id: 'correlation-chart-tooltip-density',
            label: 'Tooltip density',
            category: 'density',
            controlType: 'enum',
          },
          {
            id: 'correlation-insight-card-density',
            label: 'Insight card density',
            category: 'density',
            controlType: 'enum',
          },
        ],
      },
    ],
  };
}

await mkdir(runDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const bridgeCalls = [];
  const consoleErrors = [];
  let interruptedConversationRecovered = false;
  let interruptedConversationRetried = false;
  let interruptedRetryHistoryClean = false;
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.route('**/api/design-image-prompt', async route => {
    capturedImagePromptPlanRequest = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        summary: 'Smoke image prompt plan compiled.',
        imagePromptPlan: imagePromptPlanFixture(capturedImagePromptPlanRequest),
      }),
    });
  });
  await page.route('**/api/design-prompt', async route => {
    const body = route.request().postDataJSON();
    if (body?.profile === 'direction-plan') structuredDirectionPlanningRequests += 1;
    await route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: false,
        summary: 'smoke-chat-gateway-unavailable',
      }),
    });
  });
  await page.route('**/api/design-editor', async route => {
    const request = route.request();
    const body = request.postDataJSON();
    const tool = body?.tool;
    const toolArguments = body?.arguments ?? {};
    bridgeCalls.push(tool);
    if (tool === 'designEditor.planDesignDirections') {
      structuredDirectionPlanningRequests += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          bridgeResponse(tool, {
            appId: 'agent-runtime-observer',
            runId,
            workspaceRoot: repoRoot,
            directionPlanning: {
              status: 'unavailable',
              directions: [],
              reason: 'smoke-chat-gateway-unavailable',
              promptProfileVersion: 'design-editor/direction-planner/v1',
              promptHash: `sha256:${'d'.repeat(64)}`,
            },
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
          }),
        ),
      });
      return;
    }
    if (tool === 'designEditor.enqueueAiDesignRequest') {
      capturedFollowUpEnqueue = toolArguments;
      const data = conceptSetData();
      data.aiDesign.requestCount += 1;
      data.aiDesign.requests = [
        ...data.aiDesign.requests,
        {
          id: 'smoke-follow-up-request',
          status: 'queued',
          requestText: toolArguments.requestText,
          targetNodeIds: toolArguments.targetNodeIds,
          targetPropertyIds: toolArguments.targetPropertyIds,
        },
      ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, data)),
      });
      return;
    }
    if (tool === 'designEditor.generateDesignVariants') {
      capturedFollowUpGenerate = toolArguments;
      capturedFollowUpChildSet = createFollowUpChildSet(toolArguments);
      followUpGenerated = true;
      const data = conceptSetData();
      data.commandResult = {
        status: 'committed',
        revision: 2,
        conceptSet: capturedFollowUpChildSet,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, data)),
      });
      return;
    }
    if (tool === 'designEditor.linkDesignConversationVariantSet') {
      const data = conversationData('cancelled');
      data.commandResult = {
        status: 'committed',
        revision: 5,
        thread: data.conversations.threads[0],
        turn: data.conversations.threads[0].turns[1],
        sourceApplyAllowed: false,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, data)),
      });
      return;
    }
    if (tool === 'designEditor.publishComponentRecipeRegistryManifest') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          bridgeResponse(tool, {
            publicationResult: {
              status: 'committed',
              revision: 1,
              manifest: toolArguments.manifest,
            },
          }),
        ),
      });
      return;
    }
    if (tool === 'designEditor.generateComponentRecipeVariants') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, componentRecipeData())),
      });
      return;
    }
    if (tool === 'designEditor.getDesignConceptSets') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, conceptSetData())),
      });
      return;
    }
    if (tool === 'designEditor.getDesignConversations') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          bridgeResponse(
            tool,
            conversationData(interruptedConversationRecovered ? 'cancelled' : 'queued'),
          ),
        ),
      });
      return;
    }
    if (tool === 'designEditor.recoverDesignConversationTurn') {
      interruptedConversationRecovered = true;
      const data = conversationData('cancelled');
      const recoveredTurn = data.conversations.threads[0].turns[1];
      data.commandResult = {
        status: 'committed',
        revision: 2,
        thread: data.conversations.threads[0],
        turn: recoveredTurn,
        sourceApplyAllowed: false,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, data)),
      });
      return;
    }
    if (tool === 'designEditor.getComponentRecipeVariants') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, componentRecipeData())),
      });
      return;
    }
    if (tool === 'designEditor.getDesignDirectionReferences') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, directionReferenceData())),
      });
      return;
    }
    if (tool === 'designEditor.discoverApps') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          bridgeResponse(tool, {
            apps: [
              {
                appId: 'agent-runtime-observer',
                label: 'Agent Runtime Observer',
                runId,
                workspaceRoot: repoRoot,
                nodeCount: 1,
                capabilities: ['design-preview', 'hit-test'],
              },
            ],
          }),
        ),
      });
      return;
    }
    if (tool === 'designEditor.getEditableModel') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, editableModelData())),
      });
      return;
    }
    if (tool === 'designEditor.previewDesignVariant') {
      const data = conceptSetData();
      data.aiDesign.variants = [{ ...variant, status: 'previewed' }];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, data)),
      });
      return;
    }
    if (tool === 'designEditor.selectComponentRecipeVariant') {
      const data = componentRecipeData();
      data.componentRecipes.revision = 2;
      data.componentRecipes.variants = [
        { ...recipeVariant, status: 'selected' },
        proposalRecipeVariant,
      ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, data)),
      });
      return;
    }
    if (tool === 'designEditor.mapComponentRecipeSource') {
      const targetFile =
        'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts';
      const sourceAdapter = 'agent-runtime-observer/runtime-correlation-default-recipe/v1';
      const operation = {
        kind: 'set-registered-component-recipe-default',
        adapterId: sourceAdapter,
        targetFile,
        recipeId: recipeVariant.recipeRef.recipeId,
        compiledProps: recipeVariant.recipeRef.compiledProps,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          bridgeResponse(tool, {
            appId: 'agent-runtime-observer',
            runId,
            workspaceRoot: repoRoot,
            sourceMapping: {
              schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
              mapperId: 'agent-runtime-observer/runtime-correlation-source-mapper',
              sourceMappingRevision: 'agent-runtime-observer/runtime-correlation-source-mapping/v1',
              variantId: recipeVariant.id,
              registryId: recipeVariant.recipeRef.registryId,
              registryVersion: recipeVariant.recipeRef.registryVersion,
              manifestHash: recipeVariant.recipeRef.manifestHash,
              recipeId: recipeVariant.recipeRef.recipeId,
              recipeRevision: recipeVariant.recipeRef.recipeRevision,
              recipeHash: recipeVariant.recipeRef.recipeHash,
              targetNodeId: recipeVariant.targetNodeId,
              targetSelector: recipeVariant.targetSelector,
              targetFile,
              writeScopes: [targetFile],
              sourceAdapter,
              operation,
              operationHash: canonicalHash(operation),
              writesSource: false,
              sourceApplyAllowed: false,
            },
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
          }),
        ),
      });
      return;
    }
    if (
      [
        'designEditor.getQueue',
        'designEditor.getPreview',
        'designEditor.exportSourcePlan',
        'designEditor.getNextActions',
        'designEditor.validateRun',
      ].includes(tool)
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(bridgeResponse(tool, null)),
      });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/design-conversation', async route => {
    const body = route.request().postDataJSON();
    interruptedConversationRetried = true;
    interruptedRetryHistoryClean =
      body.content === '중단된 요청을 다시 이어서 처리해줘.' &&
      body.history.filter(message => message.content === '중단된 요청을 다시 이어서 처리해줘.')
        .length === 0;
    await route.fulfill({
      status: 200,
      contentType: 'text/event-stream; charset=utf-8',
      headers: { 'cache-control': 'no-cache' },
      body: [
        'event: completed',
        `data: ${JSON.stringify({
          content: '중단된 대화 재시도가 완료되었습니다.',
          threadId: body.threadId,
          turnId: body.turnId,
          conversationRevision: 4,
        })}`,
        '',
        '',
      ].join('\n'),
    });
  });

  await page.goto(editorUrl.toString(), { waitUntil: 'networkidle' });
  await page.waitForSelector('.design-editor-app', { timeout: 20_000 });
  const durableConversationRestored = await page
    .getByText('저장된 대화가 복원되었습니다.', { exact: true })
    .isVisible();
  const recoveryButton = page.getByRole('button', { name: '중단된 대화 다시 시도' });
  await recoveryButton.waitFor({ state: 'visible' });
  await recoveryButton.click();
  await page
    .getByText('중단된 대화 재시도가 완료되었습니다.', { exact: true })
    .waitFor({ state: 'visible' });
  const durableConversationRecovered =
    interruptedConversationRecovered &&
    interruptedConversationRetried &&
    interruptedRetryHistoryClean &&
    (await recoveryButton.count()) === 0;
  try {
    await page.waitForFunction(() => document.body.textContent?.includes('실행 가능 3'), null, {
      timeout: 30_000,
    });
  } catch (error) {
    const bodyText = (await page.locator('body').innerText()).slice(0, 4000);
    throw new Error(
      `Concept fixture did not reach the gallery entry. Calls: ${bridgeCalls.join(', ')}\n${bodyText}`,
      { cause: error },
    );
  }

  const observerFrame = page.frameLocator('.preview-frame-shell iframe');
  await page.getByRole('button', { name: /제품 사용|Use product/ }).click();
  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = true;
  });
  const analyzeButton = observerFrame.locator(
    '.advanced-control-drawer .workspace-settings .control-button.primary',
  );
  await analyzeButton.click();
  const target = observerFrame.locator(targetSelector);
  await target.waitFor({ state: 'visible', timeout: 20_000 });
  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = false;
  });

  const galleryOpenButton = page.getByRole('button', { name: /시안 갤러리 열기/ });
  await galleryOpenButton.click();
  const dialog = page.locator('dialog.design-concept-dialog[open]');
  await dialog.waitFor({ state: 'visible' });
  const galleryInitialFocusInside = await page.evaluate(() => {
    const activeDialog = document.querySelector('dialog.design-concept-dialog[open]');
    return Boolean(activeDialog?.contains(document.activeElement));
  });
  const galleryThemeMatrix = await auditPlacementSurfaceMatrix(
    page,
    '.design-concept-dialog__surface',
    ['h2', 'p'],
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const galleryMobileViewport = await dialog.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const surface = element.querySelector('.design-concept-dialog__surface');
    return {
      fitsViewport:
        rect.left >= -1 &&
        rect.top >= -1 &&
        rect.right <= window.innerWidth + 1 &&
        rect.bottom <= window.innerHeight + 1,
      noHorizontalOverflow:
        element.scrollWidth <= element.clientWidth + 1 &&
        (!surface || surface.scrollWidth <= surface.clientWidth + 1),
    };
  });
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.keyboard.press('Shift+Tab');
  const galleryFocusTrapped = await page.evaluate(() => {
    const activeDialog = document.querySelector('dialog.design-concept-dialog[open]');
    return Boolean(activeDialog?.contains(document.activeElement));
  });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden', timeout: 10_000 });
  const galleryFocusReturnedToTrigger = await galleryOpenButton.evaluate(
    element => document.activeElement === element,
  );
  await galleryOpenButton.click();
  await dialog.waitFor({ state: 'visible' });
  const frozenComparisonBaselineVisible =
    (await dialog.getByText('Frozen baseline', { exact: true }).isVisible()) &&
    (await dialog.getByText('비교 시작 상태', { exact: true }).isVisible()) &&
    (await dialog.getByText('고정된 비교 결과', { exact: false }).isVisible());
  const boundedRegenerationStatusVisible = await dialog
    .getByText(/누락 시안 1개를 1회 제한 재생성/)
    .isVisible();
  const visionQualityStatusVisible = await dialog
    .getByText(/이미지 품질 평가 5개 · 저품질 시안 1개 제외/)
    .isVisible();
  const providerExecutableLabelVisible = await dialog
    .getByText('실행 가능한 provider 시안')
    .first()
    .isVisible();
  const adaptiveDirectionEvidenceVisible =
    (await dialog.getByText('이 방향을 제안한 이유').isVisible()) &&
    (await dialog.getByText('density-contour').isVisible()) &&
    (await dialog.getByText('이 방향에 배정된 초기 시안 2개').isVisible());
  await page.screenshot({ path: qualityScreenshotPath, fullPage: true });
  let selectedImageCausalityPinned = false;
  let frozenFollowUpPreserved = false;
  let uniqueFollowUpActionKeys = false;
  let structuredDirectionFallbackRecorded = false;
  let imagePromptPlanContractPinned = false;
  let childResultsVisibleOnSecondPage = false;
  let cumulativeLineageRestoredAfterRefresh = false;
  let parentResultsRetainedAfterFollowUp = false;
  if (!placementOnly) {
    const parentImageHeading = dialog
      .getByRole('heading', { name: parentImageConcepts[0].title, exact: true })
      .first();
    await parentImageHeading.waitFor({ state: 'visible' });
    await parentImageHeading.locator('xpath=ancestor::article').getByRole('option').click();
    await dialog.getByRole('button', { name: '이 방향으로 더 생성', exact: true }).click();
    await page.waitForFunction(
      childTitle =>
        document.body.textContent?.includes('생성 결과 16개') &&
        document.body.textContent?.includes('1/2 페이지') &&
        Boolean(childTitle),
      '선택 방향 후속 시안 1',
      { timeout: 20_000 },
    );
    const enqueueFollowUp = capturedFollowUpEnqueue?.ideationBrief?.followUp;
    const generateFollowUp = capturedFollowUpGenerate?.ideationBrief?.followUp;
    selectedImageCausalityPinned =
      enqueueFollowUp?.mode === 'more-from-concept' &&
      enqueueFollowUp.parentConceptSetId === 'smoke-concept-set' &&
      enqueueFollowUp.parentPlanFingerprint === 'smoke-placement-plan' &&
      enqueueFollowUp.parentArtifactRevision === 1 &&
      enqueueFollowUp.selectedConcept?.id === parentImageConcepts[0].id &&
      enqueueFollowUp.selectedConcept?.imageReference?.artifactRef ===
        parentImageConcepts[0].artifactRef &&
      enqueueFollowUp.selectedConcept?.imageReference?.contentHash ===
        parentImageConcepts[0].contentHash &&
      enqueueFollowUp.selectedConcept?.imageReference?.promptProfileVersion ===
        parentImagePromptProfile &&
      enqueueFollowUp.selectedConcept?.imageReference?.promptHash === parentImagePromptHash &&
      capturedFollowUpEnqueue?.ideationBrief?.referenceArtifactIds?.[0] ===
        parentImageConcepts[0].artifactRef;
    frozenFollowUpPreserved =
      JSON.stringify(enqueueFollowUp) === JSON.stringify(generateFollowUp) &&
      capturedFollowUpGenerate?.expectedRevision === undefined &&
      capturedFollowUpChildSet?.followUp?.selectedConcept?.imageReference?.contentHash ===
        parentImageConcepts[0].contentHash &&
      capturedFollowUpGenerate?.generationPlan?.directions?.length === 1 &&
      capturedFollowUpGenerate?.generationPlan?.directions?.[0]?.candidateAllocation === 4;
    uniqueFollowUpActionKeys =
      /^enqueue:design-generation-action-/u.test(capturedFollowUpEnqueue?.idempotencyKey ?? '') &&
      /^generate:design-generation-action-/u.test(capturedFollowUpGenerate?.idempotencyKey ?? '') &&
      capturedFollowUpEnqueue?.idempotencyKey.replace(/^enqueue:/u, '') ===
        capturedFollowUpGenerate?.idempotencyKey.replace(/^generate:/u, '');
    structuredDirectionFallbackRecorded =
      structuredDirectionPlanningRequests === 1 &&
      capturedFollowUpEnqueue?.generationPlan?.directionPlanning?.source ===
        'deterministic-fallback' &&
      capturedFollowUpEnqueue?.generationPlan?.directionPlanning?.fallbackReason ===
        'smoke-chat-gateway-unavailable' &&
      JSON.stringify(capturedFollowUpEnqueue?.generationPlan?.directionPlanning) ===
        JSON.stringify(capturedFollowUpGenerate?.generationPlan?.directionPlanning);
    const imagePromptPlan = capturedFollowUpGenerate?.generationPlan?.imagePromptPlan;
    imagePromptPlanContractPinned =
      capturedImagePromptPlanRequest?.targetCount === 4 &&
      imagePromptPlan?.schemaVersion === 'design-editor/image-prompt-plan/v1' &&
      imagePromptPlan?.profileVersion === 'design-editor/image-concept-prompt/v3' &&
      imagePromptPlan?.candidates?.length === 4 &&
      /^sha256:[a-f0-9]{64}$/u.test(imagePromptPlan?.planHash ?? '') &&
      imagePromptPlan.candidates.every(
        candidate =>
          /^sha256:[a-f0-9]{64}$/u.test(candidate.promptHash) &&
          candidate.intendedUsage === 'reference',
      );
    const pagination = dialog.getByRole('navigation', { name: '디자인 시안 페이지' });
    await pagination.getByRole('button', { name: '다음', exact: true }).click();
    await dialog
      .getByRole('heading', { name: '선택 방향 후속 시안 1', exact: true })
      .first()
      .waitFor({ state: 'visible' });
    childResultsVisibleOnSecondPage =
      (await dialog.getByText('2/2 페이지', { exact: false }).isVisible()) &&
      (await dialog
        .getByRole('heading', { name: '선택 방향 후속 시안 4', exact: true })
        .isVisible());
    await dialog.getByRole('button', { name: '비교 닫기', exact: true }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 10_000 });
    await page.getByRole('button', { name: '새로고침', exact: true }).first().click();
    await page.waitForFunction(() => document.body.textContent?.includes('실행 가능 3'), null, {
      timeout: 20_000,
    });
    await page.getByRole('button', { name: /시안 갤러리 열기/ }).click();
    const refreshedDialog = page.locator('dialog.design-concept-dialog[open]');
    await refreshedDialog.waitFor({ state: 'visible' });
    cumulativeLineageRestoredAfterRefresh =
      (await refreshedDialog.getByText('생성 결과 16개', { exact: false }).isVisible()) &&
      (await refreshedDialog
        .getByRole('heading', { name: '선택 방향 후속 시안 1', exact: true })
        .first()
        .isVisible());
    await refreshedDialog
      .getByRole('navigation', { name: '디자인 시안 페이지' })
      .getByRole('button', { name: '이전', exact: true })
      .click();
    parentResultsRetainedAfterFollowUp = await refreshedDialog
      .getByRole('heading', { name: parentImageConcepts[0].title, exact: true })
      .isVisible();
  }
  const styleHeading = dialog.getByRole('heading', { name: variant.title, exact: true }).first();
  await styleHeading.waitFor({ state: 'visible' });
  const placementButton = styleHeading
    .locator('xpath=ancestor::article')
    .getByRole('button', { name: '드래그해 배치' });
  await placementButton.waitFor({ state: 'visible' });
  assert(await placementButton.isEnabled(), 'Safety-validated variant placement is disabled.');

  const before = await target.evaluate(element => ({
    inlineValue: element.style.getPropertyValue('--correlation-chart-grid-opacity'),
    computedGridOpacity: getComputedStyle(element)
      .getPropertyValue('--correlation-chart-grid-opacity')
      .trim(),
    childElementCount: element.querySelectorAll('*').length,
    textContent: element.textContent,
  }));
  await placementButton.focus();
  await placementButton.press('Enter');
  const keyboardPlacementLayer = page.locator('.variant-placement-layer');
  await keyboardPlacementLayer.waitFor({ state: 'visible', timeout: 10_000 });
  const reducedMotionPlacement = await keyboardPlacementLayer.evaluate(layer => {
    const ghost = layer.querySelector('.variant-placement-layer__ghost');
    const durations = [...layer.querySelectorAll('*')].flatMap(element => {
      const style = getComputedStyle(element);
      return [style.animationDuration, style.transitionDuration];
    });
    return {
      preferenceMatched: matchMedia('(prefers-reduced-motion: reduce)').matches,
      allPlacementMotionDisabled: durations.every(value =>
        value
          .split(',')
          .map(part => part.trim())
          .every(part => part === '0s' || part === '0ms'),
      ),
      ghostStatic: ghost ? getComputedStyle(ghost).transform === 'none' : false,
      minimizedTrayVisible: Boolean(
        layer.querySelector("[data-placement-tray='minimized-gallery']"),
      ),
      instruction: layer.textContent ?? '',
    };
  });
  try {
    await page.waitForFunction(
      title => {
        const layer = document.querySelector('.variant-placement-layer');
        return (
          layer?.textContent?.includes(`${title}을 등록 위치 1에 미리볼 수 있습니다.`) &&
          layer?.textContent?.includes('방향키로 위치를 선택')
        );
      },
      variant.title,
      { timeout: 10_000 },
    );
  } catch (error) {
    const feedback = await page
      .locator('.variant-placement-layer__feedback')
      .innerText()
      .catch(() => '(placement layer missing)');
    throw new Error(
      `Registered keyboard drop-zone did not become compatible. feedback=${feedback}`,
      { cause: error },
    );
  }
  const placementTrayThemeMatrix = await auditPlacementSurfaceMatrix(
    page,
    '.variant-placement-layer__ghost',
    ['strong', 'span'],
  );
  const placementFeedbackThemeMatrix = await auditPlacementSurfaceMatrix(
    page,
    '.variant-placement-layer__feedback',
    ['strong', 'span'],
  );
  const placementTrayForcedColors = await auditForcedColorsSurface(
    page,
    '.variant-placement-layer__ghost',
    ['strong', 'span'],
  );
  const placementFeedbackForcedColors = await auditForcedColorsSurface(
    page,
    '.variant-placement-layer__feedback',
    ['strong', 'span'],
  );
  await keyboardPlacementLayer.press('ArrowRight');
  await keyboardPlacementLayer.press('Enter');
  await page.waitForFunction(
    title =>
      !document.querySelector('.variant-placement-layer') &&
      document.body.textContent?.includes(
        `${title}을 등록된 위치에 되돌릴 수 있는 미리보기로 배치했습니다.`,
      ),
    variant.title,
    { timeout: 15_000 },
  );
  const placementStatusThemeMatrix = await auditPlacementSurfaceMatrix(page, '.top-status', [
    'strong',
    'p',
  ]);
  const placementStatusForcedColors = await auditForcedColorsSurface(page, '.top-status', [
    'strong',
    'p',
  ]);

  const after = await target.evaluate(element => ({
    inlineValue: element.style.getPropertyValue('--correlation-chart-grid-opacity'),
    computedGridOpacity: getComputedStyle(element)
      .getPropertyValue('--correlation-chart-grid-opacity')
      .trim(),
    childElementCount: element.querySelectorAll('*').length,
    textContent: element.textContent,
  }));
  const stylePreviewHistoryCard = page
    .locator('.edit-history-card')
    .filter({ hasText: `시안 미리보기 · ${variant.title}` });
  const stylePreviewHistoryVisible = await stylePreviewHistoryCard.isVisible();
  await page.locator('details.diagnostics-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = true;
  });
  const stylePlacementProvenanceVisible = await page
    .locator('.source-candidate-card')
    .filter({ hasText: 'provenance registered-style-retarget' })
    .filter({ hasText: 'placement=registered-style-retarget' })
    .isVisible();

  await page.getByRole('button', { name: /시안 갤러리 열기/ }).click();
  const recipeDialog = page.locator('dialog.design-concept-dialog[open]');
  const recipeHeading = recipeDialog.getByRole('heading', {
    name: recipeVariant.title,
    exact: true,
  });
  await recipeHeading.waitFor({ state: 'visible' });
  const recipeCard = recipeHeading.locator('xpath=ancestor::article');
  await recipeCard.getByRole('button', { name: '시안 선택' }).click();
  await page.waitForFunction(
    title =>
      document.body.textContent?.includes(
        `${title} recipe를 시안 방향으로 선택했습니다. 소스 승인이나 적용은 수행되지 않았습니다.`,
      ),
    recipeVariant.title,
    { timeout: 10_000 },
  );
  const recipePlacementButton = recipeCard.getByRole('button', { name: '드래그해 배치' });
  await recipePlacementButton.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const clientX = rect.left + rect.width / 2;
    const clientY = rect.top + rect.height / 2;
    button.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX,
        clientY,
        pointerId: 71,
        pointerType: 'touch',
        isPrimary: true,
      }),
    );
    window.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 0,
        clientX,
        clientY,
        pointerId: 71,
        pointerType: 'touch',
        isPrimary: true,
      }),
    );
  });
  await page.waitForFunction(
    () =>
      !document.querySelector('.variant-placement-layer') &&
      Boolean(document.querySelector('dialog.design-concept-dialog[open]')) &&
      document.body.textContent?.includes(
        '배치 준비가 끝나기 전에 시작 포인터를 놓아 시안을 적용하지 않았습니다.',
      ),
    null,
    { timeout: 10_000 },
  );
  const preMountPointerReleaseCancelled =
    (await page.locator('.variant-placement-layer').count()) === 0 &&
    (await page.locator('dialog.design-concept-dialog[open]').count()) === 1;
  const preMountReleaseFocusReturnedToGallery = await page.evaluate(() => {
    const dialog = document.querySelector('dialog.design-concept-dialog[open]');
    return Boolean(dialog?.contains(document.activeElement));
  });
  await recipePlacementButton.evaluate(button => {
    const rect = button.getBoundingClientRect();
    button.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
        pointerId: 72,
        pointerType: 'touch',
        isPrimary: true,
      }),
    );
  });
  await page.waitForSelector('.variant-placement-layer', { timeout: 10_000 });
  await page.evaluate(() => {
    window.dispatchEvent(
      new PointerEvent('pointercancel', {
        bubbles: true,
        cancelable: true,
        pointerId: 72,
        pointerType: 'touch',
        isPrimary: true,
      }),
    );
  });
  await page.waitForFunction(
    () =>
      !document.querySelector('.variant-placement-layer') &&
      Boolean(document.querySelector('dialog.design-concept-dialog[open]')) &&
      document.body.textContent?.includes(
        '시안 배치를 취소했습니다. 소스나 미리보기는 변경되지 않았습니다.',
      ),
    null,
    { timeout: 10_000 },
  );
  const postMountPointerCancelFocusReturnedToGallery = await page.evaluate(() => {
    const dialog = document.querySelector('dialog.design-concept-dialog[open]');
    return Boolean(dialog?.contains(document.activeElement));
  });
  const iframeScrollEvidence = await target.evaluate(async element => {
    const scrolling = document.scrollingElement;
    if (scrolling) {
      const maxScroll = Math.max(0, scrolling.scrollHeight - scrolling.clientHeight);
      scrolling.scrollTop = Math.min(160, maxScroll);
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const rect = element.getBoundingClientRect();
    return {
      scrollTop: scrolling?.scrollTop ?? 0,
      scrollHeight: scrolling?.scrollHeight ?? 0,
      clientHeight: scrolling?.clientHeight ?? 0,
      targetTop: rect.top,
      targetBottom: rect.bottom,
      targetWithinViewport: rect.bottom > 0 && rect.top < window.innerHeight,
    };
  });
  assert(
    iframeScrollEvidence.scrollTop > 0 &&
      iframeScrollEvidence.scrollHeight > iframeScrollEvidence.clientHeight &&
      iframeScrollEvidence.targetWithinViewport,
    `Could not establish a scrolled iframe hit-test state: ${JSON.stringify(iframeScrollEvidence)}`,
  );
  await recipePlacementButton.focus();
  await recipePlacementButton.press('Enter');
  await page.waitForSelector('.variant-placement-layer', { timeout: 10_000 });
  await page.evaluate(() => {
    window.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        clientX: 10,
        clientY: 10,
        pointerId: 82,
        pointerType: 'touch',
        isPrimary: false,
      }),
    );
    window.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        clientX: 20,
        clientY: 20,
        pointerId: 83,
        pointerType: 'pen',
        isPrimary: true,
      }),
    );
  });
  const nonInitiatingPointersIgnored =
    (await page.locator('.variant-placement-layer').count()) === 1;
  try {
    await page.waitForFunction(
      title =>
        document
          .querySelector('.variant-placement-layer')
          ?.textContent?.includes(`${title}을 등록 위치 1에 미리볼 수 있습니다.`),
      recipeVariant.title,
      { timeout: 10_000 },
    );
  } catch (error) {
    const feedback = await page
      .locator('.variant-placement-layer__feedback')
      .innerText()
      .catch(() => '(placement layer missing)');
    throw new Error(
      `Registered keyboard recipe target did not become compatible after scroll evidence. scroll=${JSON.stringify(iframeScrollEvidence)} feedback=${feedback}`,
      { cause: error },
    );
  }
  await page.locator('.variant-placement-layer').press('Enter');
  await page.waitForFunction(
    title =>
      !document.querySelector('.variant-placement-layer') &&
      document.body.textContent?.includes(
        `${title}을 등록된 위치에 되돌릴 수 있는 미리보기로 배치했습니다.`,
      ),
    recipeVariant.title,
    { timeout: 15_000 },
  );
  const successfulPlacementFocusMovedToStatus = await page.evaluate(() =>
    document.activeElement?.matches('.top-status p[role="status"]'),
  );
  await target.evaluate(
    (element, expectedRecipeId) =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 10_000;
        const check = () => {
          if (element.getAttribute('data-active-recipe-id') === expectedRecipeId) {
            resolve(true);
            return;
          }
          if (performance.now() >= deadline) {
            reject(
              new Error(
                `Expected active recipe ${expectedRecipeId}, got ${element.getAttribute('data-active-recipe-id')}`,
              ),
            );
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
    recipeVariant.recipeRef.recipeId,
  );
  const recipeApplied = await target.evaluate(
    (element, expectedRecipeId) => ({
      activeRecipeId: element.getAttribute('data-active-recipe-id'),
      bubbleCount: element.querySelectorAll('[data-slot="bubble-marker"]').length,
      rendererVisible: Boolean(
        [...element.querySelectorAll('[data-recipe-id]')].some(
          candidate => candidate.getAttribute('data-recipe-id') === expectedRecipeId,
        ),
      ),
      stylePreviewReset: element.style.getPropertyValue('--correlation-chart-grid-opacity') === '',
      expectedRecipeId,
    }),
    recipeVariant.recipeRef.recipeId,
  );
  await page.locator('details.diagnostics-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = true;
  });
  const recipeSourceCandidateVisible = await page
    .locator('.source-candidate-card')
    .filter({ hasText: 'Component recipe 배치' })
    .filter({ hasText: recipeVariant.recipeRef.recipeId })
    .isVisible();
  const registeredSourceCandidateApprovalGated = await page
    .locator('.source-candidate-card.status-approval-required')
    .filter({ hasText: 'Component recipe 배치' })
    .filter({ hasText: '별도 소스·병합 승인 전에는 적용되지 않습니다.' })
    .filter({ hasText: 'apply: false' })
    .isVisible();
  const recipePreviewHistoryCard = page
    .locator('.edit-history-card')
    .filter({ hasText: `Recipe 시안 미리보기 · ${recipeVariant.title}` });
  const recipePreviewHistoryVisible = await recipePreviewHistoryCard.isVisible();
  await recipePreviewHistoryCard.getByRole('button', { name: '되돌리기' }).click();
  await target.evaluate(
    element =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 10_000;
        const check = () => {
          if (element.getAttribute('data-active-recipe-id')?.includes('/scatter/')) {
            resolve(true);
            return;
          }
          if (performance.now() >= deadline) {
            reject(new Error('Recipe history revert did not restore scatter.'));
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
  );
  await recipePreviewHistoryCard.waitFor({ state: 'hidden', timeout: 10_000 });
  const recipePreviewHistoryCleared = (await recipePreviewHistoryCard.count()) === 0;
  const revertedRecipeCandidateBlocked = await page
    .locator('.source-candidate-card')
    .filter({ hasText: 'Component recipe 배치' })
    .filter({ hasText: 'stale' })
    .isVisible();

  await page.getByRole('button', { name: /시안 갤러리 열기/ }).click();
  const proposalDialog = page.locator('dialog.design-concept-dialog[open]');
  const proposalCard = proposalDialog
    .getByRole('heading', { name: proposalRecipeVariant.title, exact: true })
    .locator('xpath=ancestor::article');
  const proposalPlacementButton = proposalCard.getByRole('button', {
    name: '배치 제안 남기기',
    exact: true,
  });
  const proposalPlacementButtonState = await proposalPlacementButton.evaluate(button => ({
    disabled: button.disabled,
    cardKind: button.closest('article')?.getAttribute('data-kind'),
    cardText: button.closest('article')?.textContent,
  }));
  assert(
    !proposalPlacementButtonState.disabled,
    `Proposal-only recipe placement action is disabled: ${JSON.stringify(proposalPlacementButtonState)}`,
  );
  await proposalPlacementButton.focus();
  await proposalPlacementButton.press('Enter');
  const proposalPlacementLayer = page.locator('.variant-placement-layer');
  await proposalPlacementLayer.waitFor({ state: 'visible', timeout: 10_000 });
  await page.waitForFunction(
    () =>
      document
        .querySelector('.variant-placement-layer')
        ?.textContent?.includes('구조 변경이 필요한 배치이므로 제안으로만 보관됩니다.'),
    null,
    { timeout: 10_000 },
  );
  await proposalPlacementLayer.press('Enter');
  await page.waitForFunction(
    title =>
      !document.querySelector('.variant-placement-layer') &&
      document.body.textContent?.includes(
        `${title}의 구조 배치 의도를 제안으로 보관했습니다. DOM 미리보기와 소스는 변경하지 않았습니다.`,
      ),
    proposalRecipeVariant.title,
    { timeout: 15_000 },
  );
  const proposalPlacementDidNotMutateRuntime = await target.evaluate(element =>
    element.getAttribute('data-active-recipe-id')?.includes('/scatter/'),
  );
  const proposalPlacementCandidateVisible = await page
    .locator('.source-candidate-card.status-blocked')
    .filter({ hasText: 'provenance proposal-only' })
    .filter({ hasText: 'proposal-only-no-dom-mutation' })
    .isVisible();
  const proposalPlacementHistoryVisible = await page
    .locator('.edit-history-card')
    .filter({ hasText: `배치 제안 · ${proposalRecipeVariant.title}` })
    .filter({ hasText: 'proposal-only-placement' })
    .isVisible();

  await page.getByRole('button', { name: /시안 갤러리 열기/ }).click();
  const resetDialog = page.locator('dialog.design-concept-dialog[open]');
  const resetRecipeCard = resetDialog
    .getByRole('heading', { name: recipeVariant.title, exact: true })
    .locator('xpath=ancestor::article');
  await resetRecipeCard.getByRole('button', { name: '현재 선택에 미리보기' }).click();
  const liveComparisonTray = page.locator(
    '[data-preview-comparison-tray="live-canvas"][data-state="preview"]',
  );
  await liveComparisonTray.waitFor({ state: 'visible', timeout: 10_000 });
  await target.evaluate(
    (element, expectedRecipeId) =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 10_000;
        const check = () => {
          if (element.getAttribute('data-active-recipe-id') === expectedRecipeId) {
            resolve(true);
            return;
          }
          if (performance.now() >= deadline) {
            reject(new Error('Recipe preview did not re-apply before gallery reset.'));
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
    recipeVariant.recipeRef.recipeId,
  );
  const liveCanvasComparisonTrayVisible =
    (await liveComparisonTray.isVisible()) &&
    (await page.locator('dialog.design-concept-dialog[open]').count()) === 0;
  const liveCanvasPreviewDirectlyVisible = await target.isVisible();
  const liveComparisonTrayThemeMatrix = await auditPlacementSurfaceMatrix(
    page,
    '.design-comparison-tray',
    ['h2', 'p'],
  );
  const liveComparisonTrayForcedColors = await auditForcedColorsSurface(
    page,
    '.design-comparison-tray',
    ['h2', 'p'],
  );
  await page.screenshot({ path: screenshotPath, fullPage: true });
  const baselineRestoreButton = liveComparisonTray.getByRole('button', {
    name: '비교 기준선 복원',
    exact: true,
  });
  const baselineRestoreEnabled = await baselineRestoreButton.isEnabled();
  await baselineRestoreButton.click();
  await target.evaluate(
    element =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 10_000;
        const check = () => {
          if (element.getAttribute('data-active-recipe-id')?.includes('/scatter/')) {
            resolve(true);
            return;
          }
          if (performance.now() >= deadline) {
            reject(new Error('Recipe reset did not restore scatter.'));
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
  );
  const baselineRestoreKeptComparisonTrayOpen =
    (await page
      .locator('[data-preview-comparison-tray="live-canvas"][data-state="baseline"]')
      .count()) === 1 && (await page.locator('dialog.design-concept-dialog[open]').count()) === 0;
  const recipeResetToScatter = await target.evaluate(element =>
    element.getAttribute('data-active-recipe-id')?.includes('/scatter/'),
  );
  await page
    .locator('[data-preview-comparison-tray="live-canvas"]')
    .getByRole('button', { name: '비교 종료', exact: true })
    .click();
  await page.locator('[data-preview-comparison-tray="live-canvas"]').waitFor({ state: 'hidden' });

  await page.getByRole('button', { name: /시안 갤러리 열기/ }).click();
  const styleRevertDialog = page.locator('dialog.design-concept-dialog[open]');
  const styleRevertCard = styleRevertDialog
    .getByRole('heading', { name: variant.title, exact: true })
    .first()
    .locator('xpath=ancestor::article');
  await styleRevertCard.getByRole('button', { name: '현재 선택에 미리보기' }).click();
  await target.evaluate(
    element =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 10_000;
        const check = () => {
          if (element.style.getPropertyValue('--correlation-chart-grid-opacity') === '0.45') {
            resolve(true);
            return;
          }
          if (performance.now() >= deadline) {
            reject(new Error('Style direct preview did not apply before individual revert.'));
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
  );
  const styleRevertHistoryCard = page
    .locator('.edit-history-card')
    .filter({ hasText: `시안 미리보기 · ${variant.title}` });
  await styleRevertHistoryCard.getByRole('button', { name: '되돌리기' }).click();
  await target.evaluate(
    (element, expectedInlineValue) =>
      new Promise((resolve, reject) => {
        const deadline = performance.now() + 10_000;
        const check = () => {
          if (
            element.style.getPropertyValue('--correlation-chart-grid-opacity') ===
            expectedInlineValue
          ) {
            resolve(true);
            return;
          }
          if (performance.now() >= deadline) {
            reject(new Error('Style history revert did not restore the initial inline value.'));
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
    before.inlineValue,
  );
  await styleRevertHistoryCard.waitFor({ state: 'hidden', timeout: 10_000 });
  const stylePreviewHistoryCleared = (await styleRevertHistoryCard.count()) === 0;
  const stylePreviewIndividuallyReverted = await target.evaluate(
    (element, expectedInlineValue) =>
      element.style.getPropertyValue('--correlation-chart-grid-opacity') === expectedInlineValue,
    before.inlineValue,
  );
  const remainingStyleComparisonTray = page.locator('[data-preview-comparison-tray="live-canvas"]');
  if (await remainingStyleComparisonTray.isVisible().catch(() => false)) {
    await remainingStyleComparisonTray
      .getByRole('button', { name: '비교 종료', exact: true })
      .click();
    await remainingStyleComparisonTray.waitFor({ state: 'hidden' });
  }

  const result = {
    placementOnly,
    registeredTargetSelected: true,
    durableConversationRestored,
    durableConversationRecovered,
    interruptedRetryHistoryClean,
    boundedRegenerationStatusVisible,
    visionQualityStatusVisible,
    providerExecutableLabelVisible,
    adaptiveDirectionEvidenceVisible,
    frozenComparisonBaselineVisible,
    galleryInitialFocusInside,
    galleryFocusTrapped,
    galleryFocusReturnedToTrigger,
    galleryMobileViewport,
    galleryThemeMatrixCaseCount: galleryThemeMatrix.length,
    galleryThemeMatrixPass: galleryThemeMatrix.every(
      item => item.contrastPass && item.fitsViewport && item.noHorizontalOverflow,
    ),
    selectedImageCausalityPinned,
    frozenFollowUpPreserved,
    uniqueFollowUpActionKeys,
    structuredDirectionFallbackRecorded,
    imagePromptPlanContractPinned,
    childResultsVisibleOnSecondPage,
    cumulativeLineageRestoredAfterRefresh,
    parentResultsRetainedAfterFollowUp,
    safetyValidatedActionEnabled: true,
    keyboardPlacementWithoutPointer:
      reducedMotionPlacement.instruction.includes('방향키로 위치를 선택') &&
      reducedMotionPlacement.instruction.includes('Enter 또는 Space'),
    reducedMotionPreferenceMatched: reducedMotionPlacement.preferenceMatched,
    reducedMotionPlacementAnimationsDisabled: reducedMotionPlacement.allPlacementMotionDisabled,
    reducedMotionPlacementGhostStatic: reducedMotionPlacement.ghostStatic,
    minimizedPlacementTrayVisible: reducedMotionPlacement.minimizedTrayVisible,
    placementThemeMatrixCaseCount: placementTrayThemeMatrix.length,
    placementTrayThemeMatrixPass: placementTrayThemeMatrix.every(
      item => item.contrastPass && item.fitsViewport && item.noHorizontalOverflow,
    ),
    placementFeedbackThemeMatrixPass: placementFeedbackThemeMatrix.every(
      item => item.contrastPass && item.fitsViewport && item.noHorizontalOverflow,
    ),
    placementStatusThemeMatrixPass: placementStatusThemeMatrix.every(
      item => item.contrastPass && item.fitsViewport && item.noHorizontalOverflow,
    ),
    placementTrayForcedColorsPass:
      placementTrayForcedColors.present &&
      placementTrayForcedColors.forcedColorsMatched &&
      placementTrayForcedColors.visibleBorder &&
      placementTrayForcedColors.textVisible &&
      placementTrayForcedColors.fitsViewport,
    placementFeedbackForcedColorsPass:
      placementFeedbackForcedColors.present &&
      placementFeedbackForcedColors.forcedColorsMatched &&
      placementFeedbackForcedColors.visibleBorder &&
      placementFeedbackForcedColors.textVisible &&
      placementFeedbackForcedColors.fitsViewport,
    placementStatusForcedColorsPass:
      placementStatusForcedColors.present &&
      placementStatusForcedColors.forcedColorsMatched &&
      placementStatusForcedColors.visibleBorder &&
      placementStatusForcedColors.textVisible &&
      placementStatusForcedColors.fitsViewport,
    preMountPointerReleaseCancelled,
    preMountReleaseFocusReturnedToGallery,
    postMountPointerCancelFocusReturnedToGallery,
    nonInitiatingPointersIgnored,
    successfulPlacementFocusMovedToStatus,
    scrolledIframeLayoutEvidence:
      iframeScrollEvidence.scrollTop > 0 && iframeScrollEvidence.targetWithinViewport,
    modalClosedBeforePlacement: (await page.locator('dialog[open]').count()) === 0,
    placementLayerClosedAfterDrop: (await page.locator('.variant-placement-layer').count()) === 0,
    previewOperationApplied:
      before.inlineValue === '' &&
      after.inlineValue === '0.45' &&
      after.computedGridOpacity === '0.45',
    stylePreviewHistoryVisible,
    stylePreviewHistoryCleared,
    stylePreviewIndividuallyReverted,
    stylePlacementProvenanceVisible,
    runtimeContentPreserved:
      before.childElementCount > 0 &&
      after.childElementCount === before.childElementCount &&
      after.textContent === before.textContent,
    recipePreviewApplied:
      recipeApplied.activeRecipeId === recipeApplied.expectedRecipeId &&
      recipeApplied.stylePreviewReset,
    recipeSourceCandidateVisible,
    registeredSourceCandidateApprovalGated,
    recipePreviewHistoryVisible,
    recipePreviewHistoryCleared,
    revertedRecipeCandidateBlocked,
    proposalPlacementDidNotMutateRuntime,
    proposalPlacementCandidateVisible,
    proposalPlacementHistoryVisible,
    liveCanvasComparisonTrayVisible,
    liveCanvasPreviewDirectlyVisible,
    liveComparisonTrayThemeMatrixCaseCount: liveComparisonTrayThemeMatrix.length,
    liveComparisonTrayThemeMatrixPass: liveComparisonTrayThemeMatrix.every(
      item => item.contrastPass && item.fitsViewport && item.noHorizontalOverflow,
    ),
    liveComparisonTrayForcedColorsPass:
      liveComparisonTrayForcedColors.present &&
      liveComparisonTrayForcedColors.forcedColorsMatched &&
      liveComparisonTrayForcedColors.visibleBorder &&
      liveComparisonTrayForcedColors.textVisible &&
      liveComparisonTrayForcedColors.fitsViewport,
    baselineRestoreEnabled,
    baselineRestoreKeptComparisonTrayOpen,
    recipeResetToScatter,
    previewToolRecorded: bridgeCalls.includes('designEditor.previewDesignVariant'),
    recipeSelectionRecorded: bridgeCalls.includes('designEditor.selectComponentRecipeVariant'),
    sourceMappingRecorded: bridgeCalls.includes('designEditor.mapComponentRecipeSource'),
    sourceMutationToolAbsent: !bridgeCalls.some(tool =>
      /acceptDesignVariant|createPreviewPatch|exportSourceCandidate|sourceApply/iu.test(tool ?? ''),
    ),
    sourceApprovalActionAbsent: ![...(await page.getByRole('button').allTextContents())].some(
      label => /소스 승인|소스 적용/.test(label),
    ),
    unexpectedConsoleErrorCount: consoleErrors.filter(
      message =>
        !message.includes('favicon') &&
        !message.includes('Failed to load resource') &&
        !message.includes('ERR_CONNECTION_REFUSED'),
    ).length,
    placementTrayThemeMatrix,
    placementFeedbackThemeMatrix,
    placementStatusThemeMatrix,
    placementTrayForcedColors,
    placementFeedbackForcedColors,
    placementStatusForcedColors,
    liveComparisonTrayThemeMatrix,
    liveComparisonTrayForcedColors,
  };

  assert(result.modalClosedBeforePlacement, 'The modal stayed open during placement.');
  assert(result.durableConversationRestored, 'The durable conversation snapshot was not restored.');
  assert(
    result.durableConversationRecovered,
    'The interrupted queued conversation was not terminalized before retry.',
  );
  assert(
    result.interruptedRetryHistoryClean,
    'The interrupted user prompt was duplicated in retry history.',
  );
  assert(
    result.boundedRegenerationStatusVisible,
    'The gallery did not expose bounded regeneration metrics.',
  );
  assert(
    result.visionQualityStatusVisible,
    'The gallery did not expose vision quality evaluation and isolation metrics.',
  );
  assert(
    result.providerExecutableLabelVisible,
    'The gallery mislabeled an executable provider variant as a reference image.',
  );
  assert(
    result.adaptiveDirectionEvidenceVisible,
    'The gallery did not expose adaptive direction analysis evidence.',
  );
  assert(
    result.frozenComparisonBaselineVisible,
    'The gallery did not expose a frozen target baseline and immutable terminal comparison set.',
  );
  assert(result.galleryInitialFocusInside, 'The gallery did not receive initial modal focus.');
  assert(result.galleryFocusTrapped, 'The gallery allowed keyboard focus to escape the modal.');
  assert(
    result.galleryFocusReturnedToTrigger,
    'Closing the gallery did not return focus to its opening control.',
  );
  assert(
    result.galleryMobileViewport.fitsViewport && result.galleryMobileViewport.noHorizontalOverflow,
    `The gallery did not fit the mobile viewport: ${JSON.stringify(result.galleryMobileViewport)}`,
  );
  assert(
    result.galleryThemeMatrixPass,
    `The gallery theme/font matrix failed: ${JSON.stringify(
      galleryThemeMatrix.filter(
        item => !item.contrastPass || !item.fitsViewport || !item.noHorizontalOverflow,
      ),
    )}`,
  );
  if (!placementOnly) {
    assert(
      result.selectedImageCausalityPinned,
      'The follow-up request did not pin the selected provider image causality.',
    );
    assert(
      result.frozenFollowUpPreserved,
      'The frozen follow-up context changed between enqueue, generation, and child storage.',
    );
    assert(
      result.uniqueFollowUpActionKeys,
      'The follow-up enqueue and generation calls did not use one unique action identity.',
    );
    assert(
      result.structuredDirectionFallbackRecorded,
      'Structured direction planner unavailability did not produce a durable deterministic-fallback provenance.',
    );
    assert(
      result.imagePromptPlanContractPinned,
      'Follow-up generation did not carry the Design Editor owned image prompt plan.',
    );
    assert(
      result.childResultsVisibleOnSecondPage,
      'The 13+ result gallery did not expose the child batch through pagination.',
    );
    assert(
      result.cumulativeLineageRestoredAfterRefresh,
      'Refreshing the tool did not restore the cumulative concept-set lineage.',
    );
    assert(
      result.parentResultsRetainedAfterFollowUp,
      'Generating a child batch replaced the parent gallery results.',
    );
  }
  assert(
    result.keyboardPlacementWithoutPointer,
    'The registered drop-zone could not be selected and committed without pointer input.',
  );
  assert(
    result.reducedMotionPreferenceMatched,
    'The browser did not activate the requested reduced-motion preference.',
  );
  assert(
    result.reducedMotionPlacementAnimationsDisabled,
    'The placement overlay retained animation or transition duration under reduced motion.',
  );
  assert(
    result.reducedMotionPlacementGhostStatic,
    'The reduced-motion placement tray retained a moving transform.',
  );
  assert(
    result.minimizedPlacementTrayVisible,
    'The gallery did not minimize into a placement tray while choosing a drop-zone.',
  );
  assert(
    result.placementThemeMatrixCaseCount ===
      placementThemeMatrix.length * placementFontScales.length,
    'The placement tray theme/font matrix did not cover every configured case.',
  );
  assert(
    result.placementTrayThemeMatrixPass,
    `A placement tray theme/font case failed contrast or layout: ${JSON.stringify(
      result.placementTrayThemeMatrix.filter(
        item => !item.contrastPass || !item.fitsViewport || !item.noHorizontalOverflow,
      ),
    )}`,
  );
  assert(
    result.placementFeedbackThemeMatrixPass,
    `A placement feedback theme/font case failed contrast or layout: ${JSON.stringify(
      result.placementFeedbackThemeMatrix.filter(
        item => !item.contrastPass || !item.fitsViewport || !item.noHorizontalOverflow,
      ),
    )}`,
  );
  assert(
    result.placementStatusThemeMatrixPass,
    `A placement status theme/font case failed contrast or layout: ${JSON.stringify(
      result.placementStatusThemeMatrix.filter(
        item => !item.contrastPass || !item.fitsViewport || !item.noHorizontalOverflow,
      ),
    )}`,
  );
  assert(
    result.placementTrayForcedColorsPass &&
      result.placementFeedbackForcedColorsPass &&
      result.placementStatusForcedColorsPass,
    `Forced-colors placement surfaces failed: ${JSON.stringify({
      tray: result.placementTrayForcedColors,
      feedback: result.placementFeedbackForcedColors,
      status: result.placementStatusForcedColors,
    })}`,
  );
  assert(
    result.preMountPointerReleaseCancelled,
    'A release before placement-layer mount did not cancel the pending pointer placement.',
  );
  assert(
    result.preMountReleaseFocusReturnedToGallery,
    'A pre-mount pointer release did not return focus to the reopened gallery.',
  );
  assert(
    result.postMountPointerCancelFocusReturnedToGallery,
    'An initiating pointer cancellation did not return focus to the reopened gallery.',
  );
  assert(
    result.nonInitiatingPointersIgnored,
    'A secondary or mismatched pointer terminated the initiating pointer placement.',
  );
  assert(
    result.successfulPlacementFocusMovedToStatus,
    'A successful pointer placement did not move focus to the final status.',
  );
  assert(
    result.scrolledIframeLayoutEvidence,
    'The live preview placement path did not preserve scrolled iframe layout evidence.',
  );
  assert(result.placementLayerClosedAfterDrop, 'The placement layer did not close after drop.');
  assert(
    result.previewOperationApplied,
    `The reversible CSS-variable preview was not applied. before=${JSON.stringify(before)} after=${JSON.stringify(after)}`,
  );
  assert(result.stylePreviewHistoryVisible, 'Style placement was absent from edit history.');
  assert(result.stylePreviewHistoryCleared, 'Style preview history remained after revert.');
  assert(
    result.stylePreviewIndividuallyReverted,
    'Style preview did not restore its initial runtime value through individual revert.',
  );
  assert(
    result.stylePlacementProvenanceVisible,
    'Style placement source candidates did not expose registered retarget provenance.',
  );
  assert(result.runtimeContentPreserved, 'The graph runtime points were not preserved.');
  assert(
    result.recipePreviewApplied,
    `The state-driven component recipe preview was not applied: ${JSON.stringify(recipeApplied)}`,
  );
  assert(
    result.recipeSourceCandidateVisible,
    'Recipe drag placement did not create an approval-gated source candidate.',
  );
  assert(
    result.registeredSourceCandidateApprovalGated,
    'The registered source operation was not visibly held behind source and merge approval.',
  );
  assert(result.recipePreviewHistoryVisible, 'Recipe placement was absent from edit history.');
  assert(
    result.recipePreviewHistoryCleared,
    'Recipe preview history remained after the individual revert.',
  );
  assert(
    result.revertedRecipeCandidateBlocked,
    'Reverting recipe preview did not stale its source candidate.',
  );
  assert(
    result.proposalPlacementDidNotMutateRuntime &&
      result.proposalPlacementCandidateVisible &&
      result.proposalPlacementHistoryVisible,
    'Proposal-only placement was not preserved as no-DOM provenance and edit history.',
  );
  assert(result.baselineRestoreEnabled, 'The active preview did not enable baseline restore.');
  assert(
    result.liveCanvasComparisonTrayVisible && result.liveCanvasPreviewDirectlyVisible,
    'The active preview did not minimize into a tray with the actual preview canvas visible.',
  );
  assert(
    result.liveComparisonTrayThemeMatrixCaseCount ===
      placementThemeMatrix.length * placementFontScales.length &&
      result.liveComparisonTrayThemeMatrixPass,
    `The live comparison tray failed a theme/font contrast or layout case: ${JSON.stringify(
      result.liveComparisonTrayThemeMatrix.filter(
        item => !item.contrastPass || !item.fitsViewport || !item.noHorizontalOverflow,
      ),
    )}`,
  );
  assert(
    result.liveComparisonTrayForcedColorsPass,
    `The live comparison tray failed forced-colors visibility: ${JSON.stringify(
      result.liveComparisonTrayForcedColors,
    )}`,
  );
  if (!placementOnly) {
    assert(
      result.baselineRestoreKeptComparisonTrayOpen,
      'Restoring the frozen comparison baseline discarded the live comparison tray.',
    );
  }
  assert(result.recipeResetToScatter, 'Closing the gallery did not reset the recipe to scatter.');
  assert(result.previewToolRecorded, 'The preview state was not recorded through the safe tool.');
  assert(
    result.recipeSelectionRecorded,
    'The selected recipe direction was not recorded through the source-disabled tool.',
  );
  assert(result.sourceMappingRecorded, 'Recipe placement did not use the app-owned source mapper.');
  assert(result.sourceMutationToolAbsent, 'Placement invoked a source mutation tool.');
  assert(result.sourceApprovalActionAbsent, 'Placement exposed a source approval action.');
  assert(
    result.unexpectedConsoleErrorCount === 0,
    `Placement emitted ${result.unexpectedConsoleErrorCount} unexpected console errors.`,
  );

  const report = {
    schemaVersion: 'tools-design-editor-variant-placement-smoke/v1',
    id: 'tools-design-editor-variant-placement-smoke',
    runId,
    editorUrl: editorUrl.toString(),
    observerUrl: observerUrl.toString(),
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      before,
      after,
      bridgeCalls,
      screenshotPath: path.relative(repoRoot, screenshotPath),
      qualityScreenshotPath: path.relative(repoRoot, qualityScreenshotPath),
    },
    notes: [
      'The provider-shaped variant is injected only at the browser smoke MCP boundary.',
      'The provider-shaped parent image and child image batches prove selected-image prompt causality, immutable follow-up lineage, cumulative refresh projection, and 13+ result pagination.',
      'The image reference is semantic text metadata only; this smoke does not claim provider-side pixel conditioning.',
      'The structured direction-planning tool is invoked before generation; this run deliberately returns unavailable and proves deterministic follow-up planning plus persisted fallback provenance.',
      'The actual design-preview handshake, registered drop-zone hit test, revision guard, preview mutation, and reset-capable host adapter are exercised.',
      'The style variant is placed without pointer input by cycling an exact selector/capability/revision-pinned registered zone, while the recipe path retains pointer hit-test coverage.',
      'The browser requests reduced motion and verifies zero animation/transition durations across the placement overlay descendants.',
      'The recipe lane captures a scrolled iframe layout state, then uses the registered keyboard target path for deterministic reversible apply; pointer cancellation and identity mismatch remain covered separately.',
      'The executable component recipe path uses the live observer registry hashes and state-driven apply/reset receipt protocol.',
      'The fixture may expose the Observer empty state; recipe application is therefore asserted from the app-owned active recipe identity and style-reset boundary, while rendererVisible/bubbleCount remain diagnostic.',
      'No source mutation or approval action is part of the placement loop.',
    ],
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `tools design editor variant placement smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await browser.close();
}
