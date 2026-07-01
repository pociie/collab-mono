import { describe, expect, it } from 'vitest';
import {
  PromptRunCoordinationResponseEvidence,
} from './prompt-run-coordination-response-evidence.js';

describe('PromptRunCoordinationResponseEvidence', () => {
  it('creates context evidence trace for the primary sub-agent run', () => {
    const evidence = PromptRunCoordinationResponseEvidence.from({
      session: {
        id: 'coordination-1',
        requestRefId: 'request-1',
        subAgentRunIds: ['sub-1', 'sub-2'],
      },
      responderId: 'user-1',
      response: { optionId: 'request_context' },
    });

    expect(evidence.primaryRunTrace()).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'context_resolved',
      status: 'running',
      summary: 'Coordination response recorded as context evidence: coordination-1',
      detail: {
        type: 'context_evidence_candidate',
        kind: 'coordination_response',
        materializationStatus: 'candidate',
        coordinationId: 'coordination-1',
        requestRefId: 'request-1',
        responderId: 'user-1',
        response: { optionId: 'request_context' },
      },
    });
  });

  it('does not create a run trace when the session has no sub-agent run', () => {
    const evidence = PromptRunCoordinationResponseEvidence.from({
      session: {
        id: 'coordination-1',
        requestRefId: 'request-1',
        subAgentRunIds: [],
      },
      responderId: 'user-1',
      response: { note: 'more context' },
    });

    expect(evidence.primaryRunTrace()).toBeUndefined();
  });
});
