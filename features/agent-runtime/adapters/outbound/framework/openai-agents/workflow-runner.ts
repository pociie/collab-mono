import { run } from '@openai/agents';
import type { Agent } from '@openai/agents';
import type { ExecutionPolicy } from '../../../../domain/workflow-declaration/execution-policy.js';
import type { WorkflowDeclaration } from '../../../../domain/workflow-declaration/workflow-declaration.js';
import type { AgentRuntimeContext, WorkflowStreamEvent, GuardedWorkflowResult } from './types.js';
import { checkPolicy, incrementCoordination } from './execution-policy-guard.js';

export type CompiledWorkflow = {
  entryAgent: Agent<AgentRuntimeContext>;
  declarationsById: Map<string, WorkflowDeclaration>;
};

// runId: SDK run()에 traceOptions.traceId로 전달하여 TracingProcessor가
// registerPendingRun에 등록된 declarationId와 매핑할 수 있게 한다
export async function* streamWorkflow(
  workflow: CompiledWorkflow,
  input: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
  runId?: string,
): AsyncIterable<WorkflowStreamEvent> {
  const violation = checkPolicy(ctx, policy);
  if (violation) {
    yield { kind: 'policy_exceeded', reason: violation.kind };
    return;
  }

  const stream = await run(workflow.entryAgent, input, {
    stream: true,
    context: ctx,
    maxTurns: policy.maxCoordination === 'unlimited' ? 50 : policy.maxCoordination * 10,
    ...(runId ? { traceOptions: { traceId: runId } } : {}),
  });

  let currentAgentId = '';

  try {
    for await (const event of stream) {
      if (event.type === 'agent_updated_stream_event') {
        currentAgentId = event.agent.name;
        yield { kind: 'agent_started', agentId: currentAgentId };

        ctx = incrementCoordination(ctx);
        const v = checkPolicy(ctx, policy);
        if (v) {
          yield { kind: 'policy_exceeded', reason: v.kind };
          return;
        }
      } else if (event.type === 'run_item_stream_event') {
        const item = event.item;

        if (event.name === 'handoff_occurred') {
          const fromId = (item as { agent?: { name?: string } }).agent?.name ?? currentAgentId;
          yield { kind: 'handoff_initiated', fromAgentId: fromId, toAgentId: '' };
        } else if (event.name === 'tool_called') {
          const toolName = (item as { rawItem?: { name?: string } }).rawItem?.name ?? 'unknown';
          yield { kind: 'tool_called', agentId: currentAgentId, toolName };
        }
      } else if (event.type === 'raw_model_stream_event') {
        const raw = event.data as {
          type?: string;
          delta?: { type?: string; text?: string; thinking?: string };
        };
        if (raw.type === 'content_block_delta') {
          if (raw.delta?.text) {
            yield { kind: 'text_delta', agentId: currentAgentId, delta: raw.delta.text };
          } else if (raw.delta?.type === 'thinking_delta' && raw.delta.thinking) {
            yield { kind: 'reasoning_delta', agentId: currentAgentId, delta: raw.delta.thinking };
          }
        }
      }
    }

    const result = await stream.finalOutput;
    yield { kind: 'workflow_completed', finalOutput: typeof result === 'string' ? result : JSON.stringify(result) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('max_turns') || msg.includes('MaxTurns')) {
      yield { kind: 'policy_exceeded', reason: 'max_coordination' };
    } else {
      yield { kind: 'workflow_completed', finalOutput: '' };
    }
  }
}

export const runWorkflow = async (
  workflow: CompiledWorkflow,
  input: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
  runId?: string,
): Promise<GuardedWorkflowResult> => {
  for await (const event of streamWorkflow(workflow, input, ctx, policy, runId)) {
    if (event.kind === 'policy_exceeded') return { kind: 'policy_exceeded', reason: event.reason };
    if (event.kind === 'approval_required') return { kind: 'approval_required', declarationId: event.declarationId };
    if (event.kind === 'workflow_completed') return { kind: 'completed', finalOutput: event.finalOutput };
  }
  return { kind: 'completed', finalOutput: '' };
};
