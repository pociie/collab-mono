import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import {
  DEFAULT_DESIGN_EDITOR_RUN_ID,
  DESIGN_EDITOR_ARTIFACT_ROOT,
  type DesignEditorAppAdapter,
} from '../design-editor/app-adapter.js';
import type {
  ComponentRecipeVariantCommandResult,
  ComponentRecipeVariantSummary,
} from '../design-editor/component-recipe-contracts.js';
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

const designDiversityAxisSchema = z.enum([
  'visual-metaphor-chart-grammar',
  'information-hierarchy-density',
  'layout-composition',
  'color-mood-material',
  'interaction-motion',
  'accessibility-legibility',
  'target-data-compatibility',
  'implementation-feasibility',
]);

const designPromptTargetSnapshotSchema = z.object({
  nodeId: z.string().min(1),
  selector: z.string().min(1),
  targetId: z.string().min(1).optional(),
  targetKind: z.string().min(1).optional(),
  label: z.string().min(1).optional(),
  propertyIds: z.array(z.string().min(1)),
});

const causalSha256Schema = z
  .string()
  .regex(/^sha256:[a-f0-9]{64}$/u)
  .transform(value => value as `sha256:${string}`);

const designIdeationBriefSchema = z.object({
  schemaVersion: z.literal('design-editor/ideation-brief/v1'),
  request: z.string().min(1),
  targetSnapshot: designPromptTargetSnapshotSchema.optional(),
  preserve: z.array(z.string()),
  change: z.array(z.string()),
  avoid: z.array(z.string()),
  usageContext: z.string().optional(),
  requestedCount: z.number().int().optional(),
  requestedDirections: z.array(z.string()).optional(),
  referenceArtifactIds: z.array(z.string()).optional(),
  followUp: z
    .object({
      mode: z.enum(['more-from-concept', 'more-directions']),
      parentConceptSetId: z.string().min(1),
      parentPlanFingerprint: z.string().min(1),
      parentArtifactRevision: z.number().int().positive(),
      selectedConcept: z
        .discriminatedUnion('kind', [
          z.object({
            kind: z.literal('image-concept'),
            id: z.string().min(1),
            title: z.string().min(1),
            summary: z.string().min(1),
            directionId: z.string().min(1),
            imageReference: z.object({
              artifactRef: z.string().min(1),
              contentHash: causalSha256Schema,
              promptProfileVersion: z.string().min(1),
              promptHash: causalSha256Schema.optional(),
            }),
          }),
          z.object({
            kind: z.enum(['executable', 'recipe']),
            id: z.string().min(1),
            title: z.string().min(1),
            summary: z.string().min(1),
            directionId: z.string().min(1),
          }),
        ])
        .optional(),
      selectedDirection: z.lazy(() => designDirectionPlanSchema).optional(),
      excludedDirectionIds: z.array(z.string().min(1)).max(12),
    })
    .optional(),
});

const designDirectionPlanSchema = z.object({
  id: z.string().min(1),
  family: z.enum(['conservative', 'core', 'divergent', 'experimental']),
  axes: z.array(designDiversityAxisSchema).min(1),
  hypothesis: z.string().min(1),
  promptIntent: z.string().min(1),
  feasibility: z.enum(['executable', 'convertible', 'reference-only']),
  userGoalHypothesis: z.string().min(1).optional(),
  visualGrammarCandidates: z.array(z.string().min(1)).min(1).max(12).optional(),
  preservationContract: z.array(z.string().min(1)).min(1).max(12).optional(),
  risks: z.array(z.string().min(1)).max(12).optional(),
  candidateAllocation: z.number().int().min(1).max(12).optional(),
  whyThisDiffers: z.string().min(1).optional(),
});

const designConceptGenerationPlanSchema = z.object({
  promptProfileVersion: z.string().min(1),
  targetCount: z.number().int().min(4).max(12),
  batchSize: z.number().int().min(1).max(12),
  countReason: z
    .enum([
      'user-requested',
      'low-complexity',
      'default-balanced',
      'high-complexity',
      'broad-exploration',
    ])
    .optional(),
  directionPlanning: z
    .object({
      source: z.enum(['provider', 'deterministic-fallback']),
      promptProfileVersion: z.enum([
        'design-editor/direction-planner/v1',
        'design-editor/direction-planner/v2',
      ]),
      promptHash: causalSha256Schema.optional(),
      providerId: z.string().min(1).optional(),
      modelId: z.string().min(1).optional(),
      fallbackReason: z.string().min(1).optional(),
    })
    .strict()
    .optional(),
  directions: z.array(designDirectionPlanSchema).min(1).max(12),
  imageSpec: z.object({
    purpose: z.literal('work-reference'),
    aspectRatios: z.array(z.string().min(1)).min(1),
    minLongEdge: z.number().int().positive(),
  }),
  imagePromptPlan: z
    .object({
      schemaVersion: z.literal('design-editor/image-prompt-plan/v1'),
      profileVersion: z.literal('design-editor/image-concept-prompt/v3'),
      purpose: z.literal('ui-reference'),
      requestId: z.string().min(1),
      target: designPromptTargetSnapshotSchema.optional(),
      candidates: z
        .array(
          z
            .object({
              candidateId: z.string().min(1),
              directionId: z.string().min(1),
              title: z.string().min(1),
              rationale: z.string().min(1),
              altDescription: z.string().min(1),
              prompt: z.string().min(1),
              promptHash: causalSha256Schema,
              size: z.enum(['1024x1024', '1536x1024', '1024x1536']),
              intendedUsage: z.literal('reference'),
            })
            .strict(),
        )
        .min(4)
        .max(12),
      planHash: causalSha256Schema,
    })
    .strict()
    .optional(),
  budget: z.object({
    maxCandidates: z.number().int().min(4).max(12),
    maxRegenerationRounds: z.literal(1),
  }),
});

const conceptCommandFields = {
  threadId: z.string().min(1).optional(),
  turnId: z.string().min(1).optional(),
  ideationBrief: designIdeationBriefSchema.optional(),
  generationPlan: designConceptGenerationPlanSchema.optional(),
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1).optional(),
  imageOperationId: z
    .string()
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/u)
    .optional(),
  retryImageOperationId: z.string().min(1).optional(),
};

const enqueueAiDesignRequestSchema = {
  ...enqueueRequestSchema,
  selectedTargetLabel: z.string().optional(),
  ...conceptCommandFields,
};

const aiDesignVariantRequestSchema = {
  ...appSchema,
  requestId: z.string().min(1),
  variantId: z.string().optional(),
  notes: z.string().optional(),
  providerProposal: z
    .object({
      schemaVersion: z.literal('design-editor/variant-control-proposal/v1'),
      variants: z
        .array(
          z
            .object({
              directionId: z.string().min(1),
              title: z.string().min(1),
              summary: z.string().min(1),
              controlProposals: z
                .array(
                  z
                    .object({
                      controlId: z.string().min(1),
                      value: z.union([z.string(), z.number().finite()]),
                    })
                    .strict(),
                )
                .min(1)
                .max(12),
            })
            .strict(),
        )
        .min(1)
        .max(12),
    })
    .strict()
    .optional(),
  ...conceptCommandFields,
};

const planDesignDirectionsSchema = {
  ...appSchema,
  brief: designIdeationBriefSchema,
  targetCount: z.number().int().min(4).max(12),
};

const cancelDesignImageGenerationSchema = {
  ...appSchema,
  operationId: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/u),
  reason: z.string().min(1).max(240).optional(),
};

const componentRecipeCommandFields = {
  allowedRecipeIds: z.array(z.string().min(1)).min(1).max(12).optional(),
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
  notes: z.string().optional(),
};

const generateComponentRecipeVariantsSchema = {
  ...appSchema,
  requestId: z.string().min(1),
  ...componentRecipeCommandFields,
};

const convertImageReferenceToRecipeSchema = {
  ...appSchema,
  conceptSetId: z.string().min(1),
  conceptSetRevision: z.number().int().nonnegative(),
  imageConceptId: z.string().min(1),
  imageContentHash: z.string().regex(/^sha256:[a-f0-9]{64}$/u),
  ...componentRecipeCommandFields,
};

const discardComponentRecipeVariantSchema = {
  ...appSchema,
  variantId: z.string().min(1),
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
  notes: z.string().optional(),
};

const selectComponentRecipeVariantSchema = {
  ...discardComponentRecipeVariantSchema,
};

const mapComponentRecipeSourceSchema = {
  ...appSchema,
  variantId: z.string().min(1),
};

const selectDesignDirectionReferenceSchema = {
  ...appSchema,
  conceptSetId: z.string().min(1),
  conceptSetArtifactRevision: z.number().int().positive(),
  imageConceptId: z.string().min(1),
  imageContentHash: z.string().regex(/^sha256:[a-f0-9]{64}$/u),
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
  notes: z.string().optional(),
};

const designConversationAssistantStateSchema = z.enum([
  'completed',
  'failed',
  'cancelled',
  'unavailable',
]);

const commitDesignConversationTurnSchema = {
  ...appSchema,
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
  threadId: z.string().min(1),
  turnId: z.string().min(1),
  userMessage: z
    .object({
      id: z.string().min(1),
      content: z.string().min(1),
      createdAt: z.string().datetime(),
    })
    .strict(),
  assistantMessage: z
    .object({
      id: z.string().min(1),
      content: z.string(),
      createdAt: z.string().datetime(),
    })
    .strict(),
  assistantState: designConversationAssistantStateSchema,
  targetSnapshot: designPromptTargetSnapshotSchema.nullable().optional(),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime(),
  notes: z.string().optional(),
};

const beginDesignConversationTurnSchema = {
  ...appSchema,
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
  threadId: z.string().min(1),
  turnId: z.string().min(1),
  userMessage: z
    .object({
      id: z.string().min(1),
      content: z.string().min(1),
      createdAt: z.string().datetime(),
    })
    .strict(),
  assistantMessageId: z.string().min(1),
  targetSnapshot: designPromptTargetSnapshotSchema.nullable().optional(),
  createdAt: z.string().datetime(),
  notes: z.string().optional(),
};

const finalizeDesignConversationTurnSchema = {
  ...appSchema,
  expectedRevision: z.number().int().nonnegative().optional(),
  expectedTurnRevision: z.number().int().positive(),
  idempotencyKey: z.string().min(1),
  threadId: z.string().min(1),
  turnId: z.string().min(1),
  assistantMessage: z
    .object({
      id: z.string().min(1),
      content: z.string(),
      createdAt: z.string().datetime(),
    })
    .strict(),
  assistantState: designConversationAssistantStateSchema,
  completedAt: z.string().datetime(),
  notes: z.string().optional(),
};

const recoverDesignConversationTurnSchema = {
  ...appSchema,
  expectedRevision: z.number().int().nonnegative().optional(),
  expectedTurnRevision: z.number().int().positive(),
  idempotencyKey: z.string().min(1),
  threadId: z.string().min(1),
  turnId: z.string().min(1),
  recovery: z.enum(['cancel', 'retry']),
  recoveredAt: z.string().datetime(),
  notes: z.string().optional(),
};

const linkDesignConversationVariantSetSchema = {
  ...appSchema,
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
  threadId: z.string().min(1),
  turnId: z.string().min(1),
  conceptSetId: z.string().min(1),
  conceptSetArtifactRevision: z.number().int().positive(),
  planFingerprint: z.string().min(1),
  requestId: z.string().min(1),
  notes: z.string().optional(),
};

const sha256Schema = z
  .string()
  .regex(/^sha256:[a-f0-9]{64}$/u)
  .transform(value => value as `sha256:${string}`);
const componentRecipePropValueSchema = z.union([z.string(), z.number().finite(), z.boolean()]);
const componentRecipePropSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('enum'),
      values: z.array(componentRecipePropValueSchema).min(1),
    })
    .strict(),
  z
    .object({
      kind: z.literal('number'),
      minimum: z.number().finite(),
      maximum: z.number().finite(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('integer'),
      minimum: z.number().finite(),
      maximum: z.number().finite(),
    })
    .strict(),
  z.object({ kind: z.literal('boolean') }).strict(),
]);
const componentRecipeDataBindingSchema = z
  .object({
    id: z.string().min(1),
    schemaVersion: z.string().min(1),
    schemaHash: sha256Schema,
  })
  .strict();
const componentRecipeRegistryEntrySchema = z
  .object({
    recipeId: z.string().min(1),
    title: z.string().min(1),
    description: z.string(),
    recipeRevision: z.number().int().positive(),
    recipeHash: sha256Schema,
    rendererId: z.string().min(1),
    targetNodeId: z.string().min(1),
    targetSelector: z.string().min(1),
    placementCapability: z.string().min(1),
    previewDisposition: z.enum(['reversible-preview', 'proposal-only']),
    dataBinding: componentRecipeDataBindingSchema,
    props: z
      .array(
        z
          .object({
            id: z.string().min(1),
            label: z.string().min(1),
            schema: componentRecipePropSchema,
          })
          .strict(),
      )
      .max(32),
    executableLeafIds: z.array(z.string().min(1)).max(64),
    proposalOnlyLeafIds: z.array(z.string().min(1)).max(64),
  })
  .strict();
const componentRecipeRegistryManifestSchema = z
  .object({
    schemaVersion: z.literal('design-editor/component-recipe-registry-manifest/v1'),
    registryId: z.string().min(1),
    registryVersion: z.string().min(1),
    manifestHash: sha256Schema,
    recipes: z.array(componentRecipeRegistryEntrySchema).min(1).max(32),
  })
  .strict();
const publishComponentRecipeRegistryManifestSchema = {
  ...appSchema,
  manifest: componentRecipeRegistryManifestSchema,
  expectedRevision: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1),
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
  editPatchIntent: z
    .object({
      schemaVersion: z.literal('design-editor/edit-operation-source-intent/v1'),
      candidateId: z.string().min(1),
      family: z.enum([
        'css-layout',
        'jsx-text',
        'jsx-asset',
        'jsx-icon',
        'jsx-component',
        'jsx-structure',
        'preview-only',
      ]),
      strategy: z.string().optional(),
      targetFile: z.string().optional(),
      targetSelector: z.string(),
      exactPatchRequired: z.literal(true),
      sourceApplyAllowed: z.literal(false),
      writesSource: z.literal(false),
      requiredApproval: z.enum([
        'responsive-source-contract',
        'coordinator-structural-review',
        'runtime-data-review',
      ]),
      sourcePatchBoundary: z.string().min(1),
    })
    .optional(),
  componentRecipeApprovalPin: z
    .object({
      schemaVersion: z.literal('design-editor/component-recipe-approval-pin/v1'),
      candidateId: z.string().min(1),
      candidateIdentityHash: sha256Schema,
      writeScopeHash: sha256Schema,
      recipeHash: sha256Schema,
      manifestHash: sha256Schema,
      sourceMappingRevision: z.string().min(1),
    })
    .strict()
    .optional(),
  guardrailLevel: z.enum([
    'safe-css-variable',
    'token-reference',
    'responsive-layout-review',
    'structural-review',
    'blocked',
  ]),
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

function adapterContext(
  ctx: RuntimeContext,
  input: {
    workspaceRoot?: string;
    runId?: string;
  },
) {
  return {
    ctx,
    workspaceRoot: input.workspaceRoot,
    runId: input.runId,
  };
}

function componentRecipeToolResult(input: {
  adapter: DesignEditorAppAdapter;
  input: { runId?: string };
  workspaceRoot: string;
  commandResult: ComponentRecipeVariantCommandResult;
  componentRecipes: ComponentRecipeVariantSummary;
  summary: string;
  nextActions: string[];
}) {
  return toolResult({
    ok: true,
    summary: input.summary,
    data: {
      appId: input.adapter.appId,
      runId: input.input.runId,
      workspaceRoot: input.workspaceRoot,
      commandResult: input.commandResult,
      componentRecipes: input.componentRecipes,
      sourceArtifacts: {
        variants: `${input.adapter.artifactRoot}/runs/${input.input.runId}/component-recipe-variants.json`,
        registry: `${input.adapter.artifactRoot}/runs/${input.input.runId}/component-recipe-registry-manifest.json`,
      },
      sourceApply: {
        applied: false,
        allowed: false,
        approvalRequired: true,
      },
    },
    nextActions: input.nextActions,
  });
}

export function registerDesignEditorTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'designEditor.discoverApps',
    {
      title: 'Discover design editor apps',
      description:
        'Lists design-editor-capable application adapters available from the current workspace artifacts.',
      inputSchema: {
        workspaceRoot: z.string().optional(),
      },
    },
    async input => {
      try {
        const apps = await Promise.all(
          listDesignEditorAdapters().map(adapter =>
            adapter.getAppSummary(adapterContext(ctx, input)),
          ),
        );

        return toolResult({
          ok: true,
          summary: `사용 가능한 design editor app adapter ${apps.length}개를 찾았습니다.`,
          data: {
            apps,
          },
          nextActions: [
            'designEditor.getEditableModel',
            'designEditor.getQueue',
            'designEditor.planBatch',
            'designEditor.getPreview',
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Returns editable design nodes and primary visible design controls for an app adapter run.',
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
          nextActions: [
            'designEditor.getQueue',
            'designEditor.planBatch',
            'designEditor.getPreview',
            'designEditor.enqueueRequest',
            'designEditor.createPreviewPatch',
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
          ],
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
      description:
        'Returns queued design requests, tasks, batches, and source apply packet summaries for an app adapter run.',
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
              sourceApplyWorkPackets:
                queue.sourcePacketCount > 0
                  ? `${adapter.artifactRoot}/runs/${input.runId}/source-apply-work-packets.json`
                  : null,
            },
          },
          nextActions: [
            'designEditor.planBatch',
            'designEditor.enqueueRequest',
            'designEditor.getPreview',
            'designEditor.exportSourcePlan',
            'designEditor.getNextActions',
            'designEditor.getEditableModel',
          ],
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
      description:
        'Returns a read-only batch plan and write-scope conflict matrix for queued design requests.',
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
          nextActions: [
            'designEditor.createPreviewPatch',
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getDesignConversations',
    {
      title: 'Get durable design conversations',
      description:
        'Returns additive design conversation threads, terminal turn states, frozen target snapshots, and variant-set causal references.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getDesignConversations) {
          throw new Error(
            `${adapter.appId} adapter는 design conversation 조회를 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, conversations] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getDesignConversations(context),
        ]);
        return toolResult({
          ok: true,
          summary: `${conversations.threadCount}개 thread, ${conversations.turnCount}개 durable turn을 조회했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conversations,
            sourceArtifacts: {
              conversations: `${adapter.artifactRoot}/runs/${input.runId}/design-conversations.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions: [
            'designEditor.commitDesignConversationTurn',
            'designEditor.getDesignConceptSets',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.beginDesignConversationTurn',
    {
      title: 'Reserve a design conversation turn before provider dispatch',
      description:
        'Durably reserves immutable user and target context before chat-gateway dispatch. Replayed pending turns must not be dispatched again.',
      inputSchema: beginDesignConversationTurnSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.beginDesignConversationTurn || !adapter.getDesignConversations) {
          throw new Error(`${adapter.appId} adapter는 conversation begin을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.beginDesignConversationTurn(context, {
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          threadId: input.threadId,
          turnId: input.turnId,
          userMessage: input.userMessage,
          assistantMessageId: input.assistantMessageId,
          targetSnapshot: input.targetSnapshot,
          createdAt: input.createdAt,
          notes: input.notes,
        });
        const conversations = await adapter.getDesignConversations(context);
        return toolResult({
          ok: true,
          summary: `${input.threadId}/${input.turnId}을 provider dispatch 전에 revision ${commandResult.revision}에 예약했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conversations,
            commandResult,
            sourceArtifacts: {
              conversations: `${adapter.artifactRoot}/runs/${input.runId}/design-conversations.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions: ['designEditor.finalizeDesignConversationTurn'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.finalizeDesignConversationTurn',
    {
      title: 'Finalize a reserved design conversation turn',
      description:
        'Transitions one queued turn to exactly one terminal state. Late or conflicting terminal transitions are rejected.',
      inputSchema: finalizeDesignConversationTurnSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.finalizeDesignConversationTurn || !adapter.getDesignConversations) {
          throw new Error(`${adapter.appId} adapter는 conversation finalize를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.finalizeDesignConversationTurn(context, {
          expectedRevision: input.expectedRevision,
          expectedTurnRevision: input.expectedTurnRevision,
          idempotencyKey: input.idempotencyKey,
          threadId: input.threadId,
          turnId: input.turnId,
          assistantMessage: input.assistantMessage,
          assistantState: input.assistantState,
          completedAt: input.completedAt,
          notes: input.notes,
        });
        const conversations = await adapter.getDesignConversations(context);
        return toolResult({
          ok: true,
          summary: `${input.threadId}/${input.turnId}을 ${input.assistantState} 상태로 확정했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conversations,
            commandResult,
            sourceArtifacts: {
              conversations: `${adapter.artifactRoot}/runs/${input.runId}/design-conversations.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions: [
            'designEditor.getDesignConversations',
            'designEditor.linkDesignConversationVariantSet',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.recoverDesignConversationTurn',
    {
      title: 'Recover an interrupted queued design conversation turn',
      description:
        'User-driven recovery terminalizes one interrupted queued turn before an optional retry creates a new turn. Active or terminal revision drift is rejected.',
      inputSchema: recoverDesignConversationTurnSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.recoverDesignConversationTurn || !adapter.getDesignConversations) {
          throw new Error(`${adapter.appId} adapter는 conversation recovery를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.recoverDesignConversationTurn(context, {
          expectedRevision: input.expectedRevision,
          expectedTurnRevision: input.expectedTurnRevision,
          idempotencyKey: input.idempotencyKey,
          threadId: input.threadId,
          turnId: input.turnId,
          recovery: input.recovery,
          recoveredAt: input.recoveredAt,
          notes: input.notes,
        });
        const conversations = await adapter.getDesignConversations(context);
        return toolResult({
          ok: true,
          summary: `${input.threadId}/${input.turnId} 중단 turn을 ${input.recovery} 복구 상태로 정리했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conversations,
            commandResult,
            sourceArtifacts: {
              conversations: `${adapter.artifactRoot}/runs/${input.runId}/design-conversations.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions:
            input.recovery === 'retry'
              ? ['designEditor.beginDesignConversationTurn']
              : ['designEditor.getDesignConversations'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.commitDesignConversationTurn',
    {
      title: 'Commit a terminal design conversation turn',
      description:
        'Appends one completed, failed, cancelled, or unavailable turn with revision and idempotency guards. It does not create preview or source approval.',
      inputSchema: commitDesignConversationTurnSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.commitDesignConversationTurn || !adapter.getDesignConversations) {
          throw new Error(
            `${adapter.appId} adapter는 design conversation 저장을 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.commitDesignConversationTurn(context, {
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          threadId: input.threadId,
          turnId: input.turnId,
          userMessage: input.userMessage,
          assistantMessage: input.assistantMessage,
          assistantState: input.assistantState,
          targetSnapshot: input.targetSnapshot,
          createdAt: input.createdAt,
          completedAt: input.completedAt,
          notes: input.notes,
        });
        const conversations = await adapter.getDesignConversations(context);
        return toolResult({
          ok: true,
          summary: `${input.threadId}/${input.turnId} terminal turn을 revision ${commandResult.revision}에 저장했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conversations,
            commandResult,
            sourceArtifacts: {
              conversations: `${adapter.artifactRoot}/runs/${input.runId}/design-conversations.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions: [
            'designEditor.getDesignConversations',
            'designEditor.linkDesignConversationVariantSet',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.linkDesignConversationVariantSet',
    {
      title: 'Link a conversation turn to an immutable design concept set',
      description:
        'Adds an exact concept-set revision and plan fingerprint causal reference to an existing turn. Stale or mismatched concept sets are rejected.',
      inputSchema: linkDesignConversationVariantSetSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.linkDesignConversationVariantSet || !adapter.getDesignConversations) {
          throw new Error(
            `${adapter.appId} adapter는 conversation variant-set link를 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.linkDesignConversationVariantSet(context, {
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          threadId: input.threadId,
          turnId: input.turnId,
          conceptSetId: input.conceptSetId,
          conceptSetArtifactRevision: input.conceptSetArtifactRevision,
          planFingerprint: input.planFingerprint,
          requestId: input.requestId,
          notes: input.notes,
        });
        const conversations = await adapter.getDesignConversations(context);
        return toolResult({
          ok: true,
          summary: `${input.turnId}에 ${input.conceptSetId}@${input.conceptSetArtifactRevision} causal reference를 연결했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conversations,
            commandResult,
            sourceArtifacts: {
              conversations: `${adapter.artifactRoot}/runs/${input.runId}/design-conversations.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions: ['designEditor.getDesignConversations', 'designEditor.getDesignConceptSets'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getDesignConceptSets',
    {
      title: 'Get design concept sets',
      description:
        'Returns additive design concept sets and their revision without applying preview or source changes.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getDesignConceptSets) {
          throw new Error(`${adapter.appId} adapter는 design concept 조회를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, conceptSets, aiDesign] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getDesignConceptSets(context),
          adapter.getAiDesignVariants?.(context),
        ]);
        return toolResult({
          ok: true,
          summary: `${conceptSets.setCount}개 design concept set을 조회했습니다. revision=${conceptSets.revision}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            conceptSets,
            aiDesign,
            sourceArtifacts: {
              conceptSets: `${adapter.artifactRoot}/runs/${input.runId}/design-concept-sets.json`,
              imageOperations: `${adapter.artifactRoot}/runs/${input.runId}/image-generation-operations.json`,
            },
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.generateDesignVariants', 'designEditor.getEditableModel'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getDesignDirectionReferences',
    {
      title: 'Get selected design direction references',
      description:
        'Returns durable provider-image direction selections. References are non-executable and never approve or apply source changes.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getDesignDirectionReferences) {
          throw new Error(
            `${adapter.appId} adapter는 direction reference 조회를 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, directionReferences] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getDesignDirectionReferences(context),
        ]);
        return toolResult({
          ok: true,
          summary: `${directionReferences.referenceCount}개 design direction reference를 조회했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            directionReferences,
            sourceArtifacts: {
              directionReferences: `${adapter.artifactRoot}/runs/${input.runId}/design-direction-references.json`,
            },
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.getDesignConceptSets'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.selectDesignDirectionReference',
    {
      title: 'Select provider image as a design direction reference',
      description:
        'Pins one immutable provider image concept by concept-set revision and content hash. Fixture images are rejected; selection is non-executable and source-disabled.',
      inputSchema: selectDesignDirectionReferenceSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.selectDesignDirectionReference || !adapter.getDesignDirectionReferences) {
          throw new Error(
            `${adapter.appId} adapter는 direction reference 선택을 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.selectDesignDirectionReference(context, {
          conceptSetId: input.conceptSetId,
          conceptSetArtifactRevision: input.conceptSetArtifactRevision,
          imageConceptId: input.imageConceptId,
          imageContentHash: input.imageContentHash,
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
        });
        const directionReferences = await adapter.getDesignDirectionReferences(context);
        return toolResult({
          ok: true,
          summary: `${input.imageConceptId}을 작업 참고 방향으로 기록했습니다. 실행 또는 소스 승인은 생성하지 않았습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            commandResult,
            directionReferences,
            sourceArtifacts: {
              directionReferences: `${adapter.artifactRoot}/runs/${input.runId}/design-direction-references.json`,
            },
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
          },
          nextActions: [
            'designEditor.getDesignDirectionReferences',
            'designEditor.convertImageReferenceToRecipe',
          ],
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
      description:
        'Returns reversible preview patches and preview review decisions for an app adapter run.',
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
          nextActions: [
            'designEditor.createPreviewPatch',
            'designEditor.reviewPreview',
            'designEditor.exportSourcePlan',
            'designEditor.getNextActions',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.getComponentRecipeVariants',
    {
      title: 'Get component recipe variants',
      description:
        'Returns durable registry-backed component recipe proposals and registry availability without rendering or changing source.',
      inputSchema: appSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.getComponentRecipeVariants) {
          throw new Error(`${adapter.appId} adapter는 component recipe 조회를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, componentRecipes] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.getComponentRecipeVariants(context),
        ]);
        return toolResult({
          ok: true,
          summary: `${componentRecipes.variantCount}개 component recipe variant를 조회했습니다. revision=${componentRecipes.revision}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            componentRecipes,
            sourceArtifacts: {
              variants: `${adapter.artifactRoot}/runs/${input.runId}/component-recipe-variants.json`,
              registry: `${adapter.artifactRoot}/runs/${input.runId}/component-recipe-registry-manifest.json`,
            },
            sourceApply: { applied: false, allowed: false },
          },
          nextActions:
            componentRecipes.registryAvailability.status === 'available'
              ? [
                  'designEditor.generateComponentRecipeVariants',
                  'designEditor.convertImageReferenceToRecipe',
                ]
              : ['designEditor.getDesignConceptSets'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.publishComponentRecipeRegistryManifest',
    {
      title: 'Publish component recipe registry manifest',
      description:
        'Publishes an exact, hash-verified host registry projection with revision and idempotency guards. It accepts no graph code, renderer code, or source operations.',
      inputSchema: publishComponentRecipeRegistryManifestSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.publishComponentRecipeRegistryManifest) {
          throw new Error(
            `${adapter.appId} adapter는 component recipe registry publication을 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const publicationResult = await adapter.publishComponentRecipeRegistryManifest(context, {
          manifest: input.manifest,
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
        });
        return toolResult({
          ok: true,
          summary: `component recipe registry manifest를 ${publicationResult.status} 상태로 기록했습니다. revision=${publicationResult.revision}.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            publicationResult,
            sourceArtifact: `${adapter.artifactRoot}/runs/${input.runId}/component-recipe-registry-manifest.json`,
            sourceApply: { applied: false, allowed: false },
          },
          nextActions: [
            'designEditor.getComponentRecipeVariants',
            'designEditor.generateComponentRecipeVariants',
          ],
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
      description:
        'Adds a design edit request to the app adapter queue artifact and recalculates tasks and batches without applying source changes.',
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
          nextActions: [
            'designEditor.getQueue',
            'designEditor.planBatch',
            'designEditor.createPreviewPatch',
            'designEditor.exportSourcePlan',
            'designEditor.getNextActions',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.planDesignDirections',
    {
      title: 'Plan structured design directions',
      description:
        'Uses the configured Chat Gateway planning stage to return a schema-validated, bounded, non-overlapping design direction plan without applying source changes.',
      inputSchema: planDesignDirectionsSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.planDesignDirections) {
          throw new Error(
            `${adapter.appId} adapter는 structured direction planning을 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, directionPlanning] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.planDesignDirections(context, {
            brief: input.brief,
            targetCount: input.targetCount,
          }),
        ]);
        return toolResult({
          ok: true,
          summary:
            directionPlanning.status === 'completed'
              ? `${directionPlanning.directions.length}개의 structured design direction을 계획했습니다.`
              : `Structured direction planning을 사용할 수 없어 deterministic fallback이 필요합니다: ${directionPlanning.reason}`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            directionPlanning,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
          },
          nextActions: [
            'designEditor.enqueueAiDesignRequest',
            'designEditor.generateDesignVariants',
          ],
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
      description:
        'Adds a selected-component AI design request to the design editor artifact without applying source changes.',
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
            threadId: input.threadId,
            turnId: input.turnId,
            ideationBrief: input.ideationBrief,
            generationPlan: input.generationPlan,
            expectedRevision: input.expectedRevision,
            idempotencyKey: input.idempotencyKey,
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
            conceptSets: aiDesign.conceptSets,
            commandResult: aiDesign.commandResult,
            sourceArtifacts: {
              variants: `${adapter.artifactRoot}/runs/${input.runId}/ai-design-variants.json`,
              conceptSets: `${adapter.artifactRoot}/runs/${input.runId}/design-concept-sets.json`,
              imageOperations: `${adapter.artifactRoot}/runs/${input.runId}/image-generation-operations.json`,
            },
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: [
            'designEditor.generateDesignVariants',
            'designEditor.getQueue',
            'designEditor.getEditableModel',
          ],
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
      description:
        'Generates artifact-backed design variants for an AI design request while preserving runtime data.',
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
            threadId: input.threadId,
            turnId: input.turnId,
            ideationBrief: input.ideationBrief,
            generationPlan: input.generationPlan,
            expectedRevision: input.expectedRevision,
            idempotencyKey: input.idempotencyKey,
            imageOperationId: input.imageOperationId,
            retryImageOperationId: input.retryImageOperationId,
            providerProposal: input.providerProposal,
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
            conceptSets: aiDesign.conceptSets,
            commandResult: aiDesign.commandResult,
            sourceArtifacts: {
              variants: `${adapter.artifactRoot}/runs/${input.runId}/ai-design-variants.json`,
              conceptSets: `${adapter.artifactRoot}/runs/${input.runId}/design-concept-sets.json`,
            },
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.previewDesignVariant', 'designEditor.discardDesignVariant'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.cancelDesignImageGeneration',
    {
      title: 'Cancel design image generation',
      description:
        'Requests cancellation of one active image generation operation without applying source changes.',
      inputSchema: cancelDesignImageGenerationSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.cancelDesignImageGeneration) {
          throw new Error(`${adapter.appId} adapter는 이미지 생성 취소를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const [workspaceRoot, cancellation] = await Promise.all([
          adapter.resolveWorkspaceRoot(context),
          adapter.cancelDesignImageGeneration(context, {
            operationId: input.operationId,
            reason: input.reason,
          }),
        ]);
        return toolResult({
          ok: true,
          summary:
            cancellation.status === 'requested'
              ? `이미지 생성 작업 ${input.operationId}의 취소를 요청했습니다.`
              : cancellation.status === 'already-terminal'
                ? `이미지 생성 작업 ${input.operationId}은(는) 이미 종료되었습니다.`
                : `이미지 생성 작업 ${input.operationId}의 활성 owner를 찾지 못했습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            cancellation,
            sourceArtifacts: {
              imageOperations: `${adapter.artifactRoot}/runs/${input.runId}/image-generation-operations.json`,
            },
            sourceApply: {
              applied: false,
              approvalRequired: true,
            },
          },
          nextActions: ['designEditor.getDesignConceptSets', 'designEditor.generateDesignVariants'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.generateComponentRecipeVariants',
    {
      title: 'Generate component recipe variants',
      description:
        'Selects only pinned registry recipe IDs and typed props through a strict provider contract, then stores preview proposals without rendering or source writes.',
      inputSchema: generateComponentRecipeVariantsSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.generateComponentRecipeVariants || !adapter.getComponentRecipeVariants) {
          throw new Error(`${adapter.appId} adapter는 component recipe 생성을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.generateComponentRecipeVariants(context, {
          requestId: input.requestId,
          allowedRecipeIds: input.allowedRecipeIds,
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
        });
        const componentRecipes = await adapter.getComponentRecipeVariants(context);
        return componentRecipeToolResult({
          adapter,
          input,
          workspaceRoot,
          commandResult,
          componentRecipes,
          summary: `${commandResult.variants.length}개 registry-backed component recipe variant를 기록했습니다.`,
          nextActions: [
            'designEditor.getComponentRecipeVariants',
            'designEditor.selectComponentRecipeVariant',
            'designEditor.discardComponentRecipeVariant',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.convertImageReferenceToRecipe',
    {
      title: 'Convert image reference to component recipe',
      description:
        'Maps one immutable production image reference to one pinned registry recipe. It does not generate an image, render code, or write source.',
      inputSchema: convertImageReferenceToRecipeSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.convertImageReferenceToRecipe || !adapter.getComponentRecipeVariants) {
          throw new Error(
            `${adapter.appId} adapter는 image-reference-to-recipe 변환을 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.convertImageReferenceToRecipe(context, {
          conceptSetId: input.conceptSetId,
          conceptSetRevision: input.conceptSetRevision,
          imageConceptId: input.imageConceptId,
          imageContentHash: input.imageContentHash,
          allowedRecipeIds: input.allowedRecipeIds,
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
        });
        const componentRecipes = await adapter.getComponentRecipeVariants(context);
        return componentRecipeToolResult({
          adapter,
          input,
          workspaceRoot,
          commandResult,
          componentRecipes,
          summary:
            '선택한 image reference를 registry-backed component recipe 제안으로 변환했습니다.',
          nextActions: [
            'designEditor.getComponentRecipeVariants',
            'designEditor.selectComponentRecipeVariant',
            'designEditor.discardComponentRecipeVariant',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.selectComponentRecipeVariant',
    {
      title: 'Select component recipe variant',
      description:
        'Records one durable component recipe proposal as the selected design direction. Selection is not source approval and never writes source.',
      inputSchema: selectComponentRecipeVariantSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.selectComponentRecipeVariant || !adapter.getComponentRecipeVariants) {
          throw new Error(`${adapter.appId} adapter는 component recipe 선택을 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.selectComponentRecipeVariant(context, {
          variantId: input.variantId,
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
        });
        const componentRecipes = await adapter.getComponentRecipeVariants(context);
        return componentRecipeToolResult({
          adapter,
          input,
          workspaceRoot,
          commandResult,
          componentRecipes,
          summary: `${input.variantId} component recipe variant를 시안 방향으로 선택했습니다. 소스 승인은 생성하지 않았습니다.`,
          nextActions: [
            'designEditor.getComponentRecipeVariants',
            'designEditor.discardComponentRecipeVariant',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.mapComponentRecipeSource',
    {
      title: 'Map component recipe source',
      description:
        'Resolves one registry-backed recipe variant through the app-owned source mapper. It returns a pinned operation hash and write scope but never writes source.',
      inputSchema: mapComponentRecipeSourceSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.mapComponentRecipeSource) {
          throw new Error(
            `${adapter.appId} adapter는 component recipe source mapping을 지원하지 않습니다.`,
          );
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const sourceMapping = await adapter.mapComponentRecipeSource(context, {
          variantId: input.variantId,
        });
        return toolResult({
          ok: true,
          summary: `${input.variantId} recipe를 app-owned source operation으로 매핑했습니다. 소스는 변경하지 않았습니다.`,
          data: {
            appId: adapter.appId,
            runId: input.runId,
            workspaceRoot,
            sourceMapping,
            sourceApply: {
              applied: false,
              allowed: false,
              approvalRequired: true,
            },
          },
          nextActions: [
            'designEditor.exportSourceCandidates',
            'designEditor.exportSourceCandidatePlan',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designEditor.discardComponentRecipeVariant',
    {
      title: 'Discard component recipe variant',
      description:
        'Marks one durable component recipe proposal as discarded without rendering or changing source.',
      inputSchema: discardComponentRecipeVariantSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.discardComponentRecipeVariant || !adapter.getComponentRecipeVariants) {
          throw new Error(`${adapter.appId} adapter는 component recipe 폐기를 지원하지 않습니다.`);
        }
        const context = adapterContext(ctx, input);
        const workspaceRoot = await adapter.resolveWorkspaceRoot(context);
        const commandResult = await adapter.discardComponentRecipeVariant(context, {
          variantId: input.variantId,
          expectedRevision: input.expectedRevision,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
        });
        const componentRecipes = await adapter.getComponentRecipeVariants(context);
        return componentRecipeToolResult({
          adapter,
          input,
          workspaceRoot,
          commandResult,
          componentRecipes,
          summary: `${input.variantId} component recipe variant를 폐기했습니다.`,
          nextActions: [
            'designEditor.getComponentRecipeVariants',
            'designEditor.generateComponentRecipeVariants',
          ],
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
      description:
        'Marks a design variant as previewed so the UI can apply its reversible live preview operations.',
      method: 'previewDesignVariant' as const,
      nextActions: ['designEditor.discardDesignVariant'],
    },
    {
      name: 'designEditor.acceptDesignVariant',
      title: 'Accept design variant',
      description:
        'Marks a design variant as accepted for later source planning. No source file is modified.',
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
      description:
        'Appends a reversible preview patch and pending review decision without changing source files.',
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
          nextActions: [
            'designEditor.reviewPreview',
            'designEditor.getPreview',
            'designEditor.exportSourcePlan',
            'designEditor.getNextActions',
          ],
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
          nextActions: [
            'designEditor.getPreview',
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Writes preview-to-source candidate diagnostics for a design editor run without applying source changes.',
      inputSchema: exportSourceCandidatesSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidates) {
          throw new Error(
            `${adapter.appId} adapter는 source candidate export를 지원하지 않습니다.`,
          );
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
          nextActions: [
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Serializes accepted preview decisions and preview-to-source candidates into a source-plan draft artifact without applying source changes.',
      inputSchema: exportSourceCandidatePlanSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidatePlan) {
          throw new Error(
            `${adapter.appId} adapter는 source candidate plan export를 지원하지 않습니다.`,
          );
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
          nextActions: [
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Promotes source-candidate-plan operations into approval-gated source work packet drafts without applying or overwriting source changes.',
      inputSchema: exportSourceCandidateWorkPacketsSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidateWorkPackets) {
          throw new Error(
            `${adapter.appId} adapter는 source candidate work packet export를 지원하지 않습니다.`,
          );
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
          nextActions: [
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Writes a non-mutating proposal that would merge ready source candidate work packets while excluding blocked packets.',
      inputSchema: exportSourceCandidateMergeProposalSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidateMergeProposal) {
          throw new Error(
            `${adapter.appId} adapter는 source candidate merge proposal export를 지원하지 않습니다.`,
          );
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
          nextActions: [
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Writes a dry-run report for applying a source candidate merge proposal without mutating source-apply-work-packets or source files.',
      inputSchema: exportSourceCandidateMergeApplyReportSchema,
    },
    async input => {
      try {
        const adapter = getDesignEditorAdapter(input.appId);
        if (!adapter.exportSourceCandidateMergeApplyReport) {
          throw new Error(
            `${adapter.appId} adapter는 source candidate merge apply report export를 지원하지 않습니다.`,
          );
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
          nextActions: [
            'designEditor.exportSourcePlan',
            'designEditor.validateRun',
            'designEditor.getNextActions',
          ],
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
      description:
        'Reads the bounded source patch plan, approval, and readiness artifacts without applying source changes.',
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
      description:
        'Reads validation, schema validation, run manifest, visual audit, and score delta artifacts for a design editor run.',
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
      description:
        'Returns current approval, source apply, validation, and completion state for a design editor run.',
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
