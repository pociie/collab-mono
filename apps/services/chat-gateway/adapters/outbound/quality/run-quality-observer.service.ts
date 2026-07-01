import { Inject, Injectable } from '@nestjs/common';
import type {
  OrchestratorRun,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRun,
} from '../../../domain/prompt-run/index.js';
import type {
  RunQualityObserver,
  RunQualityCollaboration,
} from '../../../application/ports/outbound/run/run-quality-observer.js';
import {
  RUN_QUALITY_COLLABORATION,
} from '../../../application/ports/outbound/run/run-quality-observer.js';
import type {
  PromptRunLifecycleStatus,
  RoutingRecommendationDecision,
} from '../../../domain/prompt-run/index.js';
import {
  HandoffReloadRequestLedger,
  RunQualityObservationProjection,
  type RunQualityProjectedSnapshot,
  RunQualitySnapshotProjection,
} from '../../../domain/run-quality/index.js';

const DYNAMIC_FLOW_ID = 'orchestrator-dynamic';

@Injectable()
export class RunQualityObserverService implements RunQualityObserver {
  private readonly routingRecommendationDecisions = new Map<string, 'accepted' | 'dismissed'>();
  private readonly handoffReloadRequests = new HandoffReloadRequestLedger();

  constructor(
    @Inject(RUN_QUALITY_COLLABORATION)
    private readonly quality: RunQualityCollaboration,
  ) {}

  consensusTraceFor(input: {
    orchestratorRun: OrchestratorRun;
    subAgentRuns: readonly SubAgentRun[];
  }): RunTraceEventDraft | undefined {
    const outputs = this.consensusOutputsFor(input.subAgentRuns);
    if (outputs.length < 2) return undefined;
    const report = this.quality.validateAgentConsensus.conduct({
      requestRef: input.orchestratorRun.requestRefId,
      outputs,
      quorumSize: 2,
      minAgreementScore: 0.55,
      riskyAction: outputs.some(output => output.requiresApproval),
    });
    return {
      runId: input.orchestratorRun.id,
      runKind: 'orchestrator',
      type: 'consensus',
      status: report.decision === 'proceed' ? 'success' : report.decision === 'stop' ? 'failed' : 'running',
      summary: `합의 ${Math.round(report.agreementScore * 100)}% · ${report.decision}`,
      detail: report,
    };
  }

  recordSubAgentObservation(input: {
    run: SubAgentRun;
    status: PromptRunLifecycleStatus;
    traces: readonly RunTraceEvent[];
    latestConfidenceTrace?: RunTraceEvent;
  }): void {
    const observation = RunQualityObservationProjection.subAgent({
      run: input.run,
      status: input.status,
      traces: input.traces,
      latestConfidenceTrace: input.latestConfidenceTrace,
      dynamicFlowId: DYNAMIC_FLOW_ID,
    });
    this.quality.recordWorkflowObservation.conduct({
      declarationId: observation.declarationId,
      observation,
    });
    this.recordHandoffReloadRequests({
      runId: input.run.id,
      traces: input.traces,
    });
    this.proposeQualityImprovements(observation.declarationId);
  }

  recordOrchestratorObservation(input: {
    run: OrchestratorRun;
    status: PromptRunLifecycleStatus;
    traces: readonly RunTraceEvent[];
    latestConsensusTrace?: RunTraceEvent;
  }): void {
    const observationStep = RunQualityObservationProjection.orchestratorStep({
      run: input.run,
      status: input.status,
      traces: input.traces,
      latestConsensusTrace: input.latestConsensusTrace,
      dynamicFlowId: DYNAMIC_FLOW_ID,
    });
    if (observationStep.kind === 'skipped') return;
    const { observation } = observationStep;
    this.quality.recordWorkflowObservation.conduct({
      declarationId: observation.declarationId,
      observation,
    });
    this.recordHandoffReloadRequests({
      runId: input.run.id,
      requestRefId: input.run.requestRefId,
      traces: input.traces,
    });
    this.proposeQualityImprovements(observation.declarationId);
  }

  qualitySnapshot(): RunQualityProjectedSnapshot {
    return RunQualitySnapshotProjection.from({
      profiles: this.quality.qualityProfileViews.all(),
      handoffReloadRequests: this.handoffReloadRequests.all(),
      routingRecommendationDecisions: this.routingRecommendationDecisions,
      recommendRoutes: observations => this.quality.recommendRoutes.conduct({ observations }),
    });
  }

  applyRoutingRecommendationDecision(decision: RoutingRecommendationDecision): void {
    this.routingRecommendationDecisions.set(decision.recommendationId, decision.decision);
  }

  private consensusOutputsFor(runs: readonly SubAgentRun[]) {
    return this.quality.projectAgentConsensusOutputs.conduct({ runs });
  }

  private proposeQualityImprovements(declarationId: string): void {
    this.quality.proposeRuntimeImprovements.conduct({ declarationId });
  }

  private recordHandoffReloadRequests(input: {
    runId: string;
    requestRefId?: string;
    traces: readonly RunTraceEvent[];
  }): void {
    const evaluations = this.handoffReloadRequests.prepareEvidenceGateEvaluations(input.traces);
    for (const evaluation of evaluations) {
      const report = this.quality.evaluateHandoffEvidenceGate.conduct({
        runId: input.runId,
        requestRefId: input.requestRefId,
        handoffPackage: evaluation.handoffPackage,
        traces: evaluation.traces,
      });
      this.handoffReloadRequests.recordEvidenceGateReloadRequests(report.reloadRequests, input.traces);
    }
    if (evaluations.length === 0) {
      this.handoffReloadRequests.recordEvidenceGateReloadRequests([], input.traces);
    }
  }

}
