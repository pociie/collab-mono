// Composition Root: In-Memory 구현체 → use case 조립
//
// ── 프레임워크 주입 패턴 (현재 / 미래) ──────────────────────────────────────────
//
// [Phase 1 — In-process / Worker Thread (현재)]
//   createAgentComposition(gateway, eventPublisher?, engine?) 팩토리 함수로 주입.
//   adaptToExecutionEngine(rawEngine)으로 SDK 엔진을 WorkflowExecutionEngine 포트로 변환.
//   onObservation 콜백은 composition root가 recordWorkflowObservation use-case에 연결.
//
//   사용 예:
//     const uc = createRecordWorkflowObservationUseCase(qualityRepo, metricRepo);
//     const rawEngine = createOpenAIWorkflowEngine({
//       ...,
//       onObservation: obs => uc.conduct({ declarationId: obs.declarationId, observation: obs }),
//     });
//     const composition = createAgentComposition(gateway, eventPublisher, adaptToExecutionEngine(rawEngine));
//
// [Phase 2 — apps/services/agent NestJS 이관 (AD-10 / AD-14)]
//   @Module({
//     providers: [
//       {
//         provide: WORKFLOW_ENGINE_TOKEN,  // application port의 상수
//         useFactory: (cfg: WorkflowEngineConfig, uc: RecordWorkflowObservation): WorkflowExecutionEngine => {
//           const onObservation = (obs: WorkflowObservation) =>
//             uc.conduct({ declarationId: obs.declarationId, observation: obs });
//           const raw = cfg.type === 'openai'
//             ? createOpenAIWorkflowEngine({ ...cfg.openai, onObservation })
//             : createStrandsWorkflowEngine({ ...cfg.strands, onObservation });
//           return adaptToExecutionEngine(raw);
//         },
//         inject: [WORKFLOW_ENGINE_CONFIG, RecordWorkflowObservationService],
//       },
//     ],
//   })
//   export class AgentModule {}
//
//   EventBus: EventPublisher 포트에 @nestjs/event-emitter 어댑터 주입.
//   WorkflowAdjustmentSettled / WorkflowDeclarationImproved 이벤트는 Phase 2 시점에 발행.

export type {
  AgentRuntimeContext,
  WorkflowStreamEvent,
  GuardedWorkflowResult,
  WorkflowContextItem,
  MCPServerConfig,
} from './adapters/outbound/framework/openai-agents/types.js';

// ── SDK 워크플로우 엔진 팩토리 ─────────────────────────────────────────────────
export { createOpenAIWorkflowEngine } from './adapters/outbound/framework/openai-agents/compile-workflow.js';
export type { OpenAIWorkflowEngine } from './adapters/outbound/framework/openai-agents/compile-workflow.js';

export { createStrandsWorkflowEngine } from './adapters/outbound/framework/strands/compile-workflow.js';
export type { StrandsWorkflowEngine } from './adapters/outbound/framework/strands/compile-workflow.js';
export type { StrandsModelConfig } from './adapters/outbound/framework/strands/types.js';

// ── Application Port (WorkflowExecutionEngine) ────────────────────────────────
export type {
  WorkflowExecutionEngine,
  WorkflowExecutionContext,
  WorkflowExecutionEvent,
  WorkflowRunResult,
} from './application/ports/outbound/workflow-execution-engine.js';
export { WORKFLOW_ENGINE_TOKEN } from './application/ports/outbound/workflow-execution-engine.js';

// ── In-Memory Repository 구현체 공개 ─────────────────────────────────────────
export { InMemoryAgentDefinitionRepository }
  from './adapters/outbound/in-memory/in-memory-agent-definition-repository.js';
export { InMemoryWorkflowDeclarationRepository }
  from './adapters/outbound/in-memory/in-memory-workflow-declaration-repository.js';
export { InMemoryHarnessMetricConfigRepository }
  from './adapters/outbound/in-memory/in-memory-harness-metric-config-repository.js';
export { InMemoryWorkflowQualityProfileRepository }
  from './adapters/outbound/in-memory/in-memory-workflow-quality-profile-repository.js';
export { InMemoryHarnessQualityDashboardRepository }
  from './adapters/outbound/in-memory/in-memory-harness-quality-dashboard-repository.js';
export { InMemoryAgentTraceRepository }
  from './adapters/outbound/in-memory/in-memory-agent-trace-repository.js';

// ── Composition Root ──────────────────────────────────────────────────────────

import {
  createDefineAgentUseCase,
  createDeclareWorkflowUseCase,
  createAdjustWorkflowSpecUseCase,
  createAdjustWorkflowPolicyUseCase,
  createSyncAgentConfigurationUseCase,
  createRefreshWorkflowArtifactsUseCase,
  createConfigureHarnessMetricsUseCase,
  createRecordWorkflowObservationUseCase,
  createComputeQualityHeatmapUseCase,
  createProposeImprovementUseCase,
  createAutoApplyImprovementUseCase,
  createApplyImprovementUseCase,
  createRollbackImprovementUseCase,
  createExecuteWorkflowUseCase,
  createRecordExecutionTraceUseCase,
  createRetrieveExecutionTraceUseCase,
} from './application/index.js';
import type {
  DefineAgent, DeclareWorkflow,
  AdjustWorkflowSpec, AdjustWorkflowPolicy,
  SyncAgentConfiguration, ConfigureHarnessMetrics,
  RecordWorkflowObservation, ComputeQualityHeatmap,
  ProposeImprovement, AutoApplyImprovement,
  ApplyImprovement, RollbackImprovement,
  HarnessSignalGateway,
  EventPublisher,
  WorkflowExecutionEngine,
  ExecuteWorkflow,
  RecordExecutionTrace,
  RetrieveExecutionTrace,
} from './application/index.js';
import { InMemoryAgentDefinitionRepository }
  from './adapters/outbound/in-memory/in-memory-agent-definition-repository.js';
import { InMemoryWorkflowDeclarationRepository }
  from './adapters/outbound/in-memory/in-memory-workflow-declaration-repository.js';
import { InMemoryHarnessMetricConfigRepository }
  from './adapters/outbound/in-memory/in-memory-harness-metric-config-repository.js';
import { InMemoryWorkflowQualityProfileRepository }
  from './adapters/outbound/in-memory/in-memory-workflow-quality-profile-repository.js';
import { InMemoryHarnessQualityDashboardRepository }
  from './adapters/outbound/in-memory/in-memory-harness-quality-dashboard-repository.js';
import { InMemoryAgentTraceRepository }
  from './adapters/outbound/in-memory/in-memory-agent-trace-repository.js';

export type AgentComposition = {
  // 런타임 A (브라우저 — 설정 UI)
  defineAgent: DefineAgent;
  declareWorkflow: DeclareWorkflow;
  adjustWorkflowSpec: AdjustWorkflowSpec;
  adjustWorkflowPolicy: AdjustWorkflowPolicy;
  syncAgentConfiguration: SyncAgentConfiguration;
  configureHarnessMetrics: ConfigureHarnessMetrics;
  applyImprovement: ApplyImprovement;
  rollbackImprovement: RollbackImprovement;
  // 런타임 B (Worker Thread — 품질 향상 루프)
  recordWorkflowObservation: RecordWorkflowObservation;
  computeQualityHeatmap: ComputeQualityHeatmap;
  proposeImprovement: ProposeImprovement;
  autoApplyImprovement: AutoApplyImprovement;
  // 실행 트레이스 (Worked for 패널 스트리밍용)
  recordExecutionTrace: RecordExecutionTrace;
  retrieveExecutionTrace: RetrieveExecutionTrace;
  // 워크플로우 실행 (WorkflowExecutionEngine 주입 시에만 활성)
  executeWorkflow?: ExecuteWorkflow;
};

// gateway       : HarnessSignalGateway 구현체를 외부에서 주입한다.
// eventPublisher: 품질 루프 완료 시 도메인 이벤트를 발행한다 (optional).
// engine        : WorkflowExecutionEngine 구현체를 외부에서 주입한다 (optional).
//                 adaptToExecutionEngine(rawEngine) 헬퍼로 SDK 엔진을 포트로 변환해 전달.
export const createAgentComposition = (
  gateway: HarnessSignalGateway,
  eventPublisher?: EventPublisher,
  engine?: WorkflowExecutionEngine,
): AgentComposition => {
  const agentRepo   = new InMemoryAgentDefinitionRepository();
  const declRepo    = new InMemoryWorkflowDeclarationRepository();
  const metricRepo  = new InMemoryHarnessMetricConfigRepository();
  const qualityRepo = new InMemoryWorkflowQualityProfileRepository();
  const dashRepo    = new InMemoryHarnessQualityDashboardRepository();
  const traceRepo   = new InMemoryAgentTraceRepository();

  return {
    defineAgent:               createDefineAgentUseCase(agentRepo),
    declareWorkflow:           createDeclareWorkflowUseCase(agentRepo, declRepo),
    adjustWorkflowSpec:        createAdjustWorkflowSpecUseCase(declRepo),
    adjustWorkflowPolicy:      createAdjustWorkflowPolicyUseCase(declRepo),
    syncAgentConfiguration:    createSyncAgentConfigurationUseCase(agentRepo),
    configureHarnessMetrics:   createConfigureHarnessMetricsUseCase(metricRepo),
    applyImprovement:          createApplyImprovementUseCase(qualityRepo, dashRepo, agentRepo, declRepo, eventPublisher),
    rollbackImprovement:       createRollbackImprovementUseCase(dashRepo, qualityRepo, agentRepo, declRepo),
    recordWorkflowObservation: createRecordWorkflowObservationUseCase(qualityRepo, metricRepo),
    computeQualityHeatmap:     createComputeQualityHeatmapUseCase(qualityRepo, dashRepo, metricRepo, gateway),
    proposeImprovement:        createProposeImprovementUseCase(qualityRepo, declRepo),
    autoApplyImprovement:      createAutoApplyImprovementUseCase(qualityRepo, dashRepo, agentRepo, declRepo, eventPublisher),
    recordExecutionTrace:      createRecordExecutionTraceUseCase(traceRepo),
    retrieveExecutionTrace:    createRetrieveExecutionTraceUseCase(traceRepo),
    ...(engine ? { executeWorkflow: createExecuteWorkflowUseCase(engine) } : {}),
  };
};

// RefreshWorkflowArtifacts는 UI 액션에서 직접 사용할 수 있도록 별도 공개한다.
// (AgentComposition에 포함시키면 Worker Thread에 불필요하게 포함됨)
export const createRefreshWorkflowArtifacts = (
  declRepo = new InMemoryWorkflowDeclarationRepository(),
) => createRefreshWorkflowArtifactsUseCase(declRepo);

// ── WorkflowExecutionEngine 포트 어댑터 헬퍼 ─────────────────────────────────
//
// OpenAIWorkflowEngine / StrandsWorkflowEngine → WorkflowExecutionEngine 포트 변환
// AgentRuntimeContext(Omit<...>) ↔ WorkflowExecutionContext 구조 차이를 흡수한다
//
// 표준 사용 흐름:
//   const recordObs = createRecordWorkflowObservationUseCase(qualityRepo, metricRepo);
//   const rawEngine = createOpenAIWorkflowEngine({
//     agents, declarations, model, mcpRegistry, scopeContext,
//     onObservation: obs =>
//       recordObs.conduct({ declarationId: obs.declarationId, observation: obs }),
//   });
//   const engine = adaptToExecutionEngine(rawEngine);
//   const composition = createAgentComposition(gateway, eventPublisher, engine);

import type { OpenAIWorkflowEngine } from './adapters/outbound/framework/openai-agents/compile-workflow.js';
import type { StrandsWorkflowEngine } from './adapters/outbound/framework/strands/compile-workflow.js';
import type {
  WorkflowExecutionContext,
  WorkflowExecutionEvent,
  WorkflowRunResult,
} from './application/ports/outbound/workflow-execution-engine.js';

type RawEngine = OpenAIWorkflowEngine | StrandsWorkflowEngine;

const toAdapterCtx = (ctx: WorkflowExecutionContext) => ({
  missionId:    ctx.missionId,
  workAreaIds:  ctx.workAreaIds,
  contextItems: ctx.contextItems ?? [],
});

export const adaptToExecutionEngine = (raw: RawEngine): WorkflowExecutionEngine => ({
  stream(entryInput, ctx) {
    const events = raw.stream(entryInput, toAdapterCtx(ctx), ctx.declarationId);
    // WorkflowStreamEvent ↔ WorkflowExecutionEvent: 구조 동일 (structural typing)
    return events as AsyncIterable<WorkflowExecutionEvent>;
  },
  async run(entryInput, ctx) {
    const result = await raw.run(entryInput, toAdapterCtx(ctx), ctx.declarationId);
    // GuardedWorkflowResult ↔ WorkflowRunResult: 구조 동일
    return result as WorkflowRunResult;
  },
});
