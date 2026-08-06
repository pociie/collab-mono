import { describe, expect, it } from 'vitest';
import {
  assertCandidateMergeIntegrity,
  assertRegisteredSourceApplyProvenance,
  registeredSourceMergeProvenance,
  sourceCandidateWorkPacketIntegrity,
} from './source-candidate-merge-integrity.mjs';
import { canonicalHash } from './registered-source-operation-adapters.mjs';

describe('source candidate merge integrity', () => {
  it('keeps the cross-runtime canonical work packet hash vector stable', () => {
    const work = exactChain().workPackets.packets[0];
    expect(sourceCandidateWorkPacketIntegrity(work)).toBe(
      'sha256:4a40a2b90df98f2cf38f96f501caa0129a1d1b76786a57127b45073b38cd5481',
    );
  });

  it('accepts an exact work packet, proposal, and approval chain', () => {
    const chain = exactChain();
    expect(() => assertCandidateMergeIntegrity(chain)).not.toThrow();
  });

  it('rejects source operation tampering after proposal generation', () => {
    const chain = exactChain();
    chain.proposal.mergePackets[0].sourceOperations[0].value = 'tampered';
    expect(() => assertCandidateMergeIntegrity(chain)).toThrow(
      'payload drifted from its work packet',
    );
  });

  it('rejects stale or detached approval integrity pins', () => {
    const chain = exactChain();
    chain.approval.approvedPacketIntegrity[0].integrityHash = `sha256:${'f'.repeat(64)}`;
    expect(() => assertCandidateMergeIntegrity(chain)).toThrow(
      'Merge approval integrity pin mismatch',
    );
  });

  it('rejects a work packet whose content changed after its hash was issued', () => {
    const chain = exactChain();
    chain.workPackets.packets[0].writeScopes.push('unexpected.ts');
    expect(() => assertCandidateMergeIntegrity(chain)).toThrow(
      'Work packet integrity hash mismatch',
    );
  });

  it.each([
    ['decisionId', 'keep-pending', 'decision and status'],
    ['requiresExplicitApply', false, 'require explicit apply'],
    ['writesSource', true, 'must not write source artifacts'],
    ['writesSourceApplyWorkPackets', true, 'must not write source artifacts'],
    ['sourceApprovalId', 'other-approval', 'exactly reference'],
  ])('rejects unsafe approval metadata %s', (field, value, message) => {
    const chain = exactChain();
    chain.approval[field] = value;
    expect(() => assertCandidateMergeIntegrity(chain)).toThrow(message);
  });

  it('rejects omitted, duplicated, or multiply classified work packets', () => {
    const omitted = exactChain();
    omitted.workPackets.packets.push({
      ...omitted.workPackets.packets[0],
      id: 'work-b',
      status: 'blocked-source-mapping',
      sourceOperations: [],
      integrityHash: 'sha256:unused',
    });
    expect(() => assertCandidateMergeIntegrity(omitted)).toThrow(
      'classify every work packet exactly once',
    );

    const duplicated = exactChain();
    duplicated.proposal.excludedPackets.push({
      sourceCandidateWorkPacketId: 'work-a',
      targetNodeId: 'node-a',
      status: 'blocked-source-mapping',
      candidateOperationIds: ['candidate-a'],
      reason: 'invalid overlap',
    });
    duplicated.approval.excludedPacketIds.push('work-a');
    expect(() => assertCandidateMergeIntegrity(duplicated)).toThrow(
      'both merge and exclude',
    );
  });

  it('accepts an exact registered operation through the final source apply packet', () => {
    const chain = registeredChain();
    expect(() => assertRegisteredSourceApplyProvenance(chain)).not.toThrow();
  });

  it('rejects a newly valid registered operation inserted after merge approval', () => {
    const chain = registeredChain();
    const mappingOperation = {
      kind: 'set-registered-component-recipe-default',
      adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
      targetFile:
        'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
      recipeId: 'agent-runtime-observer/runtime-correlation/heatmap/v1',
      compiledProps: { binCount: 4, cellSummary: 'count' },
    };
    chain.sourceApplyWorkPackets.packets[0].sourceOperations.push({
      ...mappingOperation,
      operationHash: canonicalHash(mappingOperation),
    });
    expect(() => assertRegisteredSourceApplyProvenance(chain)).toThrow(
      'one exact merge provenance entry each',
    );
  });

  it.each([
    ['missing', entry => []],
    ['duplicate', entry => [entry, { ...entry }]],
    ['stale approval', entry => [{ ...entry, sourceCandidateMergeApprovalId: 'other' }]],
  ])('rejects %s registered operation provenance', (_label, mutate) => {
    const chain = registeredChain();
    const entry = chain.sourceApplyWorkPackets.packets[0].sourceCandidateMergeProvenance[0];
    chain.sourceApplyWorkPackets.packets[0].sourceCandidateMergeProvenance = mutate(entry);
    expect(() => assertRegisteredSourceApplyProvenance(chain)).toThrow();
  });
});

function registeredChain() {
  const chain = exactChain();
  const mappingOperation = {
    kind: 'set-registered-component-recipe-default',
    adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
    targetFile:
      'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
    recipeId: 'agent-runtime-observer/runtime-correlation/bubble/v1',
    compiledProps: { magnitude: 'architectureDebtSignal' },
  };
  const operation = {
    ...mappingOperation,
    operationHash: canonicalHash(mappingOperation),
  };
  const work = chain.workPackets.packets[0];
  work.writeScopes = [operation.targetFile];
  work.sourceAdapter = operation.adapterId;
  work.sourceOperations = [operation];
  work.integrityHash = sourceCandidateWorkPacketIntegrity(work);
  const proposed = chain.proposal.mergePackets[0];
  proposed.sourceAdapter = work.sourceAdapter;
  proposed.writeScopes = [...work.writeScopes];
  proposed.sourceOperations = [{ ...operation, compiledProps: { ...operation.compiledProps } }];
  proposed.sourceCandidateWorkPacketIntegrityHash = work.integrityHash;
  chain.approval.approvedPacketIntegrity[0].integrityHash = work.integrityHash;
  const provenance = registeredSourceMergeProvenance({
    operation,
    sourceCandidateWorkPacketId: work.id,
    sourceCandidateWorkPacketIntegrityHash: work.integrityHash,
    sourceCandidateMergeProposalId: chain.proposal.id,
    sourceCandidateMergeApprovalId: 'merge-approval-a',
  });
  chain.approval.id = 'merge-approval-a';
  return {
    ...chain,
    sourceApplyWorkPackets: {
      packets: [
        {
          id: 'source-apply-a',
          sourceOperations: [{ ...operation, compiledProps: { ...operation.compiledProps } }],
          sourceCandidateMergeProvenance: [provenance],
        },
      ],
    },
  };
}

function exactChain() {
  const work = {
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
    sourceOperations: [
      {
        variable: '--surface',
        value: '#111',
        targetFile: 'styles.css',
      },
    ],
    validationGates: ['typecheck'],
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: [],
  };
  work.integrityHash = sourceCandidateWorkPacketIntegrity(work);
  const proposed = {
    sourceCandidateWorkPacketId: work.id,
    targetNodeId: work.targetNodeId,
    sourceAdapter: work.sourceAdapter,
    writeScopes: [...work.writeScopes],
    sourceOperations: work.sourceOperations.map(operation => ({ ...operation })),
    requiredApprovalModes: [...work.requiredApprovalModes],
    dynamicDataPolicy: work.dynamicDataPolicy,
    sourceCandidateWorkPacketIntegrityHash: work.integrityHash,
  };
  return {
    workPackets: {
      id: 'work-packets-a',
      runId: 'run-a',
      sourceApprovalId: 'source-approval-a',
      packets: [work],
    },
    proposal: {
      id: 'proposal-a',
      runId: 'run-a',
      sourceCandidateWorkPacketsId: 'work-packets-a',
      sourceApplyWorkPacketsId: 'source-apply-work-packets-a',
      sourceApprovalId: 'source-approval-a',
      sourceApplyAllowed: false,
      writesSource: false,
      mergePackets: [proposed],
      excludedPackets: [],
    },
    approval: {
      runId: 'run-a',
      sourceCandidateMergeProposalId: 'proposal-a',
      status: 'approved',
      decisionId: 'approve-merge',
      sourceCandidateWorkPacketsId: 'work-packets-a',
      sourceApplyWorkPacketsId: 'source-apply-work-packets-a',
      sourceApprovalId: 'source-approval-a',
      approvedMergePacketIds: ['work-a'],
      approvedPacketIntegrity: [
        {
          sourceCandidateWorkPacketId: 'work-a',
          integrityHash: work.integrityHash,
        },
      ],
      excludedPacketIds: [],
      reviewer: 'coordinator',
      requiresExplicitApply: true,
      writesSource: false,
      writesSourceApplyWorkPackets: false,
    },
  };
}
