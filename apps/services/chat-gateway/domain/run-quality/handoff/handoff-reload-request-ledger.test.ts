import { describe, expect, it } from 'vitest';
import { HandoffReloadRequestLedger } from './handoff-reload-request-ledger.js';

describe('HandoffReloadRequestLedger', () => {
  it('records reload requests from traces with domain defaults', () => {
    const ledger = new HandoffReloadRequestLedger();

    const evaluations = ledger.prepareEvidenceGateEvaluations([{
      runId: 'run-1',
      ts: Date.parse('2026-01-01T00:00:00.000Z'),
      type: 'handoff_reload_requested',
      status: 'running',
      summary: 'Need workspace evidence',
      detail: {
        requestId: 'reload-1',
        packageId: 'handoff-1',
        stateId: 'state-1',
        severity: 'blocking',
        missingEvidence: ['workspace_file'],
      },
    }]);

    expect(evaluations).toEqual([]);
    expect(ledger.all()).toMatchObject([{
      id: 'reload-1',
      handoffPackageId: 'handoff-1',
      continuationStateId: 'state-1',
      runId: 'run-1',
      severity: 'blocking',
      reason: 'missing_evidence',
      summary: 'Need workspace evidence',
      missingEvidence: ['workspace_file'],
      reloadPlan: {
        requiredContextKinds: [],
        includeRefs: [],
        excludeRefs: [],
        preferLatestHandoff: true,
        requireOperatorReview: true,
      },
      status: 'open',
      createdAt: '2026-01-01T00:00:00.000Z',
    }]);
  });

  it('applies loaded traces after requested traces in the same batch', () => {
    const ledger = new HandoffReloadRequestLedger();

    ledger.prepareEvidenceGateEvaluations([{
      runId: 'run-1',
      ts: 1000,
      type: 'handoff_reload_requested',
      status: 'running',
      summary: 'Need latest context',
      detail: {
        requestId: 'reload-1',
        missingEvidence: ['latest context'],
      },
    }, {
      runId: 'run-1',
      ts: 1100,
      type: 'handoff_reload_loaded',
      status: 'success',
      summary: 'Loaded latest context',
      detail: {
        requestIds: ['reload-1'],
        resultingHandoffPackageId: 'handoff-2',
      },
    }]);

    ledger.recordEvidenceGateReloadRequests([], [{
      runId: 'run-1',
      ts: 1100,
      type: 'handoff_reload_loaded',
      status: 'success',
      summary: 'Loaded latest context',
      detail: {
        requestIds: ['reload-1'],
        resultingHandoffPackageId: 'handoff-2',
      },
    }]);

    expect(ledger.all()).toMatchObject([{
      id: 'reload-1',
      status: 'loaded',
      suggestedHandoffUpdate: {
        fields: ['Context'],
        reason: 'Loaded by handoff-2',
      },
    }]);
  });

  it('prepares handoff package evidence gate evaluations from handoff traces', () => {
    const ledger = new HandoffReloadRequestLedger();

    const evaluations = ledger.prepareEvidenceGateEvaluations([{
      runId: 'run-1',
      ts: 1000,
      type: 'handoff',
      status: 'success',
      summary: 'handoff ready',
      detail: {
        handoffPackage: {
          id: 'handoff-1',
          workflowDeclarationId: 'flow-1',
          status: 'needs_context',
          initialContextRefs: [{ id: 'ctx-1', kind: 'workspace_file' }],
        },
      },
    }, {
      runId: 'run-1',
      ts: 1100,
      type: 'guardrail',
      status: 'failed',
      summary: 'validateHandoffPackage failed',
      detail: { missingEvidence: ['ctx-2'] },
    }]);

    expect(evaluations).toHaveLength(1);
    expect(evaluations[0]?.handoffPackage).toMatchObject({
      id: 'handoff-1',
      workflowDeclarationId: 'flow-1',
      status: 'needs_context',
    });
    expect(evaluations[0]?.traces).toEqual([{
      type: 'handoff',
      status: 'success',
      summary: 'handoff ready',
      detail: {
        handoffPackage: {
          id: 'handoff-1',
          workflowDeclarationId: 'flow-1',
          status: 'needs_context',
          initialContextRefs: [{ id: 'ctx-1', kind: 'workspace_file' }],
        },
      },
    }, {
      type: 'guardrail',
      status: 'failed',
      summary: 'validateHandoffPackage failed',
      detail: { missingEvidence: ['ctx-2'] },
    }]);
  });
});
