// Worker Thread 진입점 — 런타임 B (품질 향상 루프)
// 아키텍처 참고: resources/plan/chat-agent-goal-architect-direction.md 섹션 1·4
//
// 런타임 B 책임:
//   WorkflowObservation 수집 → QualitySignal 집계 → ImprovementProposal 생성
//   → autoApplyEligible 판단 → 적용 delta를 메인 스레드로 반환
//
// 메시지 프로토콜:
//   → worker: WorkerInMessage  (메인 스레드 → Worker)
//   ← worker: WorkerOutMessage (Worker → 메인 스레드)
//
// 메인 스레드와 Repository 인스턴스를 직접 공유하지 않는다.
// AgentDefinition·WorkflowDeclaration은 sync 메시지로 복제본을 유지한다.

import type {
  WorkflowObservation,
  HarnessMetricConfig,
  AgentDefinition,
  WorkflowDeclaration,
  ImprovementProposal,
  QualityHeatmap,
  HarnessSignalGateway,
} from './index.js';
import type { WorkflowDeclarationImproved } from './domain/events/workflow-declaration-improved.js';
import type { DomainEvent } from './application/ports/outbound/event-publisher.js';
import {
  createRecordWorkflowObservationUseCase,
  createComputeQualityHeatmapUseCase,
  createProposeImprovementUseCase,
  createAutoApplyImprovementUseCase,
} from './application/index.js';
import { InMemoryWorkflowQualityProfileRepository }
  from './adapters/outbound/in-memory/in-memory-workflow-quality-profile-repository.js';
import { InMemoryHarnessQualityDashboardRepository }
  from './adapters/outbound/in-memory/in-memory-harness-quality-dashboard-repository.js';
import { InMemoryHarnessMetricConfigRepository }
  from './adapters/outbound/in-memory/in-memory-harness-metric-config-repository.js';
import { InMemoryAgentDefinitionRepository }
  from './adapters/outbound/in-memory/in-memory-agent-definition-repository.js';
import { InMemoryWorkflowDeclarationRepository }
  from './adapters/outbound/in-memory/in-memory-workflow-declaration-repository.js';

// ── 메시지 타입 ────────────────────────────────────────────────────────────────

export type WorkerInMessage =
  // 실행 관찰 기록 (SDK TracingProcessor 또는 Strands stream 완료 후 자동 호출)
  | { kind: 'record_observation'; declarationId: string; observation: WorkflowObservation }
  // 품질 히트맵 계산 (observation 누적 후 또는 스케줄 실행)
  | { kind: 'compute_heatmap'; declarationIds?: string[] }
  // 개선 제안 생성 (compute_heatmap 완료 후 자동 트리거)
  | { kind: 'propose_improvement'; declarationId: string }
  // 메인 스레드로부터 설정 동기화 (HarnessMetricConfig 활성화 변경 시)
  | { kind: 'sync_metric_config'; configs: HarnessMetricConfig[] }
  // 메인 스레드로부터 선언·에이전트 복제본 동기화 (auto-apply에서 도메인 참조 필요)
  | { kind: 'sync_declaration'; declaration: WorkflowDeclaration }
  | { kind: 'sync_agent';       agent: AgentDefinition };

export type WorkerOutMessage =
  | { kind: 'observation_recorded'; declarationId: string }
  | { kind: 'heatmap_computed';     heatmap: QualityHeatmap }
  // 새 ImprovementProposal이 생성됨 — 메인 스레드 UI에서 사용자에게 표시
  | { kind: 'improvement_proposed'; declarationId: string; proposals: ImprovementProposal[] }
  // auto-apply 완료 — 메인 스레드가 자신의 Repository에 동일한 변경을 적용하고
  // improvements를 EventBus로 재발행해야 한다 (goal 캐시 무효화 등)
  | { kind: 'auto_applied'; applied: string[]; skipped: string[]; improvements: WorkflowDeclarationImproved[] }
  | { kind: 'error'; message: string; context: string };

// Worker 전용 EventPublisher — 발행된 이벤트를 수집했다가 postMessage로 메인 스레드에 전달한다
const createWorkerEventCollector = () => {
  const collected: WorkflowDeclarationImproved[] = [];
  return {
    publish(event: DomainEvent): void {
      if (event.kind === 'WorkflowDeclarationImproved') {
        collected.push(event as WorkflowDeclarationImproved);
      }
    },
    drain(): WorkflowDeclarationImproved[] {
      return collected.splice(0);
    },
  };
};

// ── 런타임 B 전용 Repository 인스턴스 ─────────────────────────────────────────
// 메인 스레드(런타임 A)와 별도 인스턴스 — postMessage를 통해서만 동기화된다

const qualityRepo  = new InMemoryWorkflowQualityProfileRepository();
const dashRepo     = new InMemoryHarnessQualityDashboardRepository();
const metricRepo   = new InMemoryHarnessMetricConfigRepository();
// auto-apply에서 도메인 참조용 복제본 — sync 메시지로 최신 상태 유지
const agentRepo    = new InMemoryAgentDefinitionRepository();
const declRepo     = new InMemoryWorkflowDeclarationRepository();

// 현재 단계(Phase 3 전)에서는 DOCS·MISSION·GOAL 신호를 빈 배열로 반환한다.
// Phase 4에서 services/provenance HarnessSignalGateway 구현체로 교체된다.
const stubGateway: HarnessSignalGateway = {
  fetchSignals: async () => [],
};

// ── Use Cases (런타임 B only) ──────────────────────────────────────────────────

const recordObservation  = createRecordWorkflowObservationUseCase(qualityRepo, metricRepo);
const computeHeatmap     = createComputeQualityHeatmapUseCase(qualityRepo, dashRepo, metricRepo, stubGateway);
const proposeImprovement = createProposeImprovementUseCase(qualityRepo, declRepo);

// autoApply는 호출마다 새 collector를 받아야 하므로 팩토리 함수로 노출한다
const createAutoApply = () => {
  const collector = createWorkerEventCollector();
  return {
    useCase: createAutoApplyImprovementUseCase(qualityRepo, dashRepo, agentRepo, declRepo, collector),
    drain:   () => collector.drain(),
  };
};

// ── 메시지 핸들러 ──────────────────────────────────────────────────────────────

const post = (msg: WorkerOutMessage) => self.postMessage(msg);

self.onmessage = async ({ data }: MessageEvent<WorkerInMessage>) => {
  try {
    switch (data.kind) {
      case 'record_observation': {
        recordObservation.conduct({
          declarationId: data.declarationId,
          observation:   data.observation,
        });
        post({ kind: 'observation_recorded', declarationId: data.declarationId });

        // 최소 관찰 수 충족 시 자동으로 heatmap 계산 트리거
        // (use case 내부 로직이 충족 여부를 판단하므로 항상 호출해도 무방)
        const heatmap = await computeHeatmap.conduct({ declarationIds: [data.declarationId] });
        post({ kind: 'heatmap_computed', heatmap });

        // heatmap 계산 완료 → 개선 제안 자동 생성
        const proposalOutcome = await proposeImprovement.conduct({ declarationId: data.declarationId });
        if (proposalOutcome.proposals.length > 0) {
          post({
            kind:          'improvement_proposed',
            declarationId: data.declarationId,
            proposals:     proposalOutcome.proposals,
          });

          // 고확신도 제안 자동 적용
          const autoApply = createAutoApply();
          const applyOutcome = await autoApply.useCase.conduct({ declarationId: data.declarationId });
          if (applyOutcome.applied.length > 0) {
            // improvements: 메인 스레드가 EventBus로 재발행해 goal 캐시 무효화 등에 사용
            post({
              kind:         'auto_applied',
              applied:      applyOutcome.applied,
              skipped:      applyOutcome.skipped,
              improvements: autoApply.drain(),
            });
          }
        }
        break;
      }

      case 'compute_heatmap': {
        const heatmap = await computeHeatmap.conduct({ declarationIds: data.declarationIds });
        post({ kind: 'heatmap_computed', heatmap });
        break;
      }

      case 'propose_improvement': {
        const outcome = await proposeImprovement.conduct({ declarationId: data.declarationId });
        post({
          kind:          'improvement_proposed',
          declarationId: data.declarationId,
          proposals:     outcome.proposals,
        });
        break;
      }

      case 'sync_metric_config': {
        // 메인 스레드에서 HarnessMetricConfig 변경 시 Worker 복제본 갱신
        metricRepo.saveAll(data.configs);
        break;
      }

      case 'sync_declaration': {
        declRepo.save(data.declaration);
        break;
      }

      case 'sync_agent': {
        agentRepo.save(data.agent);
        break;
      }
    }
  } catch (err) {
    post({
      kind:    'error',
      message: err instanceof Error ? err.message : String(err),
      context: data.kind,
    });
  }
};
