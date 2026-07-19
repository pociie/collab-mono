import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { WorkflowObservation } from '../../../../domain/quality/workflow-observation.js';
import type { WorkflowDeclaration } from '../../../../domain/workflow-declaration/workflow-declaration.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../../application/runtime-filesystem-sandbox.js';
import type { RuntimeToolProjection } from '../../../../application/runtime-tool-projection.js';
import type { Agent as StrandsAgent } from '@strands-agents/sdk';
import type {
  MCPServerConfig,
  AgentRuntimeContext,
  WorkflowStreamEvent,
  GuardedWorkflowResult,
} from '../openai-agents/types.js';
import type { StrandsModelConfig, CompiledStrandsWorkflow } from './types.js';
import { resolveModel } from './model-registry.js';
import { resolveMcpClients } from './mcp-client-registry.js';
import { createStrandsAgent, withStrandsWorkScope } from './agent-factory.js';
import { buildOrchestration } from './workflow-builder.js';
import { streamStrandsWorkflow, runStrandsWorkflow } from './workflow-runner.js';
import type { WorkScopeContext } from '../openai-agents/agent-factory.js';

export const compileStrandsWorkflow = async (
  declarations: WorkflowDeclaration[],
  agentDefs: AgentDefinition[],
  modelConfig: StrandsModelConfig,
  mcpRegistry: MCPServerConfig[],
  scopeContext: WorkScopeContext,
  runtimeSandbox?: RuntimeFilesystemSandboxPolicy,
  runtimeToolProjection?: RuntimeToolProjection,
): Promise<CompiledStrandsWorkflow> => {
  const model = resolveModel(modelConfig);

  // MCP 클라이언트 연결 (에이전트 전체 공유)
  const allMcpNames = [...new Set(agentDefs.flatMap(a => a.mcps))];
  const { active: mcpClients, disconnect } = await resolveMcpClients(
    allMcpNames,
    mcpRegistry,
    runtimeSandbox,
    runtimeToolProjection,
  );

  // AgentDefinition → Strands Agent
  const agentMap = new Map<string, StrandsAgent>();
  for (const def of agentDefs) {
    const base = createStrandsAgent(def, model, mcpClients);
    const scoped = withStrandsWorkScope(base, scopeContext);
    agentMap.set(def.id, scoped);
  }

  const maxCoordination = declarations[0]?.policy.maxCoordination ?? 3;
  // buildOrchestration에 agentDefs 전달 (도메인 라우팅 함수 사용)
  const orchestration = buildOrchestration(declarations, agentDefs, agentMap, maxCoordination);

  return {
    orchestration,
    agentMap,
    close: disconnect,
  };
};

export type StrandsWorkflowEngine = {
  stream: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
    declarationId?: string,
  ) => AsyncGenerator<WorkflowStreamEvent>;
  run: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
    declarationId?: string,
  ) => Promise<GuardedWorkflowResult>;
};

export const createStrandsWorkflowEngine = (input: {
  agents: AgentDefinition[];
  declarations: WorkflowDeclaration[];
  modelConfig: StrandsModelConfig;
  mcpRegistry: MCPServerConfig[];
  scopeContext: WorkScopeContext;
  runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
  runtimeToolProjection?: RuntimeToolProjection;
  // 품질 관찰 콜백 — engine.ts composition root에서 recordWorkflowObservation use-case와 연결
  onObservation?: (obs: WorkflowObservation) => void;
}): StrandsWorkflowEngine => {
  let workflowPromise: Promise<CompiledStrandsWorkflow> | null = null;

  const getWorkflow = (): Promise<CompiledStrandsWorkflow> => {
    if (!workflowPromise) {
      workflowPromise = compileStrandsWorkflow(
        input.declarations,
        input.agents,
        input.modelConfig,
        input.mcpRegistry,
        input.scopeContext,
        input.runtimeSandbox,
        input.runtimeToolProjection,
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

  return {
    stream: (entryInput, partialCtx, declarationId) =>
      (async function* () {
        const workflow = await getWorkflow();
        yield* streamStrandsWorkflow(
          workflow.orchestration,
          entryInput,
          makeCtx(partialCtx),
          primaryPolicy,
          { declarationId, onObservation: input.onObservation },
        );
      })(),

    run: async (entryInput, partialCtx, declarationId) => {
      const workflow = await getWorkflow();
      return runStrandsWorkflow(
        workflow.orchestration,
        entryInput,
        makeCtx(partialCtx),
        primaryPolicy,
        { declarationId, onObservation: input.onObservation },
      );
    },
  };
};
