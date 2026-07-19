import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { WorkArea } from '../../../../domain/preset/work-area.js';
import type { WorkflowObservation } from '../../../../domain/quality/workflow-observation.js';
import type { WorkflowQualityProfile } from '../../../../domain/quality/workflow-quality-profile.js';
import type { AgentTraceEvent } from '../../../../domain/trace/agent-trace.js';
import type { WorkflowDeclaration } from '../../../../domain/workflow-declaration/workflow-declaration.js';
import { findEntryAgentId } from '../../../../domain/workflow-declaration/workflow-routing.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../../application/runtime-filesystem-sandbox.js';
import type { RuntimeToolProjection } from '../../../../application/runtime-tool-projection.js';
import type { Agent, MCPServerStdio, MCPServerStreamableHttp } from '@openai/agents';
import type {
  MCPServerConfig,
  AgentRuntimeContext,
  WorkflowStreamEvent,
  GuardedWorkflowResult,
} from './types.js';
import { resolveMcpServers } from './mcp-server-registry.js';
import { createBaseAgent, withWorkScope, withHandoffs } from './agent-factory.js';
import type { WorkScopeContext } from './agent-factory.js';
import { buildHandoffs } from './handoff-builder.js';
import { toOutputGuardrail } from './quality-gate-adapter.js';
import type { CompiledWorkflow } from './workflow-runner.js';
import { streamWorkflow, runWorkflow } from './workflow-runner.js';
import { registerQualityObserver, registerPendingRun } from './quality-observer.js';

// 세 단계를 조합하여 WorkflowDeclaration[]과 AgentDefinition[]에서
// 실행 가능한 에이전트 그래프를 완성한다
export const compileWorkflow = async (
  declarations: WorkflowDeclaration[],
  agentDefs: AgentDefinition[],
  model: string,
  mcpServers: (MCPServerStdio | MCPServerStreamableHttp)[],
  scopeContext: WorkScopeContext,
  qualityProfiles?: WorkflowQualityProfile[],
): Promise<CompiledWorkflow & { close: () => Promise<void> }> => {
  // 1. 각 AgentDefinition → createBaseAgent() → withWorkScope()
  const agentMap = new Map<string, Agent<AgentRuntimeContext>>();
  for (const def of agentDefs) {
    const base = createBaseAgent(def, model, mcpServers);
    const scoped = withWorkScope(base, scopeContext);
    agentMap.set(def.id, scoped);
  }

  // 2. WorkflowDeclaration → handoff() 연결
  const handoffsMap = buildHandoffs(declarations, agentMap);

  // 3. QualityGate → OutputGuardrail 변환 (프로필에서 활성 게이트 로드)
  for (const def of agentDefs) {
    const profile = qualityProfiles?.find(p =>
      declarations.some(
        d => (d.fromAgentId === def.id || d.toAgentId === def.id) && d.id === p.declarationId,
      ),
    );
    const gates = profile?.gates ?? [];
    const guardrails = gates.map(toOutputGuardrail);
    const handoffs = handoffsMap.get(def.id) ?? [];
    const compiled = withHandoffs(agentMap.get(def.id)!, handoffs, guardrails);
    agentMap.set(def.id, compiled);
  }

  // 4. entryAgent 결정: 도메인 라우팅 함수 사용 (inbound 없는 에이전트)
  const entryId = findEntryAgentId(declarations, agentDefs);
  const entryAgent = agentMap.get(entryId!)!;

  const declarationsById = new Map(declarations.map(d => [d.id, d]));

  return {
    entryAgent,
    declarationsById,
    close: async () => {},
  };
};

export type OpenAIWorkflowEngine = {
  stream: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
    declarationId?: string,
  ) => AsyncIterable<WorkflowStreamEvent>;
  run: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
    declarationId?: string,
  ) => Promise<GuardedWorkflowResult>;
};

// WorkflowStreamEvent → AgentTraceEvent 번역 (런타임 중립 정규화)
function toTraceEvent(event: WorkflowStreamEvent, ts: number): AgentTraceEvent | null {
  switch (event.kind) {
    case 'reasoning_delta':
      return { kind: 'reasoning_step', agentId: event.agentId, summary: event.delta, ts };
    case 'tool_called':
      return {
        kind: 'tool_call',
        agentId: event.agentId,
        toolName: event.toolName,
        status: 'pending',
        ts,
      };
    case 'handoff_initiated':
      return { kind: 'handoff', fromAgentId: event.fromAgentId, toAgentId: event.toAgentId, ts };
    default:
      return null;
  }
}

export const createOpenAIWorkflowEngine = (input: {
  agents: AgentDefinition[];
  declarations: WorkflowDeclaration[];
  model: string;
  mcpRegistry: MCPServerConfig[];
  scopeContext: WorkScopeContext;
  runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
  runtimeToolProjection?: RuntimeToolProjection;
  workAreas?: WorkArea[];
  qualityProfiles?: WorkflowQualityProfile[];
  // 품질 관찰 콜백 — engine.ts composition root에서 recordWorkflowObservation use-case와 연결
  onObservation?: (obs: WorkflowObservation) => void;
  // 실행 트레이스 콜백 — engine.ts composition root에서 recordExecutionTrace use-case와 연결
  onTraceInit?: (runId: string) => void;
  onTraceEvent?: (runId: string, event: AgentTraceEvent) => void;
  onTraceComplete?: (runId: string) => void;
}): OpenAIWorkflowEngine => {
  let workflowPromise: ReturnType<typeof compileWorkflow> | null = null;

  // onObservation이 제공된 경우 전역 TracingProcessor 등록
  // registerPendingRun()을 통해 run별 declarationId 매핑을 주입한다
  if (input.onObservation) {
    registerQualityObserver(input.onObservation);
  }

  const getWorkflow = async (): ReturnType<typeof compileWorkflow> => {
    if (!workflowPromise) {
      const { active: mcpServers } = await resolveMcpServers(
        [...new Set(input.agents.flatMap(a => a.mcps))],
        input.mcpRegistry,
        input.runtimeSandbox,
        input.runtimeToolProjection,
      );
      workflowPromise = compileWorkflow(
        input.declarations,
        input.agents,
        input.model,
        mcpServers,
        input.scopeContext,
        input.qualityProfiles,
      );
    }
    return workflowPromise;
  };

  const makeCtx = (
    partial: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
  ): AgentRuntimeContext => ({
    ...partial,
    coordinationCount: 0,
    sessionStartedAt: new Date(),
  });

  const primaryPolicy = input.declarations[0]?.policy ?? {
    maxSessionWait: '4h' as const,
    maxCoordination: 3 as const,
  };

  // 고유한 runId 생성 — traceOptions.traceId로 사용되어 TracingProcessor가
  // declarationId와 매핑할 수 있게 한다 (quality-observer.registerPendingRun)
  const makeRunId = () => `openai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    stream: (entryInput, partialCtx, declarationId) => {
      return {
        [Symbol.asyncIterator]: async function* () {
          const runId = makeRunId();
          if (declarationId && input.onObservation) {
            registerPendingRun(runId, declarationId);
          }
          input.onTraceInit?.(runId);

          const workflow = await getWorkflow();
          for await (const event of streamWorkflow(
            workflow,
            entryInput,
            makeCtx(partialCtx),
            primaryPolicy,
            runId,
          )) {
            const traceEvent = toTraceEvent(event, Date.now());
            if (traceEvent) input.onTraceEvent?.(runId, traceEvent);

            if (event.kind === 'workflow_completed') {
              input.onTraceComplete?.(runId);
            }

            yield event;
          }
        },
      };
    },

    run: async (entryInput, partialCtx, declarationId) => {
      const runId = makeRunId();
      if (declarationId && input.onObservation) {
        registerPendingRun(runId, declarationId);
      }
      const workflow = await getWorkflow();
      return runWorkflow(workflow, entryInput, makeCtx(partialCtx), primaryPolicy, runId);
    },
  };
};
