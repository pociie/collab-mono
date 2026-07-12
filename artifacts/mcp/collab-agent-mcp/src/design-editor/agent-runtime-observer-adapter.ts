import type {
  DesignEditorAdapterContext,
  DesignEditorAppAdapter,
  AiDesignVariant,
  AiDesignVariantArtifact,
  AiDesignVariantRequestInput,
  AiDesignVariantSummary,
  BatchConflict,
  BatchPlanSummary,
  EditableDesignModel,
  EditableNode,
  EditableProperty,
  EnqueueDesignRequestInput,
  CreatePreviewPatchInput,
  ExportSourceCandidatesInput,
  ExportSourceCandidateMergeApplyReportInput,
  ExportSourceCandidateMergeProposalInput,
  ExportSourceCandidatePlanInput,
  ExportSourceCandidateWorkPacketsInput,
  PreviewPatch,
  PreviewReviewDecision,
  PreviewReviewReport,
  PreviewSummary,
  PlanBatchInput,
  QueueSnapshot,
  QueueRequest,
  QueueTask,
  QueueSummary,
  ReviewPreviewInput,
  SourceApplyWorkPackets,
  SourceCandidatePlanExport,
  SourceCandidatePlanOperation,
  SourceCandidateMergeApplyReport,
  SourceCandidateMergeApproval,
  SourceCandidateMergeProposalExport,
  SourceCandidateWorkPacket,
  SourceCandidateWorkPacketExport,
  SourceCandidateExport,
  SourcePatchPlan,
  SourcePlanSummary,
  ValidationRunState,
  VisibleControlGroup,
} from './app-adapter.js';
import {
  DEFAULT_DESIGN_EDITOR_RUN_ID,
  DESIGN_EDITOR_ARTIFACT_ROOT,
  readDesignEditorArtifact,
  resolveDesignEditorWorkspaceRoot,
  writeDesignEditorArtifact,
} from './app-adapter.js';
import { io, type Socket } from 'socket.io-client';

export const AGENT_RUNTIME_OBSERVER_APP_ID = 'agent-runtime-observer';
const AI_VARIANTS_ARTIFACT = 'ai-design-variants.json';
const DESIGN_VARIANT_TIMEOUT_MS = Number(process.env.COLLAB_DESIGN_EDITOR_AI_TIMEOUT_MS ?? 120_000);

function runId(context: DesignEditorAdapterContext): string {
  return context.runId ?? DEFAULT_DESIGN_EDITOR_RUN_ID;
}

function propertyCategory(propertyId: string): string {
  if (propertyId.includes('density') || propertyId.includes('rhythm') || propertyId.includes('padding') || propertyId.includes('gap')) {
    return 'density-rhythm';
  }
  if (propertyId.includes('color') || propertyId.includes('tone') || propertyId.includes('surface')) {
    return 'color-surface-state';
  }
  if (propertyId.includes('width') || propertyId.includes('layout') || propertyId.includes('min-width')) {
    return 'layout';
  }
  if (propertyId.includes('font') || propertyId.includes('text') || propertyId.includes('value-scale')) {
    return 'typography';
  }
  if (propertyId.includes('chart') || propertyId.includes('sparkline') || propertyId.includes('progress') || propertyId.includes('marker')) {
    return 'data-visualization';
  }
  return 'component-style';
}

function controlType(property: EditableProperty): string {
  if (property.controlType) return property.controlType;
  if (property.options?.length) return 'segmented-control';
  if (property.kind === 'layout' || property.id.includes('opacity') || property.id.includes('scale') || property.id.includes('width') || property.id.includes('padding')) {
    return 'numeric-control';
  }
  if (property.kind === 'state' || property.id.includes('tone') || property.id.includes('color')) return 'color-or-state-control';
  return 'segmented-control';
}

function taskKindForProperties(properties: EditableProperty[]): string {
  const kinds = [...new Set(properties.map(property => property.kind).filter(Boolean))];
  if (kinds.length !== 1) return 'component';
  const [kind] = kinds;
  if (kind === 'visibility') return 'state';
  return kind ?? 'component';
}

function writeScopesForNode(node: EditableNode): string[] {
  return [
    'tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts',
    'tools/agent-runtime-observer/src/contracts/editableDesignModel.ts',
    ...(node.writeScopes ?? []),
  ];
}

function parallelSafetyForScopes(scopes: string[]): 'serial-required' | 'parallel-safe' {
  return scopes.some(scope => scope.endsWith('/src/styles.css') || scope === 'tools/agent-runtime-observer/src/styles.css')
    ? 'serial-required'
    : 'parallel-safe';
}

function slug(input: string): string {
  const normalized = input
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return normalized || 'design-edit';
}

function createRequestId(input: EnqueueDesignRequestInput, existingIds: Set<string>): string {
  const base = `req-mcp-${slug(input.targetNodeIds.join('-'))}-${Date.now().toString(36)}`;
  let id = base;
  let suffix = 2;
  while (existingIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

function createPreviewPatchId(input: CreatePreviewPatchInput, existingIds: Set<string>): string {
  const base = `preview-mcp-${slug(input.taskId)}-${Date.now().toString(36)}`;
  let id = base;
  let suffix = 2;
  while (existingIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

function createQueuedRequest(input: EnqueueDesignRequestInput, id: string) {
  return {
    schemaVersion: 'design-edit-request/v1',
    id,
    createdAt: new Date().toISOString(),
    surfaceId: AGENT_RUNTIME_OBSERVER_APP_ID,
    requestText: input.requestText,
    status: 'queued',
    targetNodeIds: input.targetNodeIds,
    targetPropertyIds: input.targetPropertyIds ?? [],
    targetOverlayIds: input.targetOverlayIds ?? [],
    targetOverlaySelectors: input.targetOverlaySelectors ?? [],
    gapClassification: ['editable-model-gap', 'preview-gap', 'source-apply-gap', 'batching-gap'],
    notes: input.notes ?? 'Queued through the MCP design editor tool. Source apply remains approval-gated.',
  };
}

function emptyAiVariantArtifact(activeRunId: string): AiDesignVariantArtifact {
  return {
    schemaVersion: 'design-editor/ai-design-variants/v1',
    appId: AGENT_RUNTIME_OBSERVER_APP_ID,
    runId: activeRunId,
    generatedAt: new Date().toISOString(),
    requests: [],
    variants: [],
    notes: [
      'AI design variants are generated as artifact-backed preview suggestions.',
      'Runtime values are preserved and source apply remains approval-gated.',
    ],
  };
}

async function readAiVariantArtifact(root: string, activeRunId: string): Promise<AiDesignVariantArtifact> {
  try {
    return await readDesignEditorArtifact<AiDesignVariantArtifact>(root, activeRunId, AI_VARIANTS_ARTIFACT);
  } catch {
    return emptyAiVariantArtifact(activeRunId);
  }
}

function summarizeAiVariants(artifact: AiDesignVariantArtifact): AiDesignVariantSummary {
  return {
    requestCount: artifact.requests.length,
    variantCount: artifact.variants.length,
    requests: artifact.requests,
    variants: artifact.variants,
    sourceApplyAllowed: false,
    notes: artifact.notes,
  };
}

function componentSelector(nodeId: string): string {
  return `[data-component='${nodeId}']`;
}

function variantOperation(name: string, value: string) {
  return {
    kind: 'css-variable' as const,
    name,
    value,
  };
}

function buildAiDesignVariants(request: QueueRequest, existingIds: Set<string>): AiDesignVariant[] {
  const now = new Date().toISOString();
  const targetNodeId = request.targetNodeIds?.[0] ?? 'module-priority-table';
  const targetSelector = componentSelector(targetNodeId);
  const requestSeed = slug(request.id);
  const candidates: Array<Omit<AiDesignVariant, 'id' | 'requestId' | 'targetNodeId' | 'targetSelector' | 'createdAt'>> = [
    {
      title: 'Compact reading rhythm',
      summary: 'Tightens row height and cell padding so dense module data stays visible without changing live values.',
      operations: [
        variantOperation('--module-table-row-height', '27px'),
        variantOperation('--module-table-cell-padding-x', '6px'),
        variantOperation('--module-table-body-font-size', '9.4px'),
      ],
      status: 'generated',
      source: 'local-design-rules',
      sourceApplyAllowed: false,
      approvalRequired: true,
      preservesRuntimeData: true,
    },
    {
      title: 'Clear selected state',
      summary: 'Strengthens the selected row surface and border so click selection is easier to verify in preview.',
      operations: [
        variantOperation('--module-table-selected-row-bg', 'linear-gradient(90deg, rgba(255, 239, 239, 0.98), rgba(255, 248, 245, 0.98))'),
        variantOperation('--module-table-selected-row-border-color', 'rgba(202, 61, 67, 0.88)'),
      ],
      status: 'generated',
      source: 'local-design-rules',
      sourceApplyAllowed: false,
      approvalRequired: true,
      preservesRuntimeData: true,
    },
    {
      title: 'Wider scan layout',
      summary: 'Gives the table a wider minimum layout and calmer spacing to reduce right-edge crowding.',
      operations: [
        variantOperation('--module-table-min-width', '920px'),
        variantOperation('--module-table-cell-padding-x', '9px'),
        variantOperation('--module-table-header-font-size', '8.5px'),
      ],
      status: 'generated',
      source: 'local-design-rules',
      sourceApplyAllowed: false,
      approvalRequired: true,
      preservesRuntimeData: true,
    },
  ];

  return candidates.map((candidate, index) => {
    const base = `variant-${requestSeed}-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (existingIds.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    existingIds.add(id);
    return {
      ...candidate,
      id,
      requestId: request.id,
      targetNodeId,
      targetSelector,
      createdAt: now,
    };
  });
}

interface DesignEditorGatewayPromptResult {
  status: 'completed' | 'failed' | 'waiting_approval' | 'timeout';
  content?: string;
  error?: string;
}

interface ProviderVariantCandidate {
  title?: unknown;
  summary?: unknown;
  targetSelector?: unknown;
  operations?: unknown;
}

function chatNamespaceUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/$/, '');
  return trimmed.endsWith('/chat') ? trimmed : `${trimmed}/chat`;
}

function compactText(text: string, max = 120): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}...` : compact;
}

function createGatewayRequestRef(request: QueueRequest) {
  return {
    id: `design-editor-${request.id}-${Date.now().toString(36)}`,
    label: 'Design editor AI variants',
    excerpt: compactText(request.requestText ?? request.id, 160),
  };
}

function connectDesignEditorChatSocket(context: DesignEditorAdapterContext, request: QueueRequest): Promise<Socket> {
  const url = chatNamespaceUrl(context.ctx.env.chatApi);
  const userId = context.ctx.env.userId || 'design-editor';
  const channelId = `design-editor-${request.id}`;

  return new Promise((resolveSocket, rejectSocket) => {
    const socket = io(url, {
      path: '/socket.io',
      transports: ['polling', 'websocket'],
      timeout: Math.min(DESIGN_VARIANT_TIMEOUT_MS, 20_000),
    });
    const timer = setTimeout(() => {
      socket.close();
      rejectSocket(new Error(`Chat gateway connection timed out after ${DESIGN_VARIANT_TIMEOUT_MS}ms.`));
    }, DESIGN_VARIANT_TIMEOUT_MS);

    socket.once('connect', () => {
      clearTimeout(timer);
      socket.emit('open_session', {
        id: channelId,
        mode: 'sequential',
        participantIds: [userId],
        workflowRef: channelId,
      });
      resolveSocket(socket);
    });

    socket.once('connect_error', error => {
      clearTimeout(timer);
      socket.close();
      rejectSocket(error);
    });
  });
}

function selectedNode(model: EditableDesignModel, request: QueueRequest): EditableNode | undefined {
  const targetNodeId = request.targetNodeIds?.[0];
  return model.nodes?.find(node => node.id === targetNodeId);
}

function nodeSelector(node: EditableNode | undefined, targetNodeId: string): string {
  return (node as { selector?: string } | undefined)?.selector ?? componentSelector(targetNodeId);
}

function propertySummaries(node: EditableNode | undefined, request: QueueRequest): Array<Record<string, unknown>> {
  const requestedIds = new Set(request.targetPropertyIds ?? []);
  return (node?.editableProperties ?? [])
    .filter(property => requestedIds.size === 0 || requestedIds.has(property.id))
    .map(property => ({
      id: property.id,
      kind: property.kind,
      label: property.label,
      controlType: property.controlType,
      previewAdapter: (property as { previewAdapter?: string }).previewAdapter,
      target: (property as { target?: string }).target,
    }));
}

function designVariantPrompt(input: {
  request: QueueRequest;
  model: EditableDesignModel;
  workspaceRoot?: string;
}): string {
  const targetNodeId = input.request.targetNodeIds?.[0] ?? AGENT_RUNTIME_OBSERVER_APP_ID;
  const node = selectedNode(input.model, input.request);
  const selector = input.request.targetOverlaySelectors?.[0] ?? nodeSelector(node, targetNodeId);
  const properties = propertySummaries(node, input.request);
  return [
    'You are generating reversible design preview variants for the Collab design editor.',
    'Return only strict JSON. Do not include Markdown fences or prose.',
    'The JSON shape must be:',
    '{"variants":[{"title":"short title","summary":"one sentence","targetSelector":"CSS selector","operations":[{"kind":"css-variable","name":"--css-variable-name","value":"CSS value"}]}]}',
    'Rules:',
    '- Generate 1 to 3 variants.',
    '- Use only css-variable operations.',
    '- Preserve runtime data, labels, counts, chart points, and user content.',
    '- Do not propose source file edits. This is preview-only and approval-gated.',
    '- Keep operation values concrete CSS values.',
    '',
    `Workspace root: ${input.workspaceRoot ?? '(resolved by gateway)'}`,
    `Target node id: ${targetNodeId}`,
    `Target label: ${node?.label ?? targetNodeId}`,
    `Target selector: ${selector}`,
    `User request: ${input.request.requestText ?? ''}`,
    `Editable properties: ${JSON.stringify(properties, null, 2)}`,
  ].join('\n');
}

async function runDesignVariantPrompt(input: {
  context: DesignEditorAdapterContext;
  request: QueueRequest;
  content: string;
  workspaceRoot?: string;
}): Promise<DesignEditorGatewayPromptResult> {
  const socket = await connectDesignEditorChatSocket(input.context, input.request);
  const requestRef = createGatewayRequestRef(input.request);
  const teamId = input.context.ctx.env.teamId || 'product';
  const userId = input.context.ctx.env.userId || 'design-editor';
  const providerId = process.env.COLLAB_DESIGN_EDITOR_AI_PROVIDER || 'codex';
  const model = process.env.COLLAB_DESIGN_EDITOR_AI_MODEL || undefined;

  return new Promise(resolveResult => {
    let settled = false;
    let content = '';
    let error = '';
    const settle = (status: DesignEditorGatewayPromptResult['status']) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolveResult({ status, content: content || undefined, error: error || undefined });
    };
    const timer = setTimeout(() => {
      error = `Chat gateway design prompt timed out after ${DESIGN_VARIANT_TIMEOUT_MS}ms.`;
      settle('timeout');
    }, DESIGN_VARIANT_TIMEOUT_MS);

    socket.on('chat_reply_delta', payload => {
      content += String((payload as { delta?: unknown })?.delta ?? '');
    });
    socket.on('chat_reply', payload => {
      content = String((payload as { content?: unknown })?.content ?? content);
      settle('completed');
    });
    socket.on('approval_requested', () => settle('waiting_approval'));
    socket.on('chat_reply_error', payload => {
      error = String((payload as { message?: unknown })?.message ?? 'Chat prompt failed.');
      settle('failed');
    });
    socket.on('exception', payload => {
      error = String((payload as { message?: unknown })?.message ?? 'Chat socket exception.');
      settle('failed');
    });

    socket.emit('send_chat_prompt', {
      teamId,
      userId,
      content: input.content,
      history: [],
      providerId,
      model,
      reasoningEffort: 'medium',
      workspacePath: input.workspaceRoot,
      contextRefs: [],
      requestRef,
    });
  });
}

function extractJsonPayload(text: string): unknown | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  if (!candidate.trim()) return null;
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function providerOperation(value: unknown): AiDesignVariant['operations'][number] | null {
  if (!value || typeof value !== 'object') return null;
  const operation = value as Record<string, unknown>;
  const kind = operation.kind === 'css-variable' ? 'css-variable' : null;
  const name = typeof operation.name === 'string' && operation.name.trim().startsWith('--')
    ? operation.name.trim()
    : null;
  const cssValue = typeof operation.value === 'string' ? operation.value.trim() : null;
  if (!kind || !name || !cssValue) return null;
  return { kind, name, value: cssValue };
}

function providerVariantsFromJson(input: {
  text: string;
  request: QueueRequest;
  targetNodeId: string;
  targetSelector: string;
  existingIds: Set<string>;
}): AiDesignVariant[] {
  const payload = extractJsonPayload(input.text);
  const candidates = Array.isArray((payload as { variants?: unknown[] } | null)?.variants)
    ? (payload as { variants: ProviderVariantCandidate[] }).variants
    : [];
  const now = new Date().toISOString();
  return candidates.slice(0, 3).flatMap((candidate, index) => {
    const operations = Array.isArray(candidate.operations)
      ? candidate.operations.map(providerOperation).filter((operation): operation is AiDesignVariant['operations'][number] => Boolean(operation)).slice(0, 5)
      : [];
    if (operations.length === 0) return [];
    const base = `variant-provider-${slug(input.request.id)}-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (input.existingIds.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    input.existingIds.add(id);
    return [{
      id,
      requestId: input.request.id,
      title: typeof candidate.title === 'string' ? compactText(candidate.title, 56) : `Gateway variant ${index + 1}`,
      summary: typeof candidate.summary === 'string' ? compactText(candidate.summary, 180) : 'Generated through the chat gateway design prompt.',
      targetNodeId: input.targetNodeId,
      targetSelector: typeof candidate.targetSelector === 'string' && candidate.targetSelector.trim()
        ? candidate.targetSelector.trim()
        : input.targetSelector,
      operations,
      status: 'generated' as const,
      source: 'provider' as const,
      sourceApplyAllowed: false,
      approvalRequired: true,
      preservesRuntimeData: true,
      createdAt: now,
    }];
  });
}

function fallbackProviderVariants(input: {
  text: string;
  request: QueueRequest;
  targetNodeId: string;
  targetSelector: string;
  existingIds: Set<string>;
}): AiDesignVariant[] {
  const base = `variant-provider-${slug(input.request.id)}-fallback`;
  let id = base;
  let suffix = 2;
  while (input.existingIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  input.existingIds.add(id);
  return buildAiDesignVariants(input.request, input.existingIds).slice(0, 1).map(variant => ({
    ...variant,
    id,
    title: 'Gateway response needs review',
    summary: compactText(input.text || 'The chat gateway responded without parseable design variant JSON.', 180),
    source: 'provider',
    targetNodeId: input.targetNodeId,
    targetSelector: input.targetSelector,
  }));
}

async function buildProviderDesignVariants(input: {
  context: DesignEditorAdapterContext;
  request: QueueRequest;
  model: EditableDesignModel;
  existingIds: Set<string>;
  workspaceRoot: string;
}): Promise<{ variants: AiDesignVariant[]; note: string }> {
  const targetNodeId = input.request.targetNodeIds?.[0] ?? AGENT_RUNTIME_OBSERVER_APP_ID;
  const targetSelector = input.request.targetOverlaySelectors?.[0]
    ?? nodeSelector(selectedNode(input.model, input.request), targetNodeId);
  const result = await runDesignVariantPrompt({
    context: input.context,
    request: input.request,
    content: designVariantPrompt({
      request: input.request,
      model: input.model,
      workspaceRoot: input.workspaceRoot,
    }),
    workspaceRoot: input.workspaceRoot,
  });
  if (result.status !== 'completed') {
    throw new Error(result.error ?? `Chat gateway design prompt did not complete: ${result.status}`);
  }
  const variants = providerVariantsFromJson({
    text: result.content ?? '',
    request: input.request,
    targetNodeId,
    targetSelector,
    existingIds: input.existingIds,
  });
  if (variants.length > 0) {
    return { variants, note: 'Generated preview variants through chat-gateway provider prompt.' };
  }
  return {
    variants: fallbackProviderVariants({
      text: result.content ?? '',
      request: input.request,
      targetNodeId,
      targetSelector,
      existingIds: input.existingIds,
    }),
    note: 'Chat-gateway provider response was not parseable JSON; stored a review fallback variant.',
  };
}

function updateVariantStatus(
  artifact: AiDesignVariantArtifact,
  input: AiDesignVariantRequestInput,
  status: AiDesignVariant['status'],
) {
  let matched = false;
  const variants = artifact.variants.map(variant => {
    if (variant.requestId !== input.requestId || (input.variantId && variant.id !== input.variantId)) {
      return variant;
    }
    matched = true;
    return { ...variant, status };
  });
  if (!matched) {
    throw new Error(`design variant를 찾을 수 없습니다: ${input.variantId ?? input.requestId}`);
  }
  return {
    ...artifact,
    generatedAt: new Date().toISOString(),
    variants,
  };
}

function taskNodeId(taskId: string, tasks: QueueTask[]): string {
  const task = tasks.find(candidate => candidate.id === taskId);
  if (!task?.targetNodeId) {
    throw new Error(`preview patch를 만들 task를 찾을 수 없습니다: ${taskId}`);
  }
  return task.targetNodeId;
}

function sourceApplyStatus(reviewStatus: PreviewReviewDecision['reviewStatus'], included: boolean, approvalStatus: string): PreviewReviewDecision['sourceApplyStatus'] {
  if (reviewStatus === 'rejected') return 'rejected';
  if (!included) return 'not-selected';
  return approvalStatus === 'approved' ? 'ready-for-apply' : 'planned-pending-approval';
}

function createPreviewDecision({
  approvalStatus,
  included = false,
  nodeId,
  notes,
  patch,
  reviewStatus = 'pending-review',
}: {
  approvalStatus: string;
  included?: boolean;
  nodeId: string;
  notes?: string;
  patch: PreviewPatch;
  reviewStatus?: PreviewReviewDecision['reviewStatus'];
}): PreviewReviewDecision {
  return {
    previewPatchId: patch.id,
    taskId: patch.taskId,
    nodeId,
    targetSelector: patch.targetSelector,
    reviewStatus,
    sourceApplyStatus: sourceApplyStatus(reviewStatus, included, approvalStatus),
    sourcePatchPlanIncluded: included,
    reversible: patch.reversible,
    operationCount: patch.operations.length,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: notes ?? patch.notes ?? 'Queued for preview review through the MCP design editor tool.',
  };
}

function recalculatePreviewReview(
  report: PreviewReviewReport,
  patches: PreviewPatch[],
  sourcePlanAcceptedPreviewPatchIds: string[],
): PreviewReviewReport {
  const patchIds = new Set(patches.map(patch => patch.id));
  const decisions = report.previewDecisions.filter(decision => patchIds.has(decision.previewPatchId));
  const decisionIds = new Set(decisions.map(decision => decision.previewPatchId));
  const acceptedDecisions = decisions.filter(decision => decision.reviewStatus === 'accepted');
  const pendingDecisions = decisions.filter(decision => decision.reviewStatus === 'pending-review');
  const rejectedDecisions = decisions.filter(decision => decision.reviewStatus === 'rejected');
  const sourcePlanIds = new Set(sourcePlanAcceptedPreviewPatchIds);

  return {
    ...report,
    generatedAt: new Date().toISOString(),
    summary: {
      previewCount: patches.length,
      acceptedCount: acceptedDecisions.length,
      pendingCount: pendingDecisions.length,
      rejectedCount: rejectedDecisions.length,
      reversibleCount: patches.filter(patch => patch.reversible).length,
      sourcePlannedCount: decisions.filter(decision => decision.sourcePatchPlanIncluded).length,
      sourceApplyBlockedCount: decisions.filter(decision => decision.sourceApplyStatus === 'planned-pending-approval').length,
    },
    previewDecisions: decisions,
    assertions: {
      allPreviewPatchesReviewed: patches.every(patch => decisionIds.has(patch.id)),
      allAcceptedPreviewsReferenceSourcePlan: acceptedDecisions.every(decision => decision.sourcePatchPlanIncluded),
      allSourcePlanAcceptedPreviewsReviewed: sourcePlanAcceptedPreviewPatchIds.every(previewPatchId => {
        const decision = decisions.find(candidate => candidate.previewPatchId === previewPatchId);
        return decision?.reviewStatus === 'accepted' && sourcePlanIds.has(previewPatchId);
      }),
      allPreviewPatchesReversible: patches.every(patch => patch.reversible),
      sourceApplyRemainsApprovalGated: report.sourceApprovalStatus !== 'approved',
      dynamicDataPreserved: true,
    },
  };
}

function summarizePreview(patches: PreviewPatch[], review: PreviewReviewReport): PreviewSummary {
  return {
    patchCount: patches.length,
    reviewSummary: review.summary,
    patches: patches.map(patch => ({
      id: patch.id,
      taskId: patch.taskId,
      targetSelector: patch.targetSelector,
      operationCount: patch.operations.length,
      reversible: patch.reversible,
      notes: patch.notes,
    })),
    decisions: review.previewDecisions,
    assertions: review.assertions,
  };
}

function artifactPath(runIdValue: string, filename: string): string {
  return `${DESIGN_EDITOR_ARTIFACT_ROOT}/runs/${runIdValue}/${filename}`;
}

function summarizeSourcePlan({
  activeRunId,
  approval,
  includeOperations,
  plan,
  readiness,
  sourceApplyWork,
}: {
  activeRunId: string;
  approval: {
    status?: string;
    approvedModes?: string[];
  };
  includeOperations: boolean;
  plan: SourcePatchPlan;
  readiness: {
    recommendation?: string;
    destructiveApplyAllowed?: boolean;
    destructiveRevertAllowed?: boolean;
  };
  sourceApplyWork: SourceApplyWorkPackets | null;
}): SourcePlanSummary {
  return {
    sourcePlanId: plan.id,
    status: plan.status,
    acceptedPreviewCount: plan.acceptedPreviewPatchIds?.length ?? 0,
    writeScopeCount: plan.writeScopes?.length ?? 0,
    operationCount: plan.cssVariableOperations?.length ?? 0,
    approvalStatus: approval.status,
    approvedModes: approval.approvedModes ?? [],
    readinessRecommendation: readiness.recommendation,
    destructiveApplyAllowed: readiness.destructiveApplyAllowed,
    destructiveRevertAllowed: readiness.destructiveRevertAllowed,
    dynamicDataPolicy: 'preserve-runtime-values',
    sourceApplyWorkPacketCount: sourceApplyWork?.packets?.length ?? 0,
    writeScopes: plan.writeScopes ?? [],
    operations: includeOperations ? plan.cssVariableOperations ?? [] : undefined,
    artifacts: {
      sourcePlan: artifactPath(activeRunId, 'source-patch-plan.json'),
      sourceApproval: artifactPath(activeRunId, 'source-apply-approval.json'),
      approvalReadiness: artifactPath(activeRunId, 'source-approval-readiness-report.json'),
      sourceApplyWorkPackets: artifactPath(activeRunId, 'source-apply-work-packets.json'),
    },
  };
}

function summarizeSourceCandidates(candidates: SourceCandidateExport['candidates']) {
  return {
    total: candidates.length,
    approvalRequired: candidates.filter(candidate => candidate.status === 'approval-required').length,
    blocked: candidates.filter(candidate => candidate.status === 'blocked').length,
  };
}

function candidatePlanAction(candidate: SourceCandidateExport['candidates'][number]): SourceCandidatePlanOperation['planAction'] {
  if (candidate.status === 'blocked') return 'blocked';
  if (
    candidate.sourceAdapter === 'layout-edit'
    || candidate.sourceAdapter === 'text-replace'
    || candidate.sourceAdapter === 'asset-replace'
    || candidate.sourceAdapter === 'icon-replace'
    || candidate.sourceAdapter === 'component-replace'
    || candidate.sourceAdapter === 'structural-preview'
  ) {
    return 'needs-source-mapping';
  }
  if (!candidate.targetFile || !candidate.sourceAdapter) return 'needs-source-mapping';
  return 'propose-source-operation';
}

function summarizeSourceCandidatePlan(
  operations: SourceCandidatePlanOperation[],
  acceptedPreviewPatchIds: string[],
) {
  const writeScopes = [...new Set(operations.map(operation => operation.targetFile).filter((value): value is string => Boolean(value)))];
  return {
    writeScopes,
    summary: {
      candidateCount: operations.length,
      operationCount: operations.length,
      approvalRequired: operations.filter(operation => operation.approvalRequired).length,
      blocked: operations.filter(operation => operation.status === 'blocked').length,
      writeScopeCount: writeScopes.length,
      acceptedPreviewCount: acceptedPreviewPatchIds.length,
    },
  };
}

function sourceCandidateWorkOperation(operation: SourceCandidatePlanOperation): SourceCandidateWorkPacket['sourceOperations'][number] | null {
  if (!operation.value || !operation.targetFile) return null;
  if (operation.planAction === 'propose-source-operation' && operation.property?.startsWith('--')) {
    return {
      variable: operation.property,
      value: operation.value,
      targetFile: operation.targetFile,
      tokenPath: operation.tokenPath,
    };
  }

  if (
    operation.nodeId === 'module-priority-table'
    && operation.targetSelector === "[data-component='module-table-grid']"
    && operation.operationKind === 'inline-style'
    && operation.property === 'min-width'
  ) {
    return {
      variable: '--module-table-min-width',
      value: operation.value,
      targetFile: operation.targetFile,
      tokenPath: operation.tokenPath,
    };
  }

  return null;
}

function sourceCandidateWorkSourceAdapter(operation: SourceCandidatePlanOperation): string {
  if (operation.sourceAdapter) return operation.sourceAdapter;
  if (
    operation.nodeId === 'module-priority-table'
    && operation.targetSelector === "[data-component='module-table-grid']"
    && operation.property === 'min-width'
  ) {
    return 'module-priority-table-css';
  }
  return 'unmapped-source-candidate';
}

function sourceCandidateWorkBucket(operation: SourceCandidatePlanOperation): 'mapped' | 'blocked' {
  return sourceCandidateWorkOperation(operation) ? 'mapped' : 'blocked';
}

function sourceCandidateWorkMappingNote(operation: SourceCandidatePlanOperation): string {
  if (
    operation.nodeId === 'module-priority-table'
    && operation.targetSelector === "[data-component='module-table-grid']"
    && operation.operationKind === 'inline-style'
    && operation.property === 'min-width'
  ) {
    return 'Source-structure review maps inline min-width preview to --module-table-min-width in tools/agent-runtime-observer/src/styles.css.';
  }
  if (operation.sourceAdapter === 'layout-edit') {
    return `Layout edit candidate records strategy=${operation.editStrategy ?? 'unknown'}${operation.layoutContextSummary ? ` (${operation.layoutContextSummary})` : ''}; it requires a responsive source contract before executable source work is generated.`;
  }
  if (operation.sourceAdapter === 'text-replace') {
    return 'Text replacement candidate remains source-mapping blocked until the coordinator proves the selected text is static copy rather than runtime data.';
  }
  if (operation.sourceAdapter === 'asset-replace') {
    return 'Asset replacement candidate remains source-mapping blocked until image ownership, import path, and runtime data safety are mapped.';
  }
  if (operation.sourceAdapter === 'icon-replace') {
    return 'Icon replacement candidate remains source-mapping blocked until icon ownership, import path, and component contract safety are mapped.';
  }
  if (operation.sourceAdapter === 'component-replace') {
    return 'Component replacement candidate remains source-mapping blocked until a component registry and compatible prop contract are mapped.';
  }
  if (operation.sourceAdapter === 'structural-preview') {
    return 'Structural preview candidate records visibility/delete intent only; it requires structural source mapping before source work is generated.';
  }
  if (operation.planAction === 'propose-source-operation') {
    if (operation.sourceAdapter === 'token-reference') {
      return `Token reference candidate maps ${operation.tokenPath ?? 'the selected token'} to ${operation.property ?? 'the target style'} after source approval.`;
    }
    return 'Candidate already exposes a source operation through a declared source adapter.';
  }
  if (
    operation.nodeId === 'module-priority-table'
    && operation.targetSelector === "[data-component='module-table-grid']"
    && operation.operationKind === 'inline-style'
    && operation.property === 'width'
  ) {
    return 'Inline width preview remains blocked because persisting a fixed table width would bypass the responsive --module-table-min-width contract.';
  }
  return {
    'inline-style': 'Inline style candidate still requires source-structure mapping before it can become executable source work.',
    'class-toggle': 'Class toggle candidate still requires structural review before source work can be generated.',
    'attribute': 'Attribute candidate still requires structural review before source work can be generated.',
    'attribute-toggle': 'Attribute candidate still requires structural review before source work can be generated.',
    'text-content': 'Text content candidate still requires runtime-data-safe source mapping before source work can be generated.',
    'css-variable': 'CSS variable candidate could not be resolved to a safe source operation.',
  }[operation.operationKind] ?? 'Candidate still requires source-structure mapping before source work can be generated.';
}

function sourceCandidateWorkStatus({
  approvedForApply,
  hasBlockedMapping,
  sourceOperationCount,
}: {
  approvedForApply: boolean;
  hasBlockedMapping: boolean;
  sourceOperationCount: number;
}): SourceCandidateWorkPacket['status'] {
  if (hasBlockedMapping) return 'blocked-source-mapping';
  if (sourceOperationCount === 0) return 'blocked-no-source-operations';
  if (!approvedForApply) return 'blocked-pending-approval';
  return 'ready-for-approval';
}

function summarizeSourceCandidateWorkPackets(packets: SourceCandidateWorkPacket[]) {
  return {
    packetCount: packets.length,
    readyForApproval: packets.filter(packet => packet.status === 'ready-for-approval').length,
    blockedSourceMapping: packets.filter(packet => packet.status === 'blocked-source-mapping').length,
    blockedPendingApproval: packets.filter(packet => packet.status === 'blocked-pending-approval').length,
    sourceOperationCount: packets.reduce((total, packet) => total + packet.sourceOperations.length, 0),
  };
}

function excludedMergeReason(packet: SourceCandidateWorkPacket): string {
  if (packet.status === 'blocked-source-mapping') {
    return 'Packet is excluded because at least one candidate still requires source-structure mapping review.';
  }
  if (packet.status === 'blocked-pending-approval') {
    return 'Packet is excluded because source approval does not allow the requested mode yet.';
  }
  if (packet.status === 'blocked-no-source-operations') {
    return 'Packet is excluded because it has no executable source operations.';
  }
  return `Packet is excluded because status ${packet.status} is not merge-ready.`;
}

function summarizeSourceCandidateMergeProposal(
  mergePackets: SourceCandidateMergeProposalExport['mergePackets'],
  excludedPackets: SourceCandidateMergeProposalExport['excludedPackets'],
) {
  const targetWriteScopes = new Set(mergePackets.flatMap(packet => packet.writeScopes));
  return {
    readyPacketCount: mergePackets.length,
    excludedPacketCount: excludedPackets.length,
    sourceOperationCount: mergePackets.reduce((total, packet) => total + packet.sourceOperations.length, 0),
    targetWriteScopeCount: targetWriteScopes.size,
  };
}

function sourceCandidateMergeApproved(
  proposal: SourceCandidateMergeProposalExport,
  approval: SourceCandidateMergeApproval,
): boolean {
  return approval.status === 'approved'
    && approval.sourceCandidateMergeProposalId === proposal.id
    && proposal.mergePackets.every(packet => approval.approvedMergePacketIds.includes(packet.sourceCandidateWorkPacketId));
}

function sourceCandidateMergeApplyStatus(
  proposal: SourceCandidateMergeProposalExport,
  approval: SourceCandidateMergeApproval,
): SourceCandidateMergeApplyReport['status'] {
  return sourceCandidateMergeApproved(proposal, approval)
    && proposal.mergePackets.length > 0
    && proposal.assertions.onlyReadyPacketsProposed
    ? 'pass'
    : 'blocked';
}

function statusCount(checks: Array<{ status?: string }>, status: string): number {
  return checks.filter(check => check.status === status).length;
}

function summarizeValidationState({
  activeRunId,
  completion,
  nextActions,
  runManifest,
  schemaValidation,
  scoreDelta,
  validation,
  visualAudit,
}: {
  activeRunId: string;
  completion: Record<string, unknown> | null;
  nextActions: Record<string, unknown> | null;
  runManifest: Record<string, unknown> | null;
  schemaValidation: {
    assertions?: {
      allValidationsPassed?: boolean;
    };
    summary?: {
      artifactCount?: number;
      failedCount?: number;
    };
  } | null;
  scoreDelta: Record<string, unknown> | null;
  validation: {
    status?: string;
    checks?: Array<{
      id: string;
      status: string;
      evidence?: string;
    }>;
  };
  visualAudit: Record<string, unknown> | null;
}): ValidationRunState {
  const checks = validation.checks ?? [];
  return {
    validationStatus: validation.status,
    checkCount: checks.length,
    passedCheckCount: statusCount(checks, 'pass'),
    blockedCheckCount: statusCount(checks, 'blocked'),
    failedCheckCount: statusCount(checks, 'fail'),
    checks,
    schemaValidationStatus: schemaValidation?.assertions?.allValidationsPassed ? 'pass' : 'fail',
    schemaArtifactCount: schemaValidation?.summary?.artifactCount,
    schemaFailedCount: schemaValidation?.summary?.failedCount,
    runManifestStatus: typeof runManifest?.status === 'string' ? runManifest.status : undefined,
    completionStatus: typeof completion?.status === 'string' ? completion.status : undefined,
    nextActionStatus: typeof nextActions?.status === 'string' ? nextActions.status : undefined,
    visualAuditStatus: typeof visualAudit?.status === 'string' ? visualAudit.status : undefined,
    scoreDeltaStatus: typeof scoreDelta?.status === 'string' ? scoreDelta.status : undefined,
    artifacts: {
      validation: artifactPath(activeRunId, 'validation-result.json'),
      schemaValidation: artifactPath(activeRunId, 'schema-validation-report.json'),
      runManifest: artifactPath(activeRunId, 'run-manifest.json'),
      completion: artifactPath(activeRunId, 'plan-completion-audit.json'),
      nextActions: artifactPath(activeRunId, 'next-action-report.json'),
      visualAudit: artifactPath(activeRunId, 'visual-audit-run.json'),
      scoreDelta: artifactPath(activeRunId, 'score-delta-comparison.json'),
    },
  };
}

function createTasksForRequests(requests: QueueRequest[], nodes: EditableNode[]): QueueTask[] {
  return requests.flatMap(request => (
    (request.targetNodeIds ?? [])
      .map(nodeId => nodes.find(node => node.id === nodeId))
      .filter((node): node is EditableNode => Boolean(node))
      .map(node => {
        const selectedPropertyIds = (request.targetPropertyIds ?? []).length > 0
          ? (node.editableProperties ?? [])
            .filter(property => request.targetPropertyIds?.includes(property.id))
            .map(property => property.id)
          : (node.editableProperties ?? []).map(property => property.id);
        const selectedProperties = (node.editableProperties ?? []).filter(property => selectedPropertyIds.includes(property.id));
        const writeScope = writeScopesForNode(node);
        const parallelSafety = parallelSafetyForScopes(writeScope);
        return {
          schemaVersion: 'design-edit-task/v1',
          id: `task-${request.id}-${node.id}`,
          requestId: request.id,
          taskKind: taskKindForProperties(selectedProperties),
          targetNodeId: node.id,
          targetPropertyIds: selectedPropertyIds,
          targetOverlayIds: request.targetOverlayIds ?? [],
          targetOverlaySelectors: request.targetOverlaySelectors ?? [],
          status: request.status === 'previewing' ? 'preview-ready' : 'queued',
          writeScope,
          parallelSafety,
          inputs: [
            'resources/plan/design/editor-model/design-edit-request.schema.json',
            'resources/plan/design/editor-model/design-edit-task.schema.json',
            'resources/plan/design/pilots/agent-runtime-observer/preview-adapter-map.md',
          ],
          expectedOutputs: [
            (request.targetOverlayIds ?? []).length > 0 ? 'group edit task for selected overlay targets' : 'decomposed design edit task',
            'preview-ready component control',
            'bounded source patch plan candidate',
          ],
        };
      })
  ));
}

function createBatchesForTasks(tasks: QueueTask[]) {
  if (tasks.length === 0) return [];

  const serialTasks = tasks.filter(task => task.parallelSafety === 'serial-required');
  const parallelTasks = tasks.filter(task => task.parallelSafety === 'parallel-safe');
  const batches: NonNullable<QueueSnapshot['snapshot']>['batches'] = [];

  if (serialTasks.length > 0) {
    batches.push({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-serial-preview',
      batchKind: 'serial',
      taskIds: serialTasks.map(task => task.id),
      status: serialTasks.every(task => task.status === 'preview-ready') ? 'preview-ready' : 'planned',
      conflictReasons: [
        'Tasks touch shared preview infrastructure, source patch planning, or the shared application stylesheet.',
      ],
      validationRequired: true,
    });
  }

  if (parallelTasks.length > 0) {
    batches.push({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-parallel-preview',
      batchKind: 'parallel-safe',
      taskIds: parallelTasks.map(task => task.id),
      status: parallelTasks.every(task => task.status === 'preview-ready') ? 'preview-ready' : 'planned',
      conflictReasons: [],
      validationRequired: true,
    });
  }

  return batches;
}

function assertQueueTargets(input: EnqueueDesignRequestInput, nodes: EditableNode[]) {
  if (input.requestText.trim().length === 0) {
    throw new Error('requestText는 비어 있을 수 없습니다.');
  }
  if (input.targetNodeIds.length === 0) {
    throw new Error('targetNodeIds는 최소 1개 이상이어야 합니다.');
  }

  const nodeMap = new Map(nodes.map(node => [node.id, node]));
  const missingNodes = input.targetNodeIds.filter(nodeId => !nodeMap.has(nodeId));
  if (missingNodes.length > 0) {
    throw new Error(`알 수 없는 design node입니다: ${missingNodes.join(', ')}`);
  }

  const propertyIds = input.targetPropertyIds ?? [];
  if (propertyIds.length === 0) return;

  const validPropertyIds = new Set(
    input.targetNodeIds.flatMap(nodeId => nodeMap.get(nodeId)?.editableProperties?.map(property => property.id) ?? []),
  );
  const missingProperties = propertyIds.filter(propertyId => !validPropertyIds.has(propertyId));
  if (missingProperties.length > 0) {
    throw new Error(`대상 node에서 찾을 수 없는 editable property입니다: ${missingProperties.join(', ')}`);
  }
}

function visibleControlGroups(nodes: EditableNode[]): VisibleControlGroup[] {
  return nodes.map(node => {
    const properties = (node.editableProperties ?? []).map(property => ({
      id: property.id,
      label: property.label ?? property.id,
      category: property.category ?? propertyCategory(property.id),
      controlType: controlType(property),
      valueType: property.valueType,
      description: property.description,
      diagnosticsHidden: true,
    }));

    return {
      nodeId: node.id,
      label: node.label ?? node.componentName ?? node.id,
      controlCount: properties.length,
      categories: [...new Set(properties.map(property => property.category))],
      controls: properties,
    };
  });
}

function summarizeQueue(queue: QueueSnapshot, packets: SourceApplyWorkPackets | null): QueueSummary {
  const requests = queue.snapshot?.requests ?? [];
  const tasks = queue.snapshot?.tasks ?? [];
  const batches = queue.snapshot?.batches ?? [];
  const sourcePackets = packets?.packets ?? [];

  return {
    requestCount: requests.length,
    taskCount: tasks.length,
    batchCount: batches.length,
    sourcePacketCount: sourcePackets.length,
    approvalStatus: packets?.approvalStatus,
    requests: requests.map(request => ({
      id: request.id,
      status: request.status,
      text: request.requestText,
      targetNodeIds: request.targetNodeIds ?? [],
      targetPropertyIds: request.targetPropertyIds ?? [],
      targetOverlayIds: request.targetOverlayIds ?? [],
      notes: request.notes,
    })),
    tasks: tasks.map(task => ({
      id: task.id,
      requestId: task.requestId,
      status: task.status,
      targetNodeId: task.targetNodeId,
      targetPropertyIds: task.targetPropertyIds ?? [],
      targetOverlayIds: task.targetOverlayIds ?? [],
      targetOverlaySelectors: task.targetOverlaySelectors ?? [],
      writeScope: task.writeScope ?? [],
      parallelSafety: task.parallelSafety,
    })),
    batches: batches.map(batch => ({
      id: batch.id,
      status: batch.status,
      mode: batch.mode,
      batchKind: batch.batchKind,
      taskIds: batch.taskIds ?? [],
      reason: batch.reason,
      conflictReasons: batch.conflictReasons ?? [],
      validationRequired: batch.validationRequired,
    })),
    sourcePackets: sourcePackets.map(packet => ({
      id: packet.id,
      taskId: packet.taskId,
      status: packet.status,
      targetNodeId: packet.targetNodeId,
      targetPropertyIds: packet.targetPropertyIds ?? [],
      sourceOperationCount: packet.sourceOperations?.length ?? 0,
    })),
    assertions: queue.assertions ?? {},
  };
}

function createBatchPlan(queue: QueueSummary, input: PlanBatchInput = {}): BatchPlanSummary {
  const requestedIds = input.requestIds ?? queue.requests.map(request => request.id);
  const requestedIdSet = new Set(requestedIds);
  const requestedRequests = queue.requests.filter(request => requestedIdSet.has(request.id));
  const liveSyncEvidenceCount = requestedRequests.filter(request => request.notes?.toLowerCase().includes('live-sync')).length;
  const tasks = queue.tasks.filter(task => task.requestId && requestedIdSet.has(task.requestId));
  const taskIds = new Set(tasks.map(task => task.id));
  const batches = queue.batches
    .map(batch => ({
      ...batch,
      taskIds: batch.taskIds.filter(taskId => taskIds.has(taskId)),
    }))
    .filter(batch => batch.taskIds.length > 0);
  const scopeMap = new Map<string, {
    requestIds: Set<string>;
    taskIds: Set<string>;
  }>();

  for (const task of tasks) {
    for (const scope of task.writeScope) {
      const entry = scopeMap.get(scope) ?? {
        requestIds: new Set<string>(),
        taskIds: new Set<string>(),
      };
      entry.taskIds.add(task.id);
      if (task.requestId) entry.requestIds.add(task.requestId);
      scopeMap.set(scope, entry);
    }
  }

  const conflictMatrix: BatchConflict[] = [...scopeMap.entries()]
    .map(([writeScope, entry]) => ({
      writeScope,
      taskIds: [...entry.taskIds],
      requestIds: [...entry.requestIds],
      conflict: entry.taskIds.size > 1,
    }))
    .sort((left, right) => Number(right.conflict) - Number(left.conflict) || right.taskIds.length - left.taskIds.length || left.writeScope.localeCompare(right.writeScope));

  return {
    requestIds: requestedIds,
    taskCount: tasks.length,
    serialTaskCount: tasks.filter(task => task.parallelSafety === 'serial-required').length,
    parallelTaskCount: tasks.filter(task => task.parallelSafety === 'parallel-safe').length,
    blockedTaskCount: tasks.filter(task => task.parallelSafety === 'blocked').length,
    batchCount: batches.length,
    batches,
    conflictMatrix,
    validationRequired: batches.some(batch => batch.validationRequired),
    sourceApplyAllowed: false,
    notes: [
      'Batch planning is read-only and does not apply source changes.',
      'Tasks sharing write scopes are serialized by the coordinator.',
      'Source apply remains controlled by approval artifacts and explicit apply tooling.',
      liveSyncEvidenceCount > 0
        ? `${liveSyncEvidenceCount} request(s) include live-sync comment evidence for coordinator review.`
        : 'No live-sync comment evidence was attached to the selected queue requests.',
    ],
  };
}

async function workspaceRoot(context: DesignEditorAdapterContext): Promise<string> {
  return resolveDesignEditorWorkspaceRoot(context.ctx, context.workspaceRoot);
}

export const agentRuntimeObserverDesignEditorAdapter: DesignEditorAppAdapter = {
  appId: AGENT_RUNTIME_OBSERVER_APP_ID,
  label: 'Agent Runtime Observer',
  defaultRunId: DEFAULT_DESIGN_EDITOR_RUN_ID,
  artifactRoot: DESIGN_EDITOR_ARTIFACT_ROOT,
  capabilities: [
    'editable-model',
    'visible-control-model',
    'queue-read',
    'queue-write',
    'ai-design-variant-write',
    'batch-plan-read',
    'preview-patch-write',
    'preview-review-write',
    'source-plan-read',
    'validation-read',
    'next-actions-read',
    'source-apply-artifact-read',
    'source-candidate-write',
    'source-candidate-plan-write',
    'source-candidate-work-packet-write',
    'source-candidate-merge-proposal-write',
    'source-candidate-merge-apply-report-write',
  ],

  resolveWorkspaceRoot: workspaceRoot,

  async getAppSummary(context) {
    const root = await workspaceRoot(context);
    const model = await this.getEditableModel(context);
    return {
      appId: this.appId,
      label: this.label,
      runId: runId(context),
      artifactRoot: this.artifactRoot,
      workspaceRoot: root,
      nodeCount: model.nodes?.length ?? 0,
      capabilities: this.capabilities,
    };
  },

  async getEditableModel(context) {
    const root = await workspaceRoot(context);
    return readDesignEditorArtifact<EditableDesignModel>(root, runId(context), 'editable-design-model.json');
  },

  async getVisibleControlGroups(context) {
    const model = await this.getEditableModel(context);
    return visibleControlGroups(model.nodes ?? []);
  },

  async getQueueSummary(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const queue = await readDesignEditorArtifact<QueueSnapshot>(root, activeRunId, 'live-queue-snapshot.json');
    let packets: SourceApplyWorkPackets | null = null;
    try {
      packets = await readDesignEditorArtifact<SourceApplyWorkPackets>(root, activeRunId, 'source-apply-work-packets.json');
    } catch {
      packets = null;
    }
    return summarizeQueue(queue, packets);
  },

  async enqueueRequest(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [model, queue] = await Promise.all([
      this.getEditableModel(context),
      readDesignEditorArtifact<QueueSnapshot>(root, activeRunId, 'live-queue-snapshot.json'),
    ]);
    const nodes = model.nodes ?? [];
    assertQueueTargets(input, nodes);

    const existingRequests = queue.snapshot?.requests ?? [];
    const request = createQueuedRequest(input, createRequestId(input, new Set(existingRequests.map(item => item.id))));
    const requests = [...existingRequests, request];
    const tasks = createTasksForRequests(requests, nodes);
    const batches = createBatchesForTasks(tasks);
    const nextQueue: QueueSnapshot = {
      ...queue,
      generatedAt: new Date().toISOString(),
      snapshot: {
        requests,
        tasks,
        batches,
      },
      assertions: {
        ...(queue.assertions ?? {}),
        mcpQueueWrite: true,
        sourceApplyRemainsApprovalGated: true,
      },
    };

    await writeDesignEditorArtifact(root, activeRunId, 'live-queue-snapshot.json', nextQueue);
    let packets: SourceApplyWorkPackets | null = null;
    try {
      packets = await readDesignEditorArtifact<SourceApplyWorkPackets>(root, activeRunId, 'source-apply-work-packets.json');
    } catch {
      packets = null;
    }
    return summarizeQueue(nextQueue, packets);
  },

  async enqueueAiDesignRequest(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [model, artifact] = await Promise.all([
      this.getEditableModel(context),
      readAiVariantArtifact(root, activeRunId),
    ]);
    assertQueueTargets(input, model.nodes ?? []);
    const request = createQueuedRequest(input, createRequestId(input, new Set(artifact.requests.map(item => item.id))));
    const nextArtifact: AiDesignVariantArtifact = {
      ...artifact,
      generatedAt: new Date().toISOString(),
      requests: [
        ...artifact.requests,
        {
          ...request,
          source: 'tools-design-editor',
          notes: input.selectedTargetLabel
            ? `${request.notes} Selected target: ${input.selectedTargetLabel}.`
            : request.notes,
        },
      ],
    };
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async generateDesignVariants(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [artifact, model] = await Promise.all([
      readAiVariantArtifact(root, activeRunId),
      this.getEditableModel(context),
    ]);
    const request = artifact.requests.find(candidate => candidate.id === input.requestId);
    if (!request) {
      throw new Error(`variant를 생성할 design request를 찾을 수 없습니다: ${input.requestId}`);
    }
    const existingIds = new Set(artifact.variants.map(variant => variant.id));
    const existingForRequest = artifact.variants.filter(variant => variant.requestId === input.requestId);
    const generated = existingForRequest.length
      ? { variants: existingForRequest, note: 'Existing provider variants were reused for this design request.' }
      : await buildProviderDesignVariants({
        context,
        request,
        model,
        existingIds,
        workspaceRoot: root,
      });
    const nextVariants = existingForRequest.length
      ? artifact.variants
      : [...artifact.variants, ...generated.variants];
    const nextArtifact: AiDesignVariantArtifact = {
      ...artifact,
      generatedAt: new Date().toISOString(),
      variants: nextVariants,
      notes: [
        ...artifact.notes,
        input.notes ?? 'Generated immediately from the selected design prompt.',
        generated.note,
      ],
    };
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async previewDesignVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextArtifact = updateVariantStatus(await readAiVariantArtifact(root, activeRunId), input, 'previewed');
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async acceptDesignVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextArtifact = updateVariantStatus(await readAiVariantArtifact(root, activeRunId), input, 'accepted');
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async discardDesignVariant(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextArtifact = updateVariantStatus(await readAiVariantArtifact(root, activeRunId), input, 'discarded');
    await writeDesignEditorArtifact(root, activeRunId, AI_VARIANTS_ARTIFACT, nextArtifact);
    return summarizeAiVariants(nextArtifact);
  },

  async planBatch(context, input = {}) {
    const queue = await this.getQueueSummary(context);
    const requestedIds = input.requestIds ?? queue.requests.map(request => request.id);
    const knownRequestIds = new Set(queue.requests.map(request => request.id));
    const missingRequestIds = requestedIds.filter(requestId => !knownRequestIds.has(requestId));
    if (missingRequestIds.length > 0) {
      throw new Error(`batch planning 대상 request를 찾을 수 없습니다: ${missingRequestIds.join(', ')}`);
    }
    return createBatchPlan(queue, {
      requestIds: requestedIds,
    });
  },

  async getPreviewSummary(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [patches, review] = await Promise.all([
      readDesignEditorArtifact<PreviewPatch[]>(root, activeRunId, 'preview-patches.json'),
      readDesignEditorArtifact<PreviewReviewReport>(root, activeRunId, 'preview-review-report.json'),
    ]);
    return summarizePreview(patches, review);
  },

  async createPreviewPatch(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    if (input.operations.length === 0) {
      throw new Error('preview patch operation은 최소 1개 이상이어야 합니다.');
    }

    const [patches, review, sourcePlan, editTasks, queue] = await Promise.all([
      readDesignEditorArtifact<PreviewPatch[]>(root, activeRunId, 'preview-patches.json'),
      readDesignEditorArtifact<PreviewReviewReport>(root, activeRunId, 'preview-review-report.json'),
      readDesignEditorArtifact<{ acceptedPreviewPatchIds?: string[] }>(root, activeRunId, 'source-patch-plan.json'),
      readDesignEditorArtifact<QueueTask[]>(root, activeRunId, 'edit-tasks.json'),
      readDesignEditorArtifact<QueueSnapshot>(root, activeRunId, 'live-queue-snapshot.json'),
    ]);
    const allTasks = [...editTasks, ...(queue.snapshot?.tasks ?? [])];
    const nodeId = taskNodeId(input.taskId, allTasks);
    const patch: PreviewPatch = {
      schemaVersion: 'preview-patch/v1',
      id: createPreviewPatchId(input, new Set(patches.map(item => item.id))),
      taskId: input.taskId,
      targetSelector: input.targetSelector,
      operations: input.operations,
      reversible: true,
      notes: input.notes ?? 'Created through MCP preview patch tooling. Runtime data remains live.',
    };
    const nextPatches = [...patches, patch];
    const nextReview = recalculatePreviewReview({
      ...review,
      previewDecisions: [
        ...review.previewDecisions,
        createPreviewDecision({
          approvalStatus: review.sourceApprovalStatus,
          nodeId,
          patch,
        }),
      ],
    }, nextPatches, sourcePlan.acceptedPreviewPatchIds ?? []);

    await Promise.all([
      writeDesignEditorArtifact(root, activeRunId, 'preview-patches.json', nextPatches),
      writeDesignEditorArtifact(root, activeRunId, 'preview-review-report.json', nextReview),
    ]);

    return summarizePreview(nextPatches, nextReview);
  },

  async reviewPreview(context, input) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [patches, review, sourcePlan] = await Promise.all([
      readDesignEditorArtifact<PreviewPatch[]>(root, activeRunId, 'preview-patches.json'),
      readDesignEditorArtifact<PreviewReviewReport>(root, activeRunId, 'preview-review-report.json'),
      readDesignEditorArtifact<{ acceptedPreviewPatchIds?: string[] }>(root, activeRunId, 'source-patch-plan.json'),
    ]);
    const patch = patches.find(candidate => candidate.id === input.previewPatchId);
    if (!patch) {
      throw new Error(`review할 preview patch를 찾을 수 없습니다: ${input.previewPatchId}`);
    }
    const sourcePlanIds = sourcePlan.acceptedPreviewPatchIds ?? [];
    const included = input.sourcePatchPlanIncluded ?? sourcePlanIds.includes(patch.id);
    if (included && !sourcePlanIds.includes(patch.id)) {
      throw new Error('sourcePatchPlanIncluded=true는 source-patch-plan.json에 이미 포함된 preview patch에만 사용할 수 있습니다.');
    }

    const existingDecision = review.previewDecisions.find(decision => decision.previewPatchId === patch.id);
    if (!existingDecision) {
      throw new Error(`preview review decision을 찾을 수 없습니다: ${patch.id}`);
    }
    const nextDecision: PreviewReviewDecision = {
      ...existingDecision,
      reviewStatus: input.reviewStatus,
      sourcePatchPlanIncluded: input.reviewStatus === 'accepted' ? included : false,
      sourceApplyStatus: sourceApplyStatus(input.reviewStatus, input.reviewStatus === 'accepted' ? included : false, review.sourceApprovalStatus),
      notes: input.notes ?? existingDecision.notes,
    };
    const nextReview = recalculatePreviewReview({
      ...review,
      previewDecisions: review.previewDecisions.map(decision => (
        decision.previewPatchId === patch.id ? nextDecision : decision
      )),
    }, patches, sourcePlanIds);

    await writeDesignEditorArtifact(root, activeRunId, 'preview-review-report.json', nextReview);
    return summarizePreview(patches, nextReview);
  },

  async exportSourceCandidates(context, input: ExportSourceCandidatesInput) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const exportArtifact: SourceCandidateExport = {
      schemaVersion: 'design-editor/source-candidates/v1',
      id: `source-candidates-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceApplyAllowed: false,
      candidates: input.candidates,
      summary: summarizeSourceCandidates(input.candidates),
      notes: [
        input.notes ?? 'Exported from tools/design-editor live preview diagnostics.',
        'This artifact is a source planning candidate only and does not apply source changes.',
        'Destructive apply remains controlled by approval artifacts and explicit source-apply tooling.',
      ],
    };

    await writeDesignEditorArtifact(root, activeRunId, 'source-candidates.json', exportArtifact);
    return exportArtifact;
  },

  async exportSourceCandidatePlan(context, input: ExportSourceCandidatePlanInput) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    let review: PreviewReviewReport | null = null;
    try {
      review = await readDesignEditorArtifact<PreviewReviewReport>(root, activeRunId, 'preview-review-report.json');
    } catch {
      review = null;
    }
    const acceptedPreviewPatchIds = input.acceptedPreviewPatchIds
      ?? review?.previewDecisions
        .filter(decision => decision.reviewStatus === 'accepted')
        .map(decision => decision.previewPatchId)
      ?? [];
    const operations: SourceCandidatePlanOperation[] = input.candidates.map(candidate => ({
      candidateId: candidate.id,
      nodeId: candidate.nodeId,
      targetSelector: candidate.targetSelector,
      operationKind: candidate.operationKind,
      property: candidate.property,
      value: candidate.value,
      targetFile: candidate.targetFile,
      sourceAdapter: candidate.sourceAdapter,
      tokenPath: candidate.tokenPath,
      editStrategy: candidate.editStrategy,
      layoutContextSummary: candidate.layoutContextSummary,
      editPatchIntent: candidate.editPatchIntent,
      guardrailLevel: candidate.guardrailLevel,
      guardrailChecks: candidate.guardrailChecks,
      sourceRisk: candidate.sourceRisk,
      status: candidate.status,
      planAction: candidatePlanAction(candidate),
      approvalRequired: candidate.status === 'approval-required',
      sourceApplyAllowed: false,
      reason: candidate.reason,
    }));
    const { summary, writeScopes } = summarizeSourceCandidatePlan(operations, acceptedPreviewPatchIds);
    const exportArtifact: SourceCandidatePlanExport = {
      schemaVersion: 'design-editor/source-candidate-plan/v1',
      id: `source-candidate-plan-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceApplyAllowed: false,
      acceptedPreviewPatchIds,
      writeScopes,
      operations,
      summary,
      notes: [
        input.notes ?? 'Serialized from live preview source candidates for approval-gated source planning.',
        'This source candidate plan is a draft artifact only and does not mutate source files.',
        'Operations with planAction=needs-source-mapping require coordinator/source-structure review before they can become source-patch-plan operations.',
        'Destructive source apply remains unavailable from ordinary design controls.',
      ],
    };

    await writeDesignEditorArtifact(root, activeRunId, 'source-candidate-plan.json', exportArtifact);
    return exportArtifact;
  },

  async exportSourceCandidateWorkPackets(context, input: ExportSourceCandidateWorkPacketsInput = {}) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [candidatePlan, sourceApproval, sourcePatchPlan] = await Promise.all([
      readDesignEditorArtifact<SourceCandidatePlanExport>(root, activeRunId, 'source-candidate-plan.json'),
      readDesignEditorArtifact<{ id: string; status?: string; approvedModes?: string[] }>(root, activeRunId, 'source-apply-approval.json'),
      readDesignEditorArtifact<SourcePatchPlan>(root, activeRunId, 'source-patch-plan.json'),
    ]);
    const approvedForApply = sourceApproval.status === 'approved' && (sourceApproval.approvedModes ?? []).includes('apply');
    const operationsByPacket = new Map<string, SourceCandidatePlanOperation[]>();
    for (const operation of candidatePlan.operations) {
      const packetKey = [
        operation.nodeId,
        sourceCandidateWorkBucket(operation),
        sourceCandidateWorkSourceAdapter(operation),
      ].join(':');
      const existing = operationsByPacket.get(packetKey) ?? [];
      existing.push(operation);
      operationsByPacket.set(packetKey, existing);
    }
    const packets: SourceCandidateWorkPacket[] = [...operationsByPacket.entries()].map(([packetKey, operations]) => {
      const [nodeId, bucket, adapterKey = 'unmapped-source-candidate'] = packetKey.split(':');
      const hasBlockedMapping = bucket === 'blocked';
      const sourceOperations = hasBlockedMapping ? [] : operations
        .map(sourceCandidateWorkOperation)
        .filter((operation): operation is NonNullable<ReturnType<typeof sourceCandidateWorkOperation>> => Boolean(operation));
      const writeScopes = [...new Set(operations.map(operation => operation.targetFile).filter((value): value is string => Boolean(value)))];
      const firstOperation = operations[0];

      return {
        schemaVersion: 'design-editor/source-candidate-work-packet/v1',
        id: `source-candidate-work-${slug(nodeId)}-${bucket}-${slug(adapterKey)}`,
        sourceCandidatePlanId: candidatePlan.id,
        sourceApprovalId: sourceApproval.id,
        status: sourceCandidateWorkStatus({
          approvedForApply,
          hasBlockedMapping,
          sourceOperationCount: sourceOperations.length,
        }),
        targetNodeId: nodeId,
        candidateOperationIds: operations.map(operation => operation.candidateId),
        writeScopes,
        sourceAdapter: firstOperation ? sourceCandidateWorkSourceAdapter(firstOperation) : 'unmapped-source-candidate',
        requiredApprovalModes: ['apply'],
        sourceApplyAllowed: false,
        sourceOperations,
        validationGates: [...new Set([
          ...(sourcePatchPlan.validationGates ?? []),
          ...operations.flatMap(operation => operation.guardrailChecks),
        ])],
        dynamicDataPolicy: 'preserve-runtime-values',
        notes: [
          hasBlockedMapping
            ? 'At least one source candidate operation still requires source-structure mapping review.'
            : 'Promoted from source-candidate-plan.json into a bounded work packet draft.',
          ...operations.map(sourceCandidateWorkMappingNote),
          'This packet draft does not write source files.',
          'Runtime values, metric values, event text, chart points, workspace data, and alert counts remain excluded.',
        ],
      };
    });
    const summary = summarizeSourceCandidateWorkPackets(packets);
    const exportArtifact: SourceCandidateWorkPacketExport = {
      schemaVersion: 'design-editor/source-candidate-work-packets/v1',
      id: `source-candidate-work-packets-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceCandidatePlanId: candidatePlan.id,
      sourceApprovalId: sourceApproval.id,
      approvalStatus: sourceApproval.status ?? 'unknown',
      sourceApplyAllowed: false,
      packets,
      assertions: {
        allPacketsReferenceCandidatePlan: packets.every(packet => packet.sourceCandidatePlanId === candidatePlan.id),
        allPacketsReferenceApproval: packets.every(packet => packet.sourceApprovalId === sourceApproval.id),
        allPacketsPreserveDynamicData: packets.every(packet => packet.dynamicDataPolicy === 'preserve-runtime-values'),
        unsafeMappingsRemainBlocked: packets.every(packet => (
          packet.sourceAdapter !== 'unmapped-source-candidate' || packet.status !== 'ready-for-approval'
        )),
        sourceApplyRemainsApprovalGated: true,
      },
      summary,
      notes: [
        input.notes ?? 'Exported from source-candidate-plan.json as a post-approval work packet draft.',
        'This artifact is separate from source-apply-work-packets.json and does not overwrite queue-promoted source work.',
        'Declared CSS-variable operations and source-structure-reviewed inline min-width candidates can produce sourceOperations.',
        'Unsafe inline width candidates remain blocked until a responsive source contract is approved.',
      ],
    };

    await writeDesignEditorArtifact(root, activeRunId, 'source-candidate-work-packets.json', exportArtifact);
    return exportArtifact;
  },

  async exportSourceCandidateMergeProposal(context, input: ExportSourceCandidateMergeProposalInput = {}) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [candidateWorkPackets, sourceApplyWorkPackets, sourceApproval] = await Promise.all([
      readDesignEditorArtifact<SourceCandidateWorkPacketExport>(root, activeRunId, 'source-candidate-work-packets.json'),
      readDesignEditorArtifact<{ id?: string }>(root, activeRunId, 'source-apply-work-packets.json'),
      readDesignEditorArtifact<{ id: string }>(root, activeRunId, 'source-apply-approval.json'),
    ]);
    const mergeReadyPackets = candidateWorkPackets.packets.filter(packet => packet.status === 'ready-for-approval');
    const excludedSourcePackets = candidateWorkPackets.packets.filter(packet => packet.status !== 'ready-for-approval');
    const mergePackets: SourceCandidateMergeProposalExport['mergePackets'] = mergeReadyPackets.map(packet => ({
      sourceCandidateWorkPacketId: packet.id,
      targetNodeId: packet.targetNodeId,
      sourceAdapter: packet.sourceAdapter,
      writeScopes: packet.writeScopes,
      sourceOperations: packet.sourceOperations,
      requiredApprovalModes: packet.requiredApprovalModes,
      dynamicDataPolicy: packet.dynamicDataPolicy,
    }));
    const excludedPackets: SourceCandidateMergeProposalExport['excludedPackets'] = excludedSourcePackets.map(packet => ({
      sourceCandidateWorkPacketId: packet.id,
      targetNodeId: packet.targetNodeId,
      status: packet.status,
      candidateOperationIds: packet.candidateOperationIds,
      reason: excludedMergeReason(packet),
    }));
    const summary = summarizeSourceCandidateMergeProposal(mergePackets, excludedPackets);
    const proposal: SourceCandidateMergeProposalExport = {
      schemaVersion: 'design-editor/source-candidate-merge-proposal/v1',
      id: `source-candidate-merge-proposal-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceCandidateWorkPacketsId: candidateWorkPackets.id,
      sourceApplyWorkPacketsId: sourceApplyWorkPackets.id ?? 'source-apply-work-packets.json',
      sourceApprovalId: sourceApproval.id,
      proposalStatus: mergePackets.length > 0 ? 'draft' : 'blocked',
      sourceApplyAllowed: false,
      writesSource: false,
      mergePackets,
      excludedPackets,
      summary,
      assertions: {
        proposalDoesNotWriteSource: true,
        proposalDoesNotMutateSourceApplyWorkPackets: true,
        onlyReadyPacketsProposed: mergePackets.every(packet => packet.sourceOperations.length > 0),
        blockedPacketsExcluded: excludedPackets.every(packet => packet.status !== 'ready-for-approval'),
        allProposedPacketsPreserveDynamicData: mergePackets.every(packet => packet.dynamicDataPolicy === 'preserve-runtime-values'),
        sourceApplyRemainsApprovalGated: true,
      },
      notes: [
        input.notes ?? 'Prepared merge proposal from source-candidate-work-packets.json without mutating source-apply-work-packets.json.',
        'Only ready-for-approval candidate work packets are included in mergePackets.',
        'Blocked fixed-width candidates remain excluded from executable source work.',
        'A coordinator must explicitly approve and apply a future merge before bounded source apply work can change.',
      ],
    };

    await writeDesignEditorArtifact(root, activeRunId, 'source-candidate-merge-proposal.json', proposal);
    return proposal;
  },

  async exportSourceCandidateMergeApplyReport(context, input: ExportSourceCandidateMergeApplyReportInput = {}) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [proposal, approval] = await Promise.all([
      readDesignEditorArtifact<SourceCandidateMergeProposalExport>(root, activeRunId, 'source-candidate-merge-proposal.json'),
      readDesignEditorArtifact<SourceCandidateMergeApproval>(root, activeRunId, 'source-candidate-merge-approval.json'),
    ]);
    const approvedForMerge = sourceCandidateMergeApproved(proposal, approval);
    const proposedPackets: SourceCandidateMergeApplyReport['proposedPackets'] = proposal.mergePackets.map(packet => ({
      sourceCandidateWorkPacketId: packet.sourceCandidateWorkPacketId,
      proposedSourceApplyPacketId: `source-apply-candidate-${slug(packet.sourceCandidateWorkPacketId)}`,
      targetNodeId: packet.targetNodeId,
      writeScopes: packet.writeScopes,
      sourceAdapter: packet.sourceAdapter,
      sourceOperations: packet.sourceOperations,
      operationCount: packet.sourceOperations.length,
    }));
    const report: SourceCandidateMergeApplyReport = {
      schemaVersion: 'design-editor/source-candidate-merge-apply-report/v1',
      id: `source-candidate-merge-apply-report-${activeRunId}`,
      appId: AGENT_RUNTIME_OBSERVER_APP_ID,
      runId: activeRunId,
      generatedAt: new Date().toISOString(),
      sourceCandidateMergeProposalId: proposal.id,
      sourceCandidateWorkPacketsId: proposal.sourceCandidateWorkPacketsId,
      sourceApplyWorkPacketsId: proposal.sourceApplyWorkPacketsId,
      sourceApprovalId: proposal.sourceApprovalId,
      mode: 'dry-run',
      status: sourceCandidateMergeApplyStatus(proposal, approval),
      writeTarget: artifactPath(activeRunId, 'source-apply-work-packets.json'),
      sourceApplyAllowed: false,
      writesSource: false,
      wouldMutateSourceApplyWorkPackets: approvedForMerge && proposedPackets.length > 0,
      wroteSourceApplyWorkPackets: false,
      mergePacketCount: proposedPackets.length,
      excludedPacketCount: proposal.excludedPackets.length,
      sourceOperationCount: proposedPackets.reduce((total, packet) => total + packet.operationCount, 0),
      proposedPackets,
      excludedPackets: proposal.excludedPackets,
      assertions: {
        referencesMergeProposal: true,
        dryRunDoesNotMutateSourceApplyWorkPackets: true,
        dryRunDoesNotWriteSource: true,
        onlyReadyPacketsBecomeProposedPackets: proposedPackets.every(packet => packet.sourceOperations.length > 0),
        blockedPacketsRemainExcluded: proposal.excludedPackets.every(packet => packet.status !== 'ready-for-approval'),
        dynamicDataPreserved: proposal.mergePackets.every(packet => packet.dynamicDataPolicy === 'preserve-runtime-values'),
        explicitCoordinatorApplyStillRequired: true,
      },
      notes: [
        input.notes ?? (
          approvedForMerge
            ? 'Dry-run merge apply report generated from an approved source candidate merge proposal.'
            : 'Merge is blocked because source-candidate-merge-approval.json is not approved for merge.'
        ),
        'This report does not mutate source-apply-work-packets.json.',
        'This report does not write source files.',
        'A future coordinator-approved apply step must explicitly confirm artifact mutation before merge packets become bounded source apply work.',
      ],
    };

    await writeDesignEditorArtifact(root, activeRunId, 'source-candidate-merge-apply-report.json', report);
    return report;
  },

  async getSourcePlanSummary(context, input = {}) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const [plan, approval, readiness] = await Promise.all([
      readDesignEditorArtifact<SourcePatchPlan>(root, activeRunId, 'source-patch-plan.json'),
      readDesignEditorArtifact<{ status?: string; approvedModes?: string[] }>(root, activeRunId, 'source-apply-approval.json'),
      readDesignEditorArtifact<{
        recommendation?: string;
        destructiveApplyAllowed?: boolean;
        destructiveRevertAllowed?: boolean;
      }>(root, activeRunId, 'source-approval-readiness-report.json'),
    ]);
    let sourceApplyWork: SourceApplyWorkPackets | null = null;
    try {
      sourceApplyWork = await readDesignEditorArtifact<SourceApplyWorkPackets>(root, activeRunId, 'source-apply-work-packets.json');
    } catch {
      sourceApplyWork = null;
    }
    return summarizeSourcePlan({
      activeRunId,
      approval,
      includeOperations: Boolean(input.includeOperations),
      plan,
      readiness,
      sourceApplyWork,
    });
  },

  async getValidationState(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const validation = await readDesignEditorArtifact<{
      status?: string;
      checks?: Array<{
        id: string;
        status: string;
        evidence?: string;
      }>;
    }>(root, activeRunId, 'validation-result.json');
    const readOptional = async <T,>(filename: string): Promise<T | null> => {
      try {
        return await readDesignEditorArtifact<T>(root, activeRunId, filename);
      } catch {
        return null;
      }
    };
    const [schemaValidation, runManifest, completion, nextActions, visualAudit, scoreDelta] = await Promise.all([
      readOptional<{
        assertions?: {
          allValidationsPassed?: boolean;
        };
        summary?: {
          artifactCount?: number;
          failedCount?: number;
        };
      }>('schema-validation-report.json'),
      readOptional<Record<string, unknown>>('run-manifest.json'),
      readOptional<Record<string, unknown>>('plan-completion-audit.json'),
      readOptional<Record<string, unknown>>('next-action-report.json'),
      readOptional<Record<string, unknown>>('visual-audit-run.json'),
      readOptional<Record<string, unknown>>('score-delta-comparison.json'),
    ]);

    return summarizeValidationState({
      activeRunId,
      completion,
      nextActions,
      runManifest,
      schemaValidation,
      scoreDelta,
      validation,
      visualAudit,
    });
  },

  async getNextActionState(context) {
    const root = await workspaceRoot(context);
    const activeRunId = runId(context);
    const nextActions = await readDesignEditorArtifact<Record<string, unknown>>(root, activeRunId, 'next-action-report.json');
    const completion = await readDesignEditorArtifact<Record<string, unknown>>(root, activeRunId, 'plan-completion-audit.json');
    const postApproval = await readDesignEditorArtifact<Record<string, unknown>>(root, activeRunId, 'post-approval-execution-plan.json');
    return {
      nextActions,
      completion,
      postApproval,
    };
  },
};
