import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import {
  DEFAULT_DESIGN_EDITOR_RUN_ID,
  DESIGN_EDITOR_ARTIFACT_ROOT,
} from '../design-editor/app-adapter.js';
import {
  getDesignEditorAdapter,
  listDesignEditorAdapters,
} from '../design-editor/adapter-registry.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

const defaultAppId = 'agent-runtime-observer';

const appSchema = {
  appId: z.string().optional().default(defaultAppId),
  runId: z.string().optional().default(DEFAULT_DESIGN_EDITOR_RUN_ID),
  workspaceRoot: z.string().optional(),
};

const enqueueRequestSchema = {
  ...appSchema,
  requestText: z.string().min(1),
  targetNodeIds: z.array(z.string().min(1)).min(1),
  targetPropertyIds: z.array(z.string().min(1)).optional().default([]),
  targetOverlayIds: z.array(z.string().min(1)).optional().default([]),
  targetOverlaySelectors: z.array(z.string().min(1)).optional().default([]),
  notes: z.string().optional(),
};

const enqueueAiDesignRequestSchema = {
  ...enqueueRequestSchema,
  selectedTargetLabel: z.string().optional(),
};

const aiDesignVariantRequestSchema = {
  ...appSchema,
  requestId: z.string().min(1),
  variantId: z.string().optional(),
  notes: z.string().optional(),
};

const planBatchSchema = {
  ...appSchema,
  requestIds: z.array(z.string().min(1)).optional(),
};

const previewOperationSchema = z.object({
  kind: z.enum(['css-variable', 'class-toggle', 'inline-style', 'attribute', 'text-content']),
  name: z.string().min(1),
  value: z.string(),
});

const createPreviewPatchSchema = {
  ...appSchema,
  taskId: z.string().min(1),
  targetSelector: z.string().min(1),
  operations: z.array(previewOperationSchema).min(1),
  notes: z.string().optional(),
};

const reviewPreviewSchema = {
  ...appSchema,
  previewPatchId: z.string().min(1),
  reviewStatus: z.enum(['accepted', 'pending-review', 'rejected']),
  sourcePatchPlanIncluded: z.boolean().optional(),
  notes: z.string().optional(),
};

const exportSourcePlanSchema = {
  ...appSchema,
  includeOperations: z.boolean().optional().default(false),
};

const sourceCandidateSchema = z.object({
  id: z.string().min(1),
  nodeId: z.string().min(1),
  targetSelector: z.string(),
  operationKind: z.string().min(1),
  property: z.string().optional(),
  value: z.string().optional(),
  targetFile: z.string().optional(),
  sourceAdapter: z.string().optional(),
  tokenPath: z.string().optional(),
  editStrategy: z.string().optional(),
  layoutContextSummary: z.string().optional(),
  editPatchIntent: z.object({
    schemaVersion: z.literal('design-editor/edit-operation-source-intent/v1'),
    candidateId: z.string().min(1),
    family: z.enum(['css-layout', 'jsx-text', 'jsx-asset', 'jsx-icon', 'jsx-component', 'jsx-structure', 'preview-only']),
    strategy: z.string().optional(),
    targetFile: z.string().optional(),
    targetSelector: z.string(),
    exactPatchRequired: z.literal(true),
    sourceApplyAllowed: z.literal(false),
    writesSource: z.literal(false),
    requiredApproval: z.enum(['responsive-source-contract', 'coordinator-structural-review', 'runtime-data-review']),
    sourcePatchBoundary: z.string().min(1),
  }).optional(),
  guardrailLevel: z.enum(['safe-css-variable', 'token-reference', 'responsive-layout-review', 'structural-review', 'blocked']),
  guardrailChecks: z.array(z.string().min(1)),
  sourceRisk: z.enum(['low', 'medium', 'high']),
  status: z.enum(['candidate', 'blocked', 'approval-required']),
  sourceApplyAllowed: z.literal(false),
  reason: z.string().min(1),
});

const exportSourceCandidatesSchema = {
  ...appSchema,
  candidates: z.array(sourceCandidateSchema),
  notes: z.string().optional(),
};

const exportSourceCandidatePlanSchema = {
  ...appSchema,
  candidates: z.array(sourceCandidateSchema),
  acceptedPreviewPatchIds: z.array(z.string().min(1)).optional(),
  notes: z.string().optional(),
};

const exportSourceCandidateWorkPacketsSchema = {
  ...appSchema,
  notes: z.string().optional(),
};

const exportSourceCandidateMergeProposalSchema = {
  ...appSchema,
  notes: z.string().optional(),
};

const exportSourceCandidateMergeApplyReportSchema = {
  ...appSchema,
  notes: z.string().optional(),
};

const validateRunSchema = {
  ...appSchema,
  mode: z.enum(['read-artifacts']).optional().default('read-artifacts'),
};

function adapterContext(ctx: RuntimeContext, input: {
  workspaceRoot?: string;
  runId?: string;
}) {
  return {
    ctx,
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
  };
}

export function registerDesignEditorTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'designEditor.discoverApps',
    {
      title: 'Discover design editor apps',
      description: 'Lists design-editor-capable application adapters available from the current workspace artifacts.',
      inputSchema: {
        workspaceRoot: z.string().optional(),
      },
    },
    async input => {
      try {
        const apps = await Promise.all(
          listDesignEditorAdapters().map(adapter => adapter.getAppSummary(adapterContext(ctx, input))),
        );

        return toolResult({
          ok: true,
          summary: `사용 가능한 design editor app adapter ${apps.length}개를 찾았습니다.`,
          data: {
            apps,
          },
          nextActions: ['designEditor.getEditableModel', 'designEditor.getQueue', 'designEditor.planBatch', 'designEditor.getPreview', 'designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getEditableModel',
    {
      title: 'Get design editor editable model',
      description: 'Returns editable design nodes and primary visible design controls for an app adapter run.',
      inputSchema: {
        ...appSchema,
        includeDiagnostics: z.boolean().optional().default(false),
      },
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        const context = adapterContext(ctx, input);
        const [workspaceRoot, model, visibleControlGroups] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getEditableModel(context),
          adapter.getVisibleControlGroups(context),
        ]);
        const nodes = model.nodes ?? [];

        return toolResult({
          ok: true,
          summary: `${nodes.length}개의 editable design node를 조회했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            schemaVersion: model.schemaVersion,
            surfaceId: model.surfaceId,
            generatedAt: model.generatedAt,
            nodeCount: nodes.length,
            visibleControlGroups,
            diagnostics: input.includeDiagnostics
              ? {
                  nodes,
                  sourceArtifact: `${adapter.artifactRoot}/runs/${input.runId}/editable-design-model.json`,
                }
              : undefined,
          },
          nextActions: ['designEditor.getQueue', 'designEditor.planBatch', 'designEditor.getPreview', 'designEditor.enqueueRequest', 'designEditor.createPreviewPatch', 'designEditor.exportSourcePlan', 'designEditor.validateRun'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getQueue',
    {
      title: 'Get design editor queue',
      description: 'Returns queued design requests, tasks, batches, and source apply packet summaries for an app adapter run.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        const context = adapterContext(ctx, input);
        const [workspaceRoot, queue] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getQueueSummary(context),
        ]);

        return toolResult({
          ok: true,
          summary: `${queue.requestCount}개 queue request를 조회했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            queue,
            sourceArtifacts: {
              queue: `${adapter.artifactRoot}/runs/${input.runId}/live-queue-snapshot.json`,
              sourceApplyWorkPackets: queue.sourcePacketCount > 0
                ? `${adapter.artifactRoot}/runs/${input.runId}/source-apply-work-packets.json`
                : null,
            },
          },
          nextActions: ['designEditor.planBatch', 'designEditor.enqueueRequest', 'designEditor.getPreview', 'designEditor.exportSourcePlan', 'designEditor.getNextActions', 'designEditor.getEditableModel'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.planBatch',
    {
      title: 'Plan design editor batch',
      description: 'Returns a read-only batch plan and write-scope conflict matrix for queued design requests.',
      inputSchema: planBatchSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.planBatch) {
          throw new Error(`${adapter.appId} adapter는 batch planning을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, batchPlan] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.planBatch(context, {
            requestIds: input.requestIds,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `${batchPlan.taskCount}개 task를 ${batchPlan.batchCount}개 batch로 계획했습니다. serial=${batchPlan.serialTaskCount}, parallel=${batchPlan.parallelTaskCount}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            batchPlan,
            sourceApply: {
              applied: false,
              allowed: batchPlan.sourceApplyAllowed,
            },
          },
          nextActions: ['designEditor.createPreviewPatch', 'designEditor.exportSourcePlan', 'designEditor.validateRun'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getPreview',
    {
      title: 'Get design editor preview state',
      description: 'Returns reversible preview patches and preview review decisions for an app adapter run.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getPreviewSummary) {
          throw new Error(`${adapter.appId} adapter는 preview summary를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, preview] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getPreviewSummary(context),
        ]);

        return toolResult({
          ok: true,
          summary: `${preview.patchCount}개 preview patch와 ${preview.decisions.length}개 review decision을 조회했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            preview,
            sourceArtifacts: {
              previewPatches: `${adapter.artifactRoot}/runs/${input.runId}/preview-patches.json`,
              previewReview: `${adapter.artifactRoot}/runs/${input.runId}/preview-review-report.json`,
            },
          },
          nextActions: ['designEditor.createPreviewPatch', 'designEditor.reviewPreview', 'designEditor.exportSourcePlan', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.enqueueRequest',
    {
      title: 'Enqueue design editor request',
      description: 'Adds a design edit request to the app adapter queue artifact and recalculates tasks and batches without applying source changes.',
      inputSchema: enqueueRequestSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.enqueueRequest) {
          throw new Error(`${adapter.appId} adapter는 queue write를 지원하지 않습니다.`);
        }

        const context = adapterContext(ctx, input);
        const [workspaceRoot, queue] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.enqueueRequest(context, {
            requestText: input.requestText,
            targetNodeIds: input.targetNodeIds,
            targetPropertyIds: input.targetPropertyIds,
            targetOverlayIds: input.targetOverlayIds,
            targetOverlaySelectors: input.targetOverlaySelectors,
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `design edit request를 queue에 추가했습니다. 현재 ${queue.requestCount}개 request, ${queue.taskCount}개 task, ${queue.batchCount}개 batch가 있습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            queue,
            sourceArtifacts: {
              queue: `${adapter.artifactRoot}/runs/${input.runId}/live-queue-snapshot.json`,
            },
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.getQueue', 'designEditor.planBatch', 'designEditor.createPreviewPatch', 'designEditor.exportSourcePlan', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.enqueueAiDesignRequest',
    {
      title: 'Enqueue AI design editor request',
      description: 'Adds a selected-component AI design request to the design editor artifact without applying source changes.',
      inputSchema: enqueueAiDesignRequestSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.enqueueAiDesignRequest) {
          throw new Error(`${adapter.appId} adapter는 AI design request를 지원하지 않습니다.`);
        }

        const context = adapterContext(ctx, input);
        const [workspaceRoot, aiDesign] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.enqueueAiDesignRequest(context, {
            requestText: input.requestText,
            targetNodeIds: input.targetNodeIds,
            targetPropertyIds: input.targetPropertyIds,
            targetOverlayIds: input.targetOverlayIds,
            targetOverlaySelectors: input.targetOverlaySelectors,
            selectedTargetLabel: input.selectedTargetLabel,
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `AI design request를 추가했습니다. 현재 ${aiDesign.requestCount}개 request와 ${aiDesign.variantCount}개 variant가 있습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            aiDesign,
            sourceArtifacts: {
              variants: `${adapter.artifactRoot}/runs/${input.runId}/ai-design-variants.json`,
            },
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.generateDesignVariants', 'designEditor.getQueue', 'designEditor.getEditableModel'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.generateDesignVariants',
    {
      title: 'Generate design variants',
      description: 'Generates artifact-backed design variants for an AI design request while preserving runtime data.',
      inputSchema: aiDesignVariantRequestSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.generateDesignVariants) {
          throw new Error(`${adapter.appId} adapter는 design variant 생성을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, aiDesign] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.generateDesignVariants(context, {
            requestId: input.requestId,
            variantId: input.variantId,
            notes: input.notes,
          }),
        ]);
        return toolResult({
          ok: true,
          summary: `${aiDesign.variantCount}개 design variant를 준비했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            aiDesign,
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.previewDesignVariant', 'designEditor.acceptDesignVariant', 'designEditor.discardDesignVariant'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  for (const variantTool of [
    {
      name: 'designEditor.previewDesignVariant',
      title: 'Preview design variant',
      description: 'Marks a design variant as previewed so the UI can apply its reversible live preview operations.',
      method: 'previewDesignVariant' as const,
      nextActions: ['designEditor.acceptDesignVariant', 'designEditor.discardDesignVariant'],
    },
    {
      name: 'designEditor.acceptDesignVariant',
      title: 'Accept design variant',
      description: 'Marks a design variant as accepted for later source planning. No source file is modified.',
      method: 'acceptDesignVariant' as const,
      nextActions: ['designEditor.exportSourcePlan', 'designEditor.getNextActions'],
    },
    {
      name: 'designEditor.discardDesignVariant',
      title: 'Discard design variant',
      description: 'Marks a design variant as discarded. No source file is modified.',
      method: 'discardDesignVariant' as const,
      nextActions: ['designEditor.generateDesignVariants'],
    },
  ]) {
    server.registerTool(
      variantTool.name,
      {
        title: variantTool.title,
        description: variantTool.description,
        inputSchema: aiDesignVariantRequestSchema,
      },
      async input => {
        try {
          const adapter = getDesignEditorAdapter(input.appId);
          const action = adapter[variantTool.method];
          if (!action) {
            throw new Error(`${adapter.appId} adapter는 ${variantTool.name}을 지원하지 않습니다.`);
          }
          const context = adapterContext(ctx, input);
          const [workspaceRoot, aiDesign] = await Promise.all([
            adapter.resolveWorkspaceRoot(context),
            action.call(adapter, context, {
              requestId: input.requestId,
              variantId: input.variantId,
              notes: input.notes,
            }),
          ]);
          return toolResult({
            ok: true,
            summary: `${variantTool.title} 작업을 기록했습니다.`,
            data: {
              appId: adapter.appId,
              runId: input.runId,
              workspaceRoot,
              aiDesign,
              sourceApply: {
                applied: false,
                approvalRequired: true,
              },
            },
            nextActions: variantTool.nextActions,
          });
        } catch (error) {
          return toolError(summarizeError(error));
        }
      },
    );
  }

  server.registerTool(
    'designEditor.createPreviewPatch',
    {
      title: 'Create design editor preview patch',
      description: 'Appends a reversible preview patch and pending review decision without changing source files.',
      inputSchema: createPreviewPatchSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.createPreviewPatch) {
          throw new Error(`${adapter.appId} adapter는 preview patch 생성을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, preview] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.createPreviewPatch(context, {
            taskId: input.taskId,
            targetSelector: input.targetSelector,
            operations: input.operations,
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `preview patch를 생성했습니다. 현재 ${preview.patchCount}개 patch, pending ${preview.reviewSummary.pendingCount}개입니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            preview,
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              previewPatches: `${adapter.artifactRoot}/runs/${input.runId}/preview-patches.json`,
              previewReview: `${adapter.artifactRoot}/runs/${input.runId}/preview-review-report.json`,
            },
          },
          nextActions: ['designEditor.reviewPreview', 'designEditor.getPreview', 'designEditor.exportSourcePlan', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.reviewPreview',
    {
      title: 'Review design editor preview',
      description: 'Updates a preview review decision without applying source changes.',
      inputSchema: reviewPreviewSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.reviewPreview) {
          throw new Error(`${adapter.appId} adapter는 preview review 갱신을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, preview] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.reviewPreview(context, {
            previewPatchId: input.previewPatchId,
            reviewStatus: input.reviewStatus,
            sourcePatchPlanIncluded: input.sourcePatchPlanIncluded,
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `preview review를 '${input.reviewStatus}' 상태로 갱신했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            preview,
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              previewReview: `${adapter.artifactRoot}/runs/${input.runId}/preview-review-report.json`,
            },
          },
          nextActions: ['designEditor.getPreview', 'designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.exportSourceCandidates',
    {
      title: 'Export design editor source candidates',
      description: 'Writes preview-to-source candidate diagnostics for a design editor run without applying source changes.',
      inputSchema: exportSourceCandidatesSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidates) {
          throw new Error(`${adapter.appId} adapter는 source candidate export를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, sourceCandidates] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.exportSourceCandidates(context, {
            candidates: input.candidates,
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `${sourceCandidates.candidates.length}개 source candidate를 artifact로 저장했습니다. source apply는 수행하지 않았습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourceCandidates,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              sourceCandidates: `${adapter.artifactRoot}/runs/${input.runId}/source-candidates.json`,
            },
          },
          nextActions: ['designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.exportSourceCandidatePlan',
    {
      title: 'Export design editor source candidate plan',
      description: 'Serializes accepted preview decisions and preview-to-source candidates into a source-plan draft artifact without applying source changes.',
      inputSchema: exportSourceCandidatePlanSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidatePlan) {
          throw new Error(`${adapter.appId} adapter는 source candidate plan export를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, sourceCandidatePlan] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.exportSourceCandidatePlan(context, {
            candidates: input.candidates,
            acceptedPreviewPatchIds: input.acceptedPreviewPatchIds,
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `${sourceCandidatePlan.operations.length}개 source candidate operation을 source plan draft artifact로 저장했습니다. source apply는 수행하지 않았습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourceCandidatePlan,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              sourceCandidatePlan: `${adapter.artifactRoot}/runs/${input.runId}/source-candidate-plan.json`,
            },
          },
          nextActions: ['designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.exportSourceCandidateWorkPackets',
    {
      title: 'Export design editor source candidate work packets',
      description: 'Promotes source-candidate-plan operations into approval-gated source work packet drafts without applying or overwriting source changes.',
      inputSchema: exportSourceCandidateWorkPacketsSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidateWorkPackets) {
          throw new Error(`${adapter.appId} adapter는 source candidate work packet export를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, sourceCandidateWorkPackets] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.exportSourceCandidateWorkPackets(context, {
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `${sourceCandidateWorkPackets.packets.length}개 source candidate work packet draft를 저장했습니다. source apply는 수행하지 않았습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourceCandidateWorkPackets,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              sourceCandidateWorkPackets: `${adapter.artifactRoot}/runs/${input.runId}/source-candidate-work-packets.json`,
            },
          },
          nextActions: ['designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.exportSourceCandidateMergeProposal',
    {
      title: 'Export design editor source candidate merge proposal',
      description: 'Writes a non-mutating proposal that would merge ready source candidate work packets while excluding blocked packets.',
      inputSchema: exportSourceCandidateMergeProposalSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidateMergeProposal) {
          throw new Error(`${adapter.appId} adapter는 source candidate merge proposal export를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, sourceCandidateMergeProposal] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.exportSourceCandidateMergeProposal(context, {
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `${sourceCandidateMergeProposal.mergePackets.length}개 ready packet merge proposal을 저장했습니다. source apply는 수행하지 않았습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourceCandidateMergeProposal,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              sourceCandidateMergeProposal: `${adapter.artifactRoot}/runs/${input.runId}/source-candidate-merge-proposal.json`,
            },
          },
          nextActions: ['designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.exportSourceCandidateMergeApplyReport',
    {
      title: 'Export design editor source candidate merge apply report',
      description: 'Writes a dry-run report for applying a source candidate merge proposal without mutating source-apply-work-packets or source files.',
      inputSchema: exportSourceCandidateMergeApplyReportSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidateMergeApplyReport) {
          throw new Error(`${adapter.appId} adapter는 source candidate merge apply report export를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, sourceCandidateMergeApplyReport] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.exportSourceCandidateMergeApplyReport(context, {
            notes: input.notes,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `source candidate merge dry-run report를 저장했습니다. proposed=${sourceCandidateMergeApplyReport.mergePacketCount}, wrote=${sourceCandidateMergeApplyReport.wroteSourceApplyWorkPackets}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourceCandidateMergeApplyReport,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
            sourceArtifacts: {
              sourceCandidateMergeApplyReport: `${adapter.artifactRoot}/runs/${input.runId}/source-candidate-merge-apply-report.json`,
            },
          },
          nextActions: ['designEditor.exportSourcePlan', 'designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.exportSourcePlan',
    {
      title: 'Export design editor source plan',
      description: 'Reads the bounded source patch plan, approval, and readiness artifacts without applying source changes.',
      inputSchema: exportSourcePlanSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getSourcePlanSummary) {
          throw new Error(`${adapter.appId} adapter는 source plan 조회를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, sourcePlan] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getSourcePlanSummary(context, {
            includeOperations: input.includeOperations,
          }),
        ]);

        return toolResult({
          ok: true,
          summary: `source plan '${sourcePlan.sourcePlanId}'를 조회했습니다. ${sourcePlan.operationCount}개 operation, approval=${sourcePlan.approvalStatus ?? 'unknown'}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourcePlan,
            sourceApply: {
              applied: false,
              approvalStatus: sourcePlan.approvalStatus,
              destructiveApplyAllowed: sourcePlan.destructiveApplyAllowed,
              destructiveRevertAllowed: sourcePlan.destructiveRevertAllowed,
            },
          },
          nextActions: ['designEditor.validateRun', 'designEditor.getNextActions'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.validateRun',
    {
      title: 'Validate design editor run',
      description: 'Reads validation, schema validation, run manifest, visual audit, and score delta artifacts for a design editor run.',
      inputSchema: validateRunSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getValidationState) {
          throw new Error(`${adapter.appId} adapter는 validation 조회를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, validation] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getValidationState(context),
        ]);

        return toolResult({
          ok: validation.validationStatus === 'pass' && validation.schemaFailedCount === 0,
          summary: `validation=${validation.validationStatus ?? 'unknown'}, checks=${validation.passedCheckCount}/${validation.checkCount}, schemaFailed=${validation.schemaFailedCount ?? 'unknown'}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            mode: input.mode,
            validation,
          },
          nextActions: ['designEditor.getNextActions', 'designEditor.exportSourcePlan'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getNextActions',
    {
      title: 'Get design editor next actions',
      description: 'Returns current approval, source apply, validation, and completion state for a design editor run.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        const context = adapterContext(ctx, input);
        const [workspaceRoot, nextActionState] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getNextActionState(context),
        ]);

        return toolResult({
          ok: true,
          summary: `design editor run '${input.runId}'의 다음 액션 상태를 조회했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            ...nextActionState,
            sourceArtifacts: {
              nextActions: `${DESIGN_EDITOR_ARTIFACT_ROOT}/runs/${input.runId}/next-action-report.json`,
              completion: `${DESIGN_EDITOR_ARTIFACT_ROOT}/runs/${input.runId}/plan-completion-audit.json`,
              postApproval: `${DESIGN_EDITOR_ARTIFACT_ROOT}/runs/${input.runId}/post-approval-execution-plan.json`,
            },
          },
          nextActions: ['designEditor.getQueue', 'designEditor.getEditableModel'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );
}
