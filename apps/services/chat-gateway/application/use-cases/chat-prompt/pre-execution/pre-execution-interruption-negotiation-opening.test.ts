import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  NegotiationSession,
  RunNegotiationSessionInput,
} from '@collab/feature-agent-runtime/inbound';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PreExecutionInterruptionNegotiationOpening,
} from './pre-execution-interruption-negotiation-opening.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Continue safely',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Continue safely',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Runtime preparation',
  purpose: 'prepare runtime',
  instruction: 'prepare',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

function negotiatedSession(input: RunNegotiationSessionInput): NegotiationSession {
  return {
    id: input.id,
    requestRefId: input.requestRefId,
    orchestratorRunId: input.orchestratorRunId,
    subAgentRunIds: input.subAgentRuns.map(run => run.id),
    kind: input.trigger.kind,
    status: 'open',
    title: input.trigger.title,
    summary: input.trigger.summary,
    decisionOwner: 'user',
    participants: [],
    rounds: [],
    responses: [],
    recommendedAction: 'request_context',
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('PreExecutionInterruptionNegotiationOpening', () => {
  it('opens a handoff review negotiation through the shared negotiation session opening', () => {
    const client = { emit: vi.fn() };
    const runNegotiationSession = { conduct: vi.fn(negotiatedSession) };
    const negotiations = { open: vi.fn(session => session) };
    const runs = { emitRunTrace: vi.fn() };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
    };

    const session = PreExecutionInterruptionNegotiationOpening.from({
      client,
      runNegotiationSession,
      negotiations,
      runs: runs as never,
      clientPublisher,
    }).open({
      requestRef,
      orchestratorRun,
      subAgentRun,
      handoffReviewRequest: {
        title: '핸드오프 컨텍스트 검토',
        summary: 'handoff context needs review',
        kind: 'handoff_review',
        requestedPermissions: ['handoff.review'],
        risks: ['stale context'],
      },
    });

    expect(runNegotiationSession.conduct).toHaveBeenCalledWith(expect.objectContaining({
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      primarySubAgentRunId: 'sub-1',
      trigger: expect.objectContaining({
        kind: 'handoff_review',
        requestedPermissions: ['handoff.review'],
        risks: ['stale context'],
      }),
    }));
    expect(negotiations.open).toHaveBeenCalledWith(session);
    expect(clientPublisher.negotiationSessionStarted).toHaveBeenCalledWith(client, session);
    expect(clientPublisher.coordinationRequested).toHaveBeenCalledOnce();
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      type: 'guardrail',
      summary: expect.stringContaining('Agent negotiation opened'),
    }));
  });
});
