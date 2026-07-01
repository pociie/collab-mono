import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  NegotiationSession,
  RunNegotiationSessionInput,
} from '@collab/feature-agent-runtime/inbound';
import {
  openNegotiationSession,
} from './negotiation-session-opening.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Please edit files',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Please edit files',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

function subAgentRun(id: string, label: string): SubAgentRun {
  return {
    id,
    orchestratorRunId: 'orch-1',
    label,
    purpose: 'test',
    instruction: 'test',
    status: 'running',
    contextRefs: [],
    createdAt: 1,
    output: {
      kind: 'text',
      summary: `${label} output`,
      content: 'done',
    },
  };
}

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
    participants: input.subAgentRuns.map(run => ({
      runId: run.id,
      label: run.label,
      role: 'sub_agent',
    })),
    rounds: [],
    responses: [],
    recommendedAction: 'promote_to_approval',
    consensus: input.consensus,
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('openNegotiationSession', () => {
  it('opens a session once per participating run and publishes coordination and trace events', () => {
    const primaryRun = subAgentRun('sub-1', 'Primary');
    const companionRun = subAgentRun('sub-2', 'Companion');
    const runNegotiationSession = {
      conduct: vi.fn(negotiatedSession),
    };
    const negotiations = {
      open: vi.fn(session => session),
    };
    const runs = {
      emitRunTrace: vi.fn(),
    };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
    };
    const client = {
      emit: vi.fn(),
    };

    const session = openNegotiationSession({
      runNegotiationSession,
      negotiations,
      runs,
      clientPublisher,
      sessionId: () => 'nego-fixed',
      client,
      requestRef,
      orchestratorRun,
      primaryRun,
      subAgentRuns: [primaryRun, companionRun],
      title: '워크스페이스 파일 작성 권한 조정',
      summary: '파일 작성 권한이 필요합니다.',
      kind: 'permission_gate',
      requestedPermissions: ['workspace.edit'],
      risks: ['파일 변경 전 승인이 필요합니다.'],
    });

    expect(session.id).toBe('nego-fixed');
    expect(runNegotiationSession.conduct).toHaveBeenCalledWith(expect.objectContaining({
      id: 'nego-fixed',
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      primarySubAgentRunId: 'sub-1',
      subAgentRuns: [
        expect.objectContaining({ id: 'sub-1', label: 'Primary' }),
        expect.objectContaining({ id: 'sub-2', label: 'Companion' }),
      ],
      trigger: expect.objectContaining({
        kind: 'permission_gate',
        requestedPermissions: ['workspace.edit'],
      }),
    }));
    expect(session.subAgentRunIds).toEqual(['sub-1', 'sub-2']);
    expect(negotiations.open).toHaveBeenCalledWith(session);
    expect(clientPublisher.negotiationSessionStarted).toHaveBeenCalledWith(client, session);
    expect(clientPublisher.coordinationRequested).toHaveBeenCalledWith(client, expect.objectContaining({
      id: session.id,
      kind: 'permission_gate',
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'running',
    }));
  });
});
