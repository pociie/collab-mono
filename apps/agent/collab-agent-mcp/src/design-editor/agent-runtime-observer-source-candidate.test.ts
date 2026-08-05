import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { RuntimeContext } from '../context/runtime-context.js';
import type { SourcePatchCandidate } from './app-adapter.js';
import {
  agentRuntimeObserverDesignEditorAdapter,
  sourceCandidateWorkPacketIntegrity,
} from './agent-runtime-observer-adapter.js';
import { fingerprintRuntimeCorrelationSourceOperation } from './runtime-correlation-source-mapper.js';

const roots: string[] = [];
const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;
const HASH_D = `sha256:${'d'.repeat(64)}` as const;
const WRITE_SCOPE_HASH =
  'sha256:f5038196bd52c6922678d81a539559e1c6fe514121c60e699114596c2cf41589' as const;

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('agent runtime observer recipe source candidate export', () => {
  it('uses the same canonical work packet integrity vector as the authoritative writer', () => {
    expect(
      sourceCandidateWorkPacketIntegrity({
        schemaVersion: 'design-editor/source-candidate-work-packet/v1',
        id: 'work-a',
        sourceCandidatePlanId: 'plan-a',
        sourceApprovalId: 'source-approval-a',
        status: 'ready-for-approval',
        targetNodeId: 'node-a',
        candidateOperationIds: ['candidate-a'],
        writeScopes: ['styles.css'],
        sourceAdapter: 'css-variable',
        requiredApprovalModes: ['apply'],
        sourceApplyAllowed: false,
        sourceOperations: [{ variable: '--surface', value: '#111', targetFile: 'styles.css' }],
        validationGates: ['typecheck'],
        dynamicDataPolicy: 'preserve-runtime-values',
        notes: [],
      }),
    ).toBe('sha256:4a40a2b90df98f2cf38f96f501caa0129a1d1b76786a57127b45073b38cd5481');
  });

  it('preserves the exact recipe approval pin in candidate and plan artifacts', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'recipe-source-candidate-'));
    roots.push(workspaceRoot);
    const runId = 'recipe-source-run';
    await mkdir(join(workspaceRoot, 'resources/artifacts/design-editor/runs', runId), {
      recursive: true,
    });
    const candidate = recipeCandidate();
    const context = {
      workspaceRoot,
      runId,
      ctx: {
        env: { workspaceRoots: [workspaceRoot] },
      } as unknown as RuntimeContext,
    };

    const exportedCandidates =
      await agentRuntimeObserverDesignEditorAdapter.exportSourceCandidates!(context, {
        candidates: [candidate],
      });
    const exportedPlan = await agentRuntimeObserverDesignEditorAdapter.exportSourceCandidatePlan!(
      context,
      {
        candidates: [candidate],
      },
    );
    const runDir = join(workspaceRoot, 'resources/artifacts/design-editor/runs', runId);
    await writeFile(
      join(runDir, 'source-apply-approval.json'),
      JSON.stringify({
        id: 'source-approval-a',
        status: 'approved',
        approvedModes: ['apply'],
      }),
    );
    await writeFile(
      join(runDir, 'source-patch-plan.json'),
      JSON.stringify({
        id: 'source-patch-plan-a',
        validationGates: ['typecheck', 'runtime-correlation-source-default-test'],
      }),
    );
    const workPackets =
      await agentRuntimeObserverDesignEditorAdapter.exportSourceCandidateWorkPackets!(context);

    expect(exportedCandidates.candidates[0]?.componentRecipeApprovalPin).toEqual(
      candidate.componentRecipeApprovalPin,
    );
    expect(exportedPlan.operations[0]).toMatchObject({
      candidateId: candidate.id,
      planAction: 'propose-source-operation',
      approvalRequired: true,
      sourceApplyAllowed: false,
      componentRecipeApprovalPin: candidate.componentRecipeApprovalPin,
    });
    expect(workPackets.packets).toEqual([
      expect.objectContaining({
        status: 'ready-for-approval',
        sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
        sourceOperations: [
          expect.objectContaining({
            kind: 'set-registered-component-recipe-default',
            operationHash: candidate.componentRecipeSourceMapping?.operationHash,
            targetFile: candidate.targetFile,
          }),
        ],
      }),
    ]);

    const persistedPlan = JSON.parse(
      await readFile(
        join(
          workspaceRoot,
          'resources/artifacts/design-editor/runs',
          runId,
          'source-candidate-plan.json',
        ),
        'utf8',
      ),
    ) as {
      operations: Array<{ componentRecipeApprovalPin?: unknown }>;
    };
    expect(persistedPlan.operations[0]?.componentRecipeApprovalPin).toEqual(
      candidate.componentRecipeApprovalPin,
    );
  });

  it('rejects a recipe candidate whose exact approval pin is missing or detached', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'recipe-source-candidate-invalid-'));
    roots.push(workspaceRoot);
    const runId = 'recipe-source-invalid';
    await mkdir(join(workspaceRoot, 'resources/artifacts/design-editor/runs', runId), {
      recursive: true,
    });
    const candidate = recipeCandidate();
    const context = {
      workspaceRoot,
      runId,
      ctx: {
        env: { workspaceRoots: [workspaceRoot] },
      } as unknown as RuntimeContext,
    };

    await expect(
      agentRuntimeObserverDesignEditorAdapter.exportSourceCandidates!(context, {
        candidates: [{ ...candidate, componentRecipeApprovalPin: undefined }],
      }),
    ).rejects.toThrow('invalid or prematurely promotable');
    await expect(
      agentRuntimeObserverDesignEditorAdapter.exportSourceCandidatePlan!(context, {
        candidates: [
          {
            ...candidate,
            componentRecipeApprovalPin: {
              ...candidate.componentRecipeApprovalPin!,
              candidateId: 'other-candidate',
            },
          },
        ],
      }),
    ).rejects.toThrow('invalid or prematurely promotable');
  });

  it('revalidates a persisted recipe plan before issuing work packet integrity', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'recipe-source-plan-tamper-'));
    roots.push(workspaceRoot);
    const runId = 'recipe-source-plan-tamper';
    const runDir = join(workspaceRoot, 'resources/artifacts/design-editor/runs', runId);
    await mkdir(runDir, { recursive: true });
    const candidate = recipeCandidate();
    const context = {
      workspaceRoot,
      runId,
      ctx: {
        env: { workspaceRoots: [workspaceRoot] },
      } as unknown as RuntimeContext,
    };
    const plan = await agentRuntimeObserverDesignEditorAdapter.exportSourceCandidatePlan!(context, {
      candidates: [candidate],
    });
    await writeFile(
      join(runDir, 'source-apply-approval.json'),
      JSON.stringify({
        id: 'source-approval-a',
        status: 'approved',
        approvedModes: ['apply'],
      }),
    );
    await writeFile(
      join(runDir, 'source-patch-plan.json'),
      JSON.stringify({ id: 'source-patch-plan-a', validationGates: ['typecheck'] }),
    );

    const tampered = structuredClone(plan);
    const mapping = tampered.operations[0]?.componentRecipeSourceMapping;
    if (!mapping) throw new Error('fixture mapping missing');
    mapping.operation = {
      ...mapping.operation,
      compiledProps: {
        ...mapping.operation.compiledProps,
        magnitude: 'fanOut',
      },
    };
    await writeFile(join(runDir, 'source-candidate-plan.json'), JSON.stringify(tampered));

    await expect(
      agentRuntimeObserverDesignEditorAdapter.exportSourceCandidateWorkPackets!(context),
    ).rejects.toThrow('invalid or prematurely promotable');
  });
});

function recipeCandidate(): SourcePatchCandidate {
  const mappingOperation = {
    kind: 'set-registered-component-recipe-default' as const,
    adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
    targetFile:
      'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
    recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
    compiledProps: { magnitude: 'architectureDebtSignal' },
  };
  return {
    id: 'recipe-candidate-a',
    nodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    operationKind: 'component-recipe',
    property: mappingOperation.recipeId,
    value: HASH_A,
    targetFile:
      'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
    sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
    layoutContextSummary: 'zone=correlation · layoutRevision=7 · mapping=v1',
    componentRecipeApprovalPin: {
      schemaVersion: 'design-editor/component-recipe-approval-pin/v1',
      candidateId: 'recipe-candidate-a',
      candidateIdentityHash: HASH_A,
      writeScopeHash: WRITE_SCOPE_HASH,
      recipeHash: HASH_C,
      manifestHash: HASH_D,
      sourceMappingRevision: 'agent-runtime-observer/runtime-correlation-source-mapping/v1',
    },
    componentRecipeSourceMapping: {
      schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
      mapperId: 'agent-runtime-observer/runtime-correlation-source-mapper',
      sourceMappingRevision: 'agent-runtime-observer/runtime-correlation-source-mapping/v1',
      operationHash: fingerprintRuntimeCorrelationSourceOperation(mappingOperation),
      sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
      targetFile:
        'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
      writeScopes: [
        'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
      ],
      operation: mappingOperation,
    },
    guardrailLevel: 'structural-review',
    guardrailChecks: [
      'source-approval-required',
      'preview receipt atomic: true',
      'structural-change-reviewed',
      'coordinator-approval-required',
    ],
    sourceRisk: 'high',
    status: 'approval-required',
    sourceApplyAllowed: false,
    reason: 'Exact identity-matched approval is required.',
  };
}
