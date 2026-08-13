import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RuntimeContext } from '../context/runtime-context.js';
import { agentRuntimeObserverDesignEditorAdapter } from './agent-runtime-observer-adapter.js';
import type { AiDesignVariantArtifact, EditableDesignModel } from './app-adapter.js';
import type {
  DesignConceptGenerationPlan,
  DesignIdeationBrief,
} from './design-concept-contracts.js';
import type { DesignImageGenerationOperationArtifact } from './design-image-operation-contracts.js';
import {
  authorizeDesignImageOperation,
  beginDesignImageOperation,
  fingerprintDesignImageRequest,
  requestDesignImageOperationCancellation,
  startDesignImageOperation,
} from './design-image-operation-store.js';
import { commitDesignConceptSet } from './design-concept-set-store.js';
import { FileTransactionalImageGenerationGovernance } from './adapters/outbound/image-generation/file-image-generation-governance.js';

const roots: string[] = [];
const originalProvider = process.env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER;
const originalModel = process.env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL;
const originalUnitCost = process.env.COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR;
const originalMaxCost = process.env.COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR;
const originalQuota = process.env.COLLAB_DESIGN_EDITOR_IMAGE_QUOTA;
const originalKey = process.env.OPENAI_API_KEY;

afterEach(async () => {
  restoreEnv('COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER', originalProvider);
  restoreEnv('COLLAB_DESIGN_EDITOR_IMAGE_MODEL', originalModel);
  restoreEnv('COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR', originalUnitCost);
  restoreEnv('COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR', originalMaxCost);
  restoreEnv('COLLAB_DESIGN_EDITOR_IMAGE_QUOTA', originalQuota);
  restoreEnv('OPENAI_API_KEY', originalKey);
  vi.unstubAllGlobals();
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('agent runtime observer image generation composition', () => {
  it('aborts an active provider request and converges the durable operation to cancelled', async () => {
    const workspaceRoot = await fixtureWorkspace();
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER = 'openai';
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL = 'test-image-model';
    configureImageGovernance();
    process.env.OPENAI_API_KEY = 'test-key';
    const fetchFn = vi.fn<typeof fetch>().mockImplementation(
      async (_input, init) =>
        await new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal;
          if (signal?.aborted) {
            reject(new Error('provider request aborted'));
            return;
          }
          signal?.addEventListener('abort', () => reject(new Error('provider request aborted')), {
            once: true,
          });
        }),
    );
    vi.stubGlobal('fetch', fetchFn);
    const context = adapterContext(workspaceRoot);
    const generation = agentRuntimeObserverDesignEditorAdapter.generateDesignVariants!(context, {
      requestId: 'request-a',
      ideationBrief: brief(),
      generationPlan: plan(),
      expectedRevision: 0,
      idempotencyKey: 'thread-cancel:turn-a:generate',
      imageOperationId: 'image-operation-user-cancel',
    });
    await waitFor(() => fetchFn.mock.calls.length === 1);

    const cancellation = await agentRuntimeObserverDesignEditorAdapter.cancelDesignImageGeneration!(
      context,
      {
        operationId: 'image-operation-user-cancel',
        reason: 'cancelled-by-test-user',
      },
    );
    const result = await generation;

    expect(cancellation).toMatchObject({
      operationId: 'image-operation-user-cancel',
      status: 'requested',
      state: 'generating',
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(result.commandResult?.conceptSet).toMatchObject({
      generationState: 'partial',
      generationChannels: {
        executable: { state: 'completed' },
        image: { state: 'cancelled' },
      },
      imageOperationRef: {
        operationId: 'image-operation-user-cancel',
        state: 'cancelled',
        cancellation: {
          origin: 'user',
          runtimeAbortObserved: true,
          providerCompletion: 'uncertain-after-abort',
          settlement: 'settled-observed-units',
        },
      },
      imageConcepts: [],
    });
    const operation = JSON.parse(
      await readFile(
        join(
          workspaceRoot,
          'resources/artifacts/design-editor/runs/run-a/image-generation-operations.json',
        ),
        'utf8',
      ),
    ) as DesignImageGenerationOperationArtifact;
    expect(operation.operations[0]).toMatchObject({
      id: 'image-operation-user-cancel',
      state: 'cancelled',
      reason: 'cancelled-by-test-user',
      imageConcepts: [],
      cancellation: {
        reason: 'cancelled-by-test-user',
        origin: 'user',
        runtimeAbortObserved: true,
        providerCompletion: 'uncertain-after-abort',
        settlement: 'settled-observed-units',
      },
    });
    expect(operation.cancellationIntents).toEqual([
      expect.objectContaining({
        operationId: 'image-operation-user-cancel',
        reason: 'cancelled-by-test-user',
      }),
    ]);
  });

  it('observes a durable cancellation requested by another runtime owner', async () => {
    const workspaceRoot = await fixtureWorkspace();
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER = 'openai';
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL = 'test-image-model';
    configureImageGovernance();
    process.env.OPENAI_API_KEY = 'test-key';
    const fetchFn = vi.fn<typeof fetch>().mockImplementation(
      async (_input, init) =>
        await new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal;
          signal?.addEventListener('abort', () => reject(new Error('provider request aborted')), {
            once: true,
          });
        }),
    );
    vi.stubGlobal('fetch', fetchFn);
    const context = adapterContext(workspaceRoot);
    const generation = agentRuntimeObserverDesignEditorAdapter.generateDesignVariants!(context, {
      requestId: 'request-a',
      ideationBrief: brief(),
      generationPlan: plan(),
      expectedRevision: 0,
      idempotencyKey: 'thread-remote-cancel:turn-a:generate',
      imageOperationId: 'image-operation-remote-cancel',
    });
    await waitFor(() => fetchFn.mock.calls.length === 1);

    const cancellation = await requestDesignImageOperationCancellation({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      operationId: 'image-operation-remote-cancel',
      reason: 'cancelled-from-remote-runtime',
    });
    const result = await generation;

    expect(cancellation.status).toBe('committed');
    expect(result.commandResult?.conceptSet.imageOperationRef).toMatchObject({
      operationId: 'image-operation-remote-cancel',
      state: 'cancelled',
      cancellation: {
        reason: 'cancelled-from-remote-runtime',
        origin: 'user',
        runtimeAbortObserved: true,
        providerCompletion: 'uncertain-after-abort',
        settlement: 'settled-observed-units',
      },
    });
  });

  it('honors a bounded cancellation that arrives just before operation registration', async () => {
    const workspaceRoot = await fixtureWorkspace();
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER = 'openai';
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL = 'test-image-model';
    configureImageGovernance();
    process.env.OPENAI_API_KEY = 'test-key';
    const fetchFn = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchFn);
    const context = adapterContext(workspaceRoot);

    const cancellation = await agentRuntimeObserverDesignEditorAdapter.cancelDesignImageGeneration!(
      context,
      {
        operationId: 'image-operation-pre-cancel',
        reason: 'cancelled-before-registration',
      },
    );
    const result = await agentRuntimeObserverDesignEditorAdapter.generateDesignVariants!(context, {
      requestId: 'request-a',
      ideationBrief: brief(),
      generationPlan: plan(),
      expectedRevision: 0,
      idempotencyKey: 'thread-pre-cancel:turn-a:generate',
      imageOperationId: 'image-operation-pre-cancel',
    });

    expect(cancellation).toMatchObject({
      operationId: 'image-operation-pre-cancel',
      status: 'requested',
    });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(result.commandResult?.conceptSet.imageOperationRef).toMatchObject({
      operationId: 'image-operation-pre-cancel',
      state: 'cancelled',
      cancellation: {
        reason: 'cancelled-before-registration',
        origin: 'user',
        runtimeAbortObserved: true,
        providerCompletion: 'not-dispatched',
        settlement: 'not-authorized',
      },
    });
  });

  it('perceptually deduplicates, regenerates missing slots, commits, and replays without another paid request', async () => {
    const workspaceRoot = await fixtureWorkspace();
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER = 'openai';
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL = 'test-image-model';
    configureImageGovernance();
    process.env.OPENAI_API_KEY = 'test-key';
    let imageSequence = 0;
    const fetchFn = vi.fn<typeof fetch>().mockImplementation(async () => {
      const pattern =
        imageSequence < 4
          ? 'ascending'
          : (['descending', 'bands', 'split-rows'] as const)[imageSequence - 4]!;
      const png = Buffer.concat([pngBytes(1280, 800, pattern), Buffer.from([imageSequence++])]);
      return Response.json({
        data: [{ b64_json: png.toString('base64') }],
      });
    });
    vi.stubGlobal('fetch', fetchFn);
    const context = adapterContext(workspaceRoot);
    const input = {
      requestId: 'request-a',
      ideationBrief: brief(),
      generationPlan: plan(),
      expectedRevision: 0,
      idempotencyKey: 'thread-a:turn-a:generate',
    };

    const first = await agentRuntimeObserverDesignEditorAdapter.generateDesignVariants!(
      context,
      input,
    );
    const replay = await agentRuntimeObserverDesignEditorAdapter.generateDesignVariants!(
      context,
      input,
    );

    expect(fetchFn).toHaveBeenCalledTimes(7);
    expect(first.commandResult).toMatchObject({ status: 'committed', revision: 1 });
    expect(replay.commandResult).toMatchObject({ status: 'replayed', revision: 1 });
    expect(first.commandResult?.conceptSet).toMatchObject({
      generationState: 'completed',
      generationChannels: {
        executable: { state: 'completed' },
        image: { state: 'completed' },
      },
    });
    expect(first.commandResult?.conceptSet.imageConcepts).toHaveLength(4);
    expect(first.commandResult?.conceptSet.imageConcepts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'image-concept',
          origin: {
            kind: 'provider',
            providerId: 'openai-images',
            modelId: 'test-image-model',
            promptProfileVersion: 'design-editor/image-concept-prompt/v2',
          },
          executable: false,
          sourceApplyAllowed: false,
          perceptualHash: expect.stringMatching(/^dhash64:[a-f0-9]{16}$/u),
          critique: expect.objectContaining({
            profileVersion: 'design-editor/image-concept-critic/v1',
            semanticFingerprint: expect.stringMatching(/^sha256:[a-f0-9]{64}$/u),
            deduplicationDisposition: 'accepted',
          }),
        }),
      ]),
    );
    expect(replay.commandResult?.conceptSet.imageConcepts).toEqual(
      first.commandResult?.conceptSet.imageConcepts,
    );

    const operation = JSON.parse(
      await readFile(
        join(
          workspaceRoot,
          'resources/artifacts/design-editor/runs/run-a/image-generation-operations.json',
        ),
        'utf8',
      ),
    ) as DesignImageGenerationOperationArtifact;
    expect(operation.operations[0]).toMatchObject({
      state: 'completed',
      imageConceptIds: [
        'image-request-a-1',
        'image-request-a-2',
        'image-request-a-3',
        'image-request-a-4',
      ],
      generationMetrics: {
        initialCandidateCount: 4,
        regeneratedCandidateCount: 3,
        regenerationRounds: 1,
        providerCandidateDispatchCount: 7,
      },
      sourceApplyAllowed: false,
    });
    expect(JSON.stringify(operation)).not.toContain('b64_json');
    expect(JSON.stringify(operation)).not.toContain('.staging');
    expect(
      (
        await readdir(
          join(workspaceRoot, 'resources/artifacts/design-editor/runs/run-a/image-concepts'),
        )
      ).filter(filename => filename.endsWith('.png')),
    ).toHaveLength(4);
  }, 30_000);

  it('hydrates a selected durable image into pixel-conditioned follow-up edit requests', async () => {
    const workspaceRoot = await fixtureWorkspace();
    const runDir = join(workspaceRoot, 'resources/artifacts/design-editor/runs/run-a');
    const referenceBytes = pngBytes(1280, 800, 'ascending');
    await mkdir(join(runDir, 'image-concepts'), { recursive: true });
    await writeFile(join(runDir, 'image-concepts/reference.png'), referenceBytes);
    const selectedDirection = plan().directions[0]!;
    const referenceHash =
      `sha256:${createHash('sha256').update(referenceBytes).digest('hex')}` as const;
    const referencePromptHash = `sha256:${'b'.repeat(64)}` as const;
    const parent = await commitDesignConceptSet({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      expectedRevision: 0,
      idempotencyKey: 'parent-image-set',
      conceptSet: {
        id: 'parent-image-set',
        requestId: 'parent-request',
        targetSnapshot: {
          nodeId: 'runtime-static-correlation',
          selector: "[data-component='runtime-static-correlation']",
          propertyIds: [],
        },
        brief: brief(),
        directions: [selectedDirection],
        countPlan: null,
        generationPlan: plan(),
        generationState: 'completed',
        generationChannels: {
          executable: { state: 'completed' },
          image: { state: 'completed' },
        },
        executableVariantIds: [],
        imageConcepts: [
          {
            kind: 'image-concept',
            id: 'selected-parent-image',
            directionId: selectedDirection.id,
            title: 'Selected parent image',
            rationale: 'Distribution-first reference',
            altDescription: 'A selected graph concept.',
            artifactRef: 'image-concepts/reference.png',
            mimeType: 'image/png',
            width: 1280,
            height: 800,
            aspectRatio: '16:10',
            contentHash: referenceHash,
            generationPrompt: {
              profileVersion: 'design-editor/image-concept-prompt/v1',
              promptHash: referencePromptHash,
            },
            origin: {
              kind: 'provider',
              providerId: 'openai-images',
              modelId: 'test-image-model',
              promptProfileVersion: 'design-editor/image-concept-prompt/v1',
            },
            executable: false,
            sourceApplyAllowed: false,
          },
        ],
      },
    });
    const followUpBrief: DesignIdeationBrief = {
      ...brief(),
      referenceArtifactIds: ['image-concepts/reference.png'],
      followUp: {
        mode: 'more-from-concept',
        parentConceptSetId: parent.conceptSet.id,
        parentPlanFingerprint: parent.conceptSet.planFingerprint,
        parentArtifactRevision: parent.revision,
        selectedConcept: {
          kind: 'image-concept',
          id: 'selected-parent-image',
          title: 'Selected parent image',
          summary: 'Distribution-first reference',
          directionId: selectedDirection.id,
          imageReference: {
            artifactRef: 'image-concepts/reference.png',
            contentHash: referenceHash,
            promptProfileVersion: 'design-editor/image-concept-prompt/v1',
            promptHash: referencePromptHash,
          },
        },
        selectedDirection,
        excludedDirectionIds: [selectedDirection.id],
      },
    };
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER = 'openai';
    process.env.COLLAB_DESIGN_EDITOR_IMAGE_MODEL = 'test-image-model';
    configureImageGovernance();
    process.env.OPENAI_API_KEY = 'test-key';
    let sequence = 0;
    const patterns = ['descending', 'bands', 'split-rows'] as const;
    const fetchFn = vi.fn<typeof fetch>().mockImplementation(async () => {
      const output = pngBytes(1280, 800, patterns[sequence++ % patterns.length]!);
      return Response.json({
        data: [{ b64_json: output.toString('base64') }],
      });
    });
    vi.stubGlobal('fetch', fetchFn);

    await agentRuntimeObserverDesignEditorAdapter.generateDesignVariants!(
      adapterContext(workspaceRoot),
      {
        requestId: 'request-a',
        ideationBrief: followUpBrief,
        generationPlan: {
          ...plan(),
          directions: [{ ...selectedDirection, candidateAllocation: 4 }],
        },
        expectedRevision: parent.revision,
        idempotencyKey: 'thread-conditioned:turn-a:generate',
        imageOperationId: 'image-operation-conditioned',
      },
    );

    expect(fetchFn.mock.calls.length).toBeGreaterThan(0);
    for (const [url, init] of fetchFn.mock.calls) {
      expect(url).toBe('https://api.openai.com/v1/images/edits');
      const form = init?.body as FormData;
      const reference = form.getAll('image[]')[0];
      expect(reference).toBeInstanceOf(Blob);
      expect(Buffer.from(await (reference as Blob).arrayBuffer())).toEqual(referenceBytes);
      expect(String(form.get('prompt'))).toContain(
        'selected reference image pixels must be used as visual conditioning',
      );
    }
  }, 30_000);

  it('reconciles a stale generating operation after runtime restart and projects cancellation', async () => {
    const workspaceRoot = await fixtureWorkspace();
    configureImageGovernance();
    const staleNow = () => new Date(Date.now() - 10 * 60_000);
    const requestFingerprint = fingerprintDesignImageRequest({ request: 'stale-operation' });
    const begun = await beginDesignImageOperation({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      operationId: 'image-operation-stale-restart',
      idempotencyKey: 'image:stale-restart',
      requestId: 'request-a',
      requestFingerprint,
      candidateCount: 4,
      now: staleNow,
    });
    const governance = new FileTransactionalImageGenerationGovernance({
      ledgerPath: join(
        workspaceRoot,
        'resources/artifacts/design-editor/runs/run-a/image-generation-governance-ledger.json',
      ),
      maxCostMinor: 100,
      quotaUnits: 100,
    });
    const authorization = await governance.authorize({
      operationId: begun.operation.id,
      idempotencyKey: begun.operation.idempotencyKey,
      providerId: 'openai-images',
      modelId: 'test-image-model',
      currency: 'USD',
      unitCostMinor: 1,
      requestedUnitLimit: 4,
    });
    if (!authorization.approved) throw new Error('expected governance authorization');
    const authorized = await authorizeDesignImageOperation({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      operationId: begun.operation.id,
      expectedOperationRevision: begun.operation.revision,
      authorizationId: authorization.authorizationId,
      currency: authorization.currency,
      unitCostMinor: authorization.unitCostMinor,
      authorizedMinorUnits: authorization.authorizedMinorUnits,
      unitLimit: authorization.unitLimit,
      now: staleNow,
    });
    const started = await startDesignImageOperation({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      operationId: begun.operation.id,
      expectedOperationRevision: authorized.operation.revision,
      providerId: 'openai-images',
      modelId: 'test-image-model',
      now: staleNow,
    });
    await commitDesignConceptSet({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      expectedRevision: 0,
      idempotencyKey: 'stale-concept-set',
      conceptSet: {
        id: 'concept-set-stale-restart',
        requestId: 'request-a',
        targetSnapshot: {
          nodeId: 'runtime-static-correlation',
          selector: "[data-component='runtime-static-correlation']",
          propertyIds: [],
        },
        brief: brief(),
        directions: plan().directions,
        countPlan: null,
        generationPlan: plan(),
        generationState: 'generating',
        generationChannels: {
          executable: { state: 'completed' },
          image: { state: 'generating' },
        },
        imageOperationRef: {
          operationId: started.operation.id,
          operationRevision: started.operation.revision,
          state: 'generating',
          generationMetrics: started.operation.generationMetrics,
        },
        executableVariantIds: ['variant-a'],
        imageConcepts: [],
      },
      now: staleNow,
    });

    const summary = await agentRuntimeObserverDesignEditorAdapter.getDesignConceptSets!(
      adapterContext(workspaceRoot),
    );
    await agentRuntimeObserverDesignEditorAdapter.getDesignConceptSets!(
      adapterContext(workspaceRoot),
    );

    expect(summary.sets[0]).toMatchObject({
      generationState: 'partial',
      generationChannels: {
        executable: { state: 'completed' },
        image: {
          state: 'cancelled',
          reason: 'image-generation-interrupted-runtime-restart',
        },
      },
      imageOperationRef: {
        operationId: 'image-operation-stale-restart',
        state: 'cancelled',
      },
      imageConcepts: [],
    });
    const operation = JSON.parse(
      await readFile(
        join(
          workspaceRoot,
          'resources/artifacts/design-editor/runs/run-a/image-generation-operations.json',
        ),
        'utf8',
      ),
    ) as DesignImageGenerationOperationArtifact;
    expect(operation.operations[0]).toMatchObject({
      state: 'cancelled',
      reason: 'image-generation-interrupted-runtime-restart',
      governance: {
        status: 'released',
        consumedUnits: 0,
        settledMinorUnits: 0,
      },
    });
    expect(await governance.snapshot()).toMatchObject({
      reservedMinorUnits: 0,
      reservedUnits: 0,
      settledMinorUnits: 0,
      consumedUnits: 0,
    });

    const retry = await beginDesignImageOperation({
      workspaceRoot,
      runId: 'run-a',
      appId: 'agent-runtime-observer',
      operationId: 'image-operation-stale-retry',
      idempotencyKey: 'image:stale-retry',
      requestId: 'request-a',
      requestFingerprint,
      candidateCount: 4,
      retryOfOperationId: begun.operation.id,
    });
    const retryAuthorization = await governance.authorize({
      operationId: retry.operation.id,
      idempotencyKey: retry.operation.idempotencyKey,
      providerId: 'openai-images',
      modelId: 'test-image-model',
      currency: 'USD',
      unitCostMinor: 1,
      requestedUnitLimit: 4,
    });
    expect(retryAuthorization.approved).toBe(true);
    expect(await governance.snapshot()).toMatchObject({
      reservedMinorUnits: 4,
      reservedUnits: 4,
    });
  });
});

async function fixtureWorkspace(): Promise<string> {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'observer-image-e2e-'));
  roots.push(workspaceRoot);
  const runDir = join(workspaceRoot, 'resources/artifacts/design-editor/runs/run-a');
  await mkdir(runDir, { recursive: true });
  const model: EditableDesignModel = {
    schemaVersion: 'design-editor/editable-design-model/v1',
    runId: 'run-a',
    nodes: [
      {
        id: 'runtime-static-correlation',
        selector: "[data-component='runtime-static-correlation']",
        label: 'Runtime + Static Correlation',
        editableProperties: [],
      },
    ],
  };
  const artifact: AiDesignVariantArtifact = {
    schemaVersion: 'design-editor/ai-design-variants/v1',
    appId: 'agent-runtime-observer',
    runId: 'run-a',
    generatedAt: '2026-07-27T00:00:00.000Z',
    requests: [
      {
        id: 'request-a',
        requestText: 'Change the graph presentation.',
        targetNodeIds: ['runtime-static-correlation'],
        targetOverlaySelectors: ["[data-component='runtime-static-correlation']"],
      },
    ],
    variants: [
      {
        id: 'variant-a',
        requestId: 'request-a',
        title: 'Existing executable variant',
        summary: 'Reuse the already validated executable variant.',
        directionId: 'direction-a',
        directionFamily: 'core',
        targetNodeId: 'runtime-static-correlation',
        targetSelector: "[data-component='runtime-static-correlation']",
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
      },
    ],
    notes: [],
  };
  await Promise.all([
    writeFile(join(runDir, 'editable-design-model.json'), JSON.stringify(model)),
    writeFile(join(runDir, 'ai-design-variants.json'), JSON.stringify(artifact)),
  ]);
  return workspaceRoot;
}

function adapterContext(workspaceRoot: string) {
  return {
    workspaceRoot,
    runId: 'run-a',
    ctx: {
      env: { workspaceRoots: [workspaceRoot] },
    } as unknown as RuntimeContext,
  };
}

function brief(): DesignIdeationBrief {
  return {
    schemaVersion: 'design-editor/ideation-brief/v1',
    request: '현재 표시되는 그래프 모양을 변경해줘',
    preserve: ['runtime values'],
    change: ['graph grammar'],
    avoid: ['source changes'],
  };
}

function plan(): DesignConceptGenerationPlan {
  const direction = {
    id: 'direction-a',
    family: 'core' as const,
    axes: ['visual-metaphor-chart-grammar' as const],
    hypothesis: 'Explore a clearer chart grammar',
    promptIntent: 'Preserve the data while changing the visual grammar.',
    feasibility: 'reference-only' as const,
  };
  return {
    promptProfileVersion: 'design-editor/ideation/v2',
    targetCount: 4,
    batchSize: 4,
    directions: [direction],
    imageSpec: {
      purpose: 'work-reference',
      aspectRatios: ['16:10'],
      minLongEdge: 1280,
    },
    budget: { maxCandidates: 12, maxRegenerationRounds: 1 },
  };
}

function pngBytes(
  width: number,
  height: number,
  pattern: 'ascending' | 'descending' | 'bands' | 'split-rows',
): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (1 + width * 3);
    for (let x = 0; x < width; x += 1) {
      const ascending = Math.round((x * 255) / Math.max(1, width - 1));
      const rowBand = Math.floor((y * 8) / Math.max(1, height - 1));
      const columnBand = Math.floor((x * 8) / Math.max(1, width - 1));
      const value =
        pattern === 'ascending'
          ? ascending
          : pattern === 'descending'
            ? 255 - ascending
            : pattern === 'bands'
              ? columnBand % 2 === 0
                ? 255
                : 0
              : rowBand % 2 === 0
                ? ascending
                : 255 - ascending;
      rows[rowOffset + 1 + x * 3] = value;
      rows[rowOffset + 2 + x * 3] = value;
      rows[rowOffset + 3 + x * 3] = value;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(rows)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function pngChunk(type: string, data: Buffer): Buffer {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 'ascii');
  data.copy(chunk, 8);
  return chunk;
}

function restoreEnv(key: string, value: string | undefined) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

function configureImageGovernance() {
  process.env.COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR = '1';
  process.env.COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR = '100';
  process.env.COLLAB_DESIGN_EDITOR_IMAGE_QUOTA = '100';
}

async function waitFor(predicate: () => boolean): Promise<void> {
  const deadline = Date.now() + 2_000;
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error('timed out waiting for test condition');
    await new Promise(resolve => setTimeout(resolve, 5));
  }
}
