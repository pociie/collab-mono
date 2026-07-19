import type { WorkflowObservation } from '../../../../domain/quality/workflow-observation.js';
import type { ExecutionPolicy } from '../../../../domain/workflow-declaration/execution-policy.js';
import type {
  AgentRuntimeContext,
  WorkflowStreamEvent,
  GuardedWorkflowResult,
} from '../openai-agents/types.js';
import type { CompiledOrchestration } from './types.js';
import { checkPolicy, incrementCoordination } from '../openai-agents/execution-policy-guard.js';

export type WorkflowRunOptions = {
  declarationId?: string;
  onObservation?: (obs: WorkflowObservation) => void;
};

// graph.stream() / swarm.stream() → WorkflowStreamEvent
// metrics.md WORKFLOW: step 이벤트 인라인 누적 → onObservation 콜백으로 품질 루프 연결
export async function* streamStrandsWorkflow(
  orchestration: CompiledOrchestration,
  entryInput: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
  options?: WorkflowRunOptions,
): AsyncGenerator<WorkflowStreamEvent> {
  const violation = checkPolicy(ctx, policy);
  if (violation) {
    yield { kind: 'policy_exceeded', reason: violation.kind };
    return;
  }

  const maxSteps = policy.maxCoordination === 'unlimited' ? undefined : policy.maxCoordination * 5;

  // 관찰 누적 (guideline.md §3 실행 경로, §4 도구 사용 품질, §7 비용·성능)
  const runId = `strands-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const capturedAt = new Date();
  const startMs = Date.now();
  let agentTurns = 0,
    toolCalls = 0,
    failedToolCalls = 0;
  let handoffs = 0,
    totalTokens = 0;
  const guardrailRejections = 0;
  let outcome: WorkflowObservation['outcome'] = 'completed';

  try {
    const orchestrator = orchestration.orchestrator;
    const stream = orchestrator.stream(entryInput, { maxSteps } as never);

    for await (const event of stream as AsyncIterable<unknown>) {
      const e = event as {
        type?: string;
        agent?: { name?: string };
        event?: unknown;
        result?: unknown;
      };

      if (e.type === 'afterInvocationEvent') {
        agentTurns += 1;
        const agentId = e.agent?.name ?? '';
        yield { kind: 'agent_started', agentId };

        ctx = incrementCoordination(ctx);
        const v = checkPolicy(ctx, policy);
        if (v) {
          yield { kind: 'policy_exceeded', reason: v.kind };
          outcome = 'policy_exceeded';
          return;
        }
      } else if (e.type === 'modelStreamUpdateEvent') {
        const inner = e.event as { type?: string; delta?: { text?: string } } | undefined;
        if (inner?.delta?.text) {
          // 토큰 추정: Strands SDK는 직접 토큰 수를 제공하지 않음 (character / 4)
          totalTokens += Math.ceil(inner.delta.text.length / 4);
          yield { kind: 'text_delta', agentId: e.agent?.name ?? '', delta: inner.delta.text };
        }
      } else if (e.type === 'toolResultEvent') {
        toolCalls += 1;
        const result = (e as unknown as { result?: { status?: string } }).result;
        if (result?.status === 'error') failedToolCalls += 1;
        const toolName =
          (e as unknown as { toolUse?: { name?: string } }).toolUse?.name ?? 'unknown';
        yield { kind: 'tool_called', agentId: e.agent?.name ?? '', toolName };
      } else if (e.type === 'nodeResultEvent') {
        // Graph 노드 전환 = handoff (guideline.md §3 handoff count)
        handoffs += 1;
        const fromId = (e as unknown as { from?: string }).from ?? '';
        const toId = (e as unknown as { to?: string }).to ?? '';
        yield { kind: 'handoff_initiated', fromAgentId: fromId, toAgentId: toId };
      }
    }

    yield { kind: 'workflow_completed', finalOutput: '' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('maxsteps') || msg.toLowerCase().includes('max_steps')) {
      outcome = 'policy_exceeded';
      yield { kind: 'policy_exceeded', reason: 'max_coordination' };
    } else {
      outcome = 'error';
      yield { kind: 'workflow_completed', finalOutput: '' };
    }
  } finally {
    if (options?.onObservation) {
      options.onObservation({
        runId,
        declarationId: options.declarationId ?? orchestration.entryAgentId ?? '',
        capturedAt,
        spans: {
          agentTurns,
          toolCalls,
          failedToolCalls,
          handoffs,
          guardrailRejections,
          totalTokens,
          durationMs: Date.now() - startMs,
          reasoningSteps: 0,
        },
        outcome,
      });
    }
  }
}

export const runStrandsWorkflow = async (
  orchestration: CompiledOrchestration,
  entryInput: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
  options?: WorkflowRunOptions,
): Promise<GuardedWorkflowResult> => {
  let finalOutput = '';

  for await (const event of streamStrandsWorkflow(
    orchestration,
    entryInput,
    ctx,
    policy,
    options,
  )) {
    if (event.kind === 'policy_exceeded') return { kind: 'policy_exceeded', reason: event.reason };
    if (event.kind === 'approval_required')
      return { kind: 'approval_required', declarationId: event.declarationId };
    if (event.kind === 'workflow_completed') finalOutput = event.finalOutput;
  }

  return { kind: 'completed', finalOutput };
};
