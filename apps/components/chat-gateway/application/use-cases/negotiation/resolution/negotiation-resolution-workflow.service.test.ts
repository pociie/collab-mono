import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import { describe, expect, it } from 'vitest';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatPromptClientPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  NegotiationResolutionWorkflowService,
} from './negotiation-resolution-workflow.service.js';
import type {
  NegotiationWorkflowRunPort,
} from '../settlement/coordination-resolution-settlement.js';

type Client = {
  events: Array<{ event: string; payload: unknown }>;
  emit(event: string, payload: unknown): void;
};

const publisher: ChatPromptClientPublisher = {
  replyStarted() {},
  replyError(client: ChatPromptClientPort, input) {
    (client as Client).events.push({
      event: 'chat_reply_error',
      payload: {
        message: input.message,
        requestRef: input.requestRef,
        taskRef: input.taskRef ? { ...input.taskRef, status: 'failed' } : undefined,
      },
    });
  },
  replyDelta() {},
  reasoningDelta() {},
  traceEvent() {},
  streamEvent() {},
  approvalRequested() {},
  approvalUpdated() {},
  negotiationSessionStarted() {},
  negotiationSessionUpdated() {},
  coordinationRequested() {},
  coordinationUpdated() {},
  coordinationResolved() {},
  runStatusSnapshot() {},
  replyCompleted(client: ChatPromptClientPort, input) {
    (client as Client).events.push({
      event: 'chat_reply',
      payload: {
        content: input.content,
        requestRef: input.requestRef,
        taskRef: input.taskRef ? { ...input.taskRef, status: 'completed' } : undefined,
        completedAt: input.completedAt,
      },
    });
  },
};

function client(): Client {
  return {
    events: [],
    emit(event, payload) {
      this.events.push({ event, payload });
    },
  };
}

function session(overrides: Partial<CoordinationNegotiationSessionRecord> = {}): CoordinationNegotiationSessionRecord {
  return {
    id: 'nego-1',
    requestRefId: 'req-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    kind: 'context_request',
    status: 'resolved',
    title: '추가 컨텍스트 필요',
    summary: '대상 문서가 필요합니다.',
    decisionOwner: 'orchestrator',
    participants: [],
    rounds: [],
    responses: [],
    recommendedAction: 'request_context',
    consensus: {
      agreementScore: 0.3,
      quorumStatus: 'not_met',
      dissentCount: 0,
      unresolvedRisks: [],
      decision: 'request_context',
      recommendations: ['docs 디렉터리를 @ 컨텍스트로 추가하세요.'],
    },
    createdAt: 1000,
    updatedAt: 2000,
    resolvedAt: 2000,
    ...overrides,
  };
}

function runPort(input?: {
  orchestrator?: Partial<OrchestratorRun>;
  sub?: Partial<SubAgentRun>;
}): NegotiationWorkflowRunPort<Client> & {
  traces: RunTraceEvent[];
  cancelled: string[];
  orchestrator?: OrchestratorRun;
  sub?: SubAgentRun;
} {
  const port = {
    traces: [] as RunTraceEvent[],
    cancelled: [] as string[],
    orchestrator: {
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: 'docs 작성',
      status: 'running',
      contextRefs: [],
      subAgentRunIds: ['sub-1'],
      createdAt: 1000,
      ...input?.orchestrator,
    } satisfies OrchestratorRun,
    sub: {
      id: 'sub-1',
      orchestratorRunId: 'orch-1',
      label: 'Context Reviewer',
      purpose: '검토',
      instruction: '컨텍스트 확인',
      status: 'running',
      contextRefs: [],
      createdAt: 1000,
      ...input?.sub,
    } satisfies SubAgentRun,
    getSubAgentRun(id: string) {
      return id === this.sub?.id ? this.sub : undefined;
    },
    getOrchestratorRun(id: string) {
      return id === this.orchestrator?.id ? this.orchestrator : undefined;
    },
    markCancelled(id: string) {
      this.cancelled.push(id);
    },
    updateSubAgentRun(_client: Client, run: SubAgentRun, patch: SubAgentRunPatch) {
      this.sub = { ...run, ...patch };
      return this.sub;
    },
    updateOrchestratorRun(_client: Client, run: OrchestratorRun, patch: OrchestratorRunPatch) {
      this.orchestrator = { ...run, ...patch };
      return this.orchestrator;
    },
    emitRunTrace(_client: Client, event: RunTraceEventDraft) {
      const trace = { ...event, id: `trace-${this.traces.length}`, ts: 1234 };
      this.traces.push(trace);
      return trace;
    },
  };
  return port;
}

function service(): NegotiationResolutionWorkflowService {
  return new NegotiationResolutionWorkflowService(publisher, {
    now: () => 345678,
  });
}

describe('NegotiationResolutionWorkflowService', () => {
  it('turns request_context resolution into a chat reply and completed run output', () => {
    const svc = service();
    const c = client();
    const runs = runPort();

    svc.apply(c, { session: session(), approved: true }, runs);

    expect(runs.sub).toMatchObject({
      status: 'completed',
      completedAt: 345678,
      output: {
        kind: 'text',
        data: { coordinationId: 'nego-1', negotiationSessionId: 'nego-1', action: 'request_context' },
      },
    });
    expect(runs.orchestrator).toMatchObject({
      status: 'completed',
      completedAt: 345678,
      finalAnswer: expect.stringContaining('추가 컨텍스트'),
    });
    expect(c.events).toContainEqual(expect.objectContaining({
      event: 'chat_reply',
      payload: expect.objectContaining({
        content: expect.stringContaining('docs 디렉터리'),
      }),
    }));
  });

  it('loads coordination responses as continuation evidence when request_context is resolved after user input', () => {
    const svc = service();
    const c = client();
    const runs = runPort();

    const result = svc.apply(c, {
      session: session({
        responses: [{
          id: 'response-1',
          responderId: 'user-1',
          response: {
            direction: 'resources/plan 과 metrix-observer public report를 근거로 사용해줘.',
          },
          createdAt: 2500,
        }],
      }),
      approved: true,
    }, runs);

    expect(runs.traces).toContainEqual(expect.objectContaining({
      type: 'continuation_loaded',
      status: 'success',
      summary: 'Coordination response loaded as continuation evidence: nego-1',
      detail: expect.objectContaining({
        type: 'coordination_response_loaded',
        continuationCommand: expect.objectContaining({
          kind: 'resume_with_context_evidence',
          status: 'ready',
          evidenceKind: 'coordination_response',
        }),
      }),
    }));
    expect(runs.sub?.output?.data).toMatchObject({
      coordinationId: 'nego-1',
      action: 'request_context',
      continuationCommand: {
        kind: 'resume_with_context_evidence',
        status: 'ready',
      },
    });
    expect(result.continuationCommand).toMatchObject({
      kind: 'resume_with_context_evidence',
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
      coordinationId: 'nego-1',
    });
    expect(runs.orchestrator?.finalAnswer).toContain('조정 응답을 보완 컨텍스트로 반영했습니다.');
    expect(runs.orchestrator?.finalAnswer).not.toContain('작업을 계속하려면 추가 컨텍스트가 필요합니다.');
  });

  it('rejects and cancels orchestrator/subagent runs when user rejects negotiation', () => {
    const svc = service();
    const c = client();
    const runs = runPort();

    svc.apply(c, {
      session: session({ recommendedAction: 'promote_to_approval' }),
      approved: false,
    }, runs);

    expect(runs.cancelled).toEqual(['orch-1', 'sub-1']);
    expect(runs.orchestrator).toMatchObject({ status: 'cancelled' });
    expect(runs.sub).toMatchObject({
      status: 'cancelled',
      completedAt: 345678,
      output: { kind: 'error' },
    });
    expect(c.events).toContainEqual(expect.objectContaining({
      event: 'chat_reply_error',
    }));
  });

  it('keeps promote_to_approval as an approval-gate transition without closing runs', () => {
    const svc = service();
    const c = client();
    const runs = runPort();

    svc.apply(c, {
      session: session({ recommendedAction: 'promote_to_approval' }),
      approved: true,
    }, runs);

    expect(runs.orchestrator?.status).toBe('running');
    expect(runs.sub?.status).toBe('running');
    expect(c.events).toEqual([]);
    expect(runs.traces[0]).toMatchObject({
      type: 'guardrail',
      status: 'success',
      summary: 'Coordination resolved: promote_to_approval',
    });
  });

  it('applies scope-change resolutions through the action handler map', () => {
    const svc = service();
    const c = client();
    const runs = runPort();

    svc.apply(c, {
      session: session({ recommendedAction: 'apply_scope_change' }),
      approved: true,
    }, runs);

    expect(runs.sub).toMatchObject({
      status: 'completed',
      completedAt: 345678,
      output: {
        kind: 'text',
        data: { coordinationId: 'nego-1', action: 'apply_scope_change' },
      },
    });
    expect(runs.orchestrator?.status).toBe('running');
    expect(c.events).toContainEqual(expect.objectContaining({
      event: 'chat_reply',
      payload: expect.objectContaining({
        content: expect.stringContaining('작업 범위 수정을 수락했습니다'),
      }),
    }));
  });
});
