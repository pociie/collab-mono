import { describe, expect, it } from 'vitest';
import type {
  PromptRunContextEvidenceRouteContext,
} from '../index.js';
import {
  PromptRunContextEvidenceProjection,
} from '../index.js';

const routeContext: PromptRunContextEvidenceRouteContext = {
  id: 'route-1',
  requiredKinds: ['workspace_file'],
  missingKinds: ['workspace_file'],
};

describe('PromptRunContextEvidenceProjection', () => {
  it('projects materialized context evidence decisions into a prompt run trace', () => {
    const input = {
      runId: 'orch-1',
      runKind: 'orchestrator',
      routeContext,
      refs: [{
        kind: 'workspace_file',
        name: 'README.md',
        path: 'README.md',
      }, {
        kind: 'mission_doc',
        label: 'Mission',
      }],
      decisions: [{
        requirementKind: 'workspace_file',
        sourceKind: 'workspace_setting',
        label: 'README.md',
        status: 'loaded',
        reason: 'Source was loaded as runtime context evidence.',
        contextRefKind: 'workspace_file',
        path: 'README.md',
      }, {
        requirementKind: 'workspace_file',
        sourceKind: 'routing_knowledge',
        label: 'Spec',
        status: 'skipped',
        reason: 'An equivalent context reference is already attached.',
      }],
    } as const;

    expect(PromptRunContextEvidenceProjection.materializedTraceStep(input)).toMatchObject({
      kind: 'emit',
      trace: {
        runId: 'orch-1',
        runKind: 'orchestrator',
        type: 'context_assembly',
        status: 'success',
      },
    });
    expect(PromptRunContextEvidenceProjection.materializedTrace(input)).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'context_assembly',
      status: 'success',
      summary: 'context evidence materialized 1/2 candidates',
      detail: {
        kind: 'context_evidence_materialized',
        routeContractId: 'route-1',
        requiredKinds: ['workspace_file'],
        missingKinds: ['workspace_file'],
        loadedContextRefs: [
          { kind: 'workspace_file', label: 'README.md', path: 'README.md' },
          { kind: 'mission_doc', label: 'Mission', path: undefined },
        ],
      },
    });
  });

  it('returns undefined when there are no evidence decisions', () => {
    const input = {
      runId: 'orch-1',
      runKind: 'orchestrator',
      routeContext,
      refs: [],
      decisions: [],
    } as const;

    expect(PromptRunContextEvidenceProjection.materializedTraceStep(input)).toEqual({
      kind: 'skip',
      reason: 'no_context_evidence_decisions',
    });
    expect(PromptRunContextEvidenceProjection.materializedTrace(input)).toBeUndefined();
  });

  it('projects context compaction trace only when context kinds were compacted', () => {
    const compactedInput = {
      runId: 'orch-1',
      runKind: 'orchestrator',
      compactedKinds: ['workspace_file', 'mission_doc'],
    } as const;

    expect(PromptRunContextEvidenceProjection.compactionTraceStep(compactedInput)).toMatchObject({
      kind: 'emit',
      trace: {
        runId: 'orch-1',
        runKind: 'orchestrator',
        type: 'context_compaction',
        status: 'success',
      },
    });
    expect(PromptRunContextEvidenceProjection.compactionTrace(compactedInput)).toEqual({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'context_compaction',
      status: 'success',
      summary: '컨텍스트 예산 초과로 일부만 포함됨: workspace_file, mission_doc',
      detail: {
        compactedKinds: ['workspace_file', 'mission_doc'],
      },
    });

    const skippedInput = {
      runId: 'orch-1',
      runKind: 'orchestrator',
      compactedKinds: [],
    } as const;

    expect(PromptRunContextEvidenceProjection.compactionTraceStep(skippedInput)).toEqual({
      kind: 'skip',
      reason: 'no_context_compaction',
    });
    expect(PromptRunContextEvidenceProjection.compactionTrace(skippedInput)).toBeUndefined();
  });
});
