import type {
  ConsensusAgentOutput,
} from '@collab/feature-agent-runtime/inbound';
import type {
  ConsensusReport,
} from '@collab/feature-agent-runtime/read-model';
import type {
  HandoffContextPackage,
  HandoffEvidenceGateTrace,
  HandoffReloadRequest,
  RunQualityProfileSnapshot,
  RunQualityProjectedSnapshot,
  RoutingObservation,
  WorkflowObservation,
  RunQualityRouteRecommendation,
} from '../../../../domain/run-quality/index.js';
import type {
  OrchestratorRun,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunLifecycleStatus,
  RoutingRecommendationDecision,
} from '../../../../domain/prompt-run/index.js';

export const RUN_QUALITY_OBSERVER = Symbol('RUN_QUALITY_OBSERVER');
export const RUN_QUALITY_COLLABORATION = Symbol('RUN_QUALITY_COLLABORATION');

export interface RunQualityObserver {
  consensusTraceFor(input: {
    orchestratorRun: OrchestratorRun;
    subAgentRuns: readonly SubAgentRun[];
  }): RunTraceEventDraft | undefined;
  recordSubAgentObservation(input: {
    run: SubAgentRun;
    status: PromptRunLifecycleStatus;
    traces: readonly RunTraceEvent[];
    latestConfidenceTrace?: RunTraceEvent;
  }): void;
  recordOrchestratorObservation(input: {
    run: OrchestratorRun;
    status: PromptRunLifecycleStatus;
    traces: readonly RunTraceEvent[];
    latestConsensusTrace?: RunTraceEvent;
  }): void;
  qualitySnapshot(): RunQualityProjectedSnapshot;
  applyRoutingRecommendationDecision(decision: RoutingRecommendationDecision): void;
}

export interface RunQualityConsensusOutputProjector {
  conduct(input: {
    readonly runs: readonly SubAgentRun[];
  }): readonly ConsensusAgentOutput[];
}

export interface RunQualityConsensusValidator {
  conduct(input: {
    readonly requestRef: string;
    readonly outputs: readonly ConsensusAgentOutput[];
    readonly quorumSize?: number;
    readonly minAgreementScore?: number;
    readonly riskyAction?: boolean;
  }): ConsensusReport;
}

export interface RunQualityHandoffEvidenceEvaluator {
  conduct(input: {
    readonly runId: string;
    readonly requestRefId?: string;
    readonly handoffPackage: HandoffContextPackage;
    readonly traces: readonly HandoffEvidenceGateTrace[];
  }): {
    readonly reloadRequests: readonly HandoffReloadRequest[];
  };
}

export interface RunQualityWorkflowObservationRecorder {
  conduct(input: {
    readonly declarationId: string;
    readonly observation: WorkflowObservation;
  }): void;
}

export interface RunQualityRouteRecommendationReader {
  conduct(input: {
    readonly observations: readonly RoutingObservation[];
  }): readonly RunQualityRouteRecommendation[];
}

export interface RunQualityCollaboration {
  readonly projectAgentConsensusOutputs: RunQualityConsensusOutputProjector;
  readonly validateAgentConsensus: RunQualityConsensusValidator;
  readonly evaluateHandoffEvidenceGate: RunQualityHandoffEvidenceEvaluator;
  readonly recordWorkflowObservation: RunQualityWorkflowObservationRecorder;
  readonly recommendRoutes: RunQualityRouteRecommendationReader;
  readonly proposeRuntimeImprovements: {
    conduct(input: { readonly declarationId: string }): void;
  };
  readonly qualityProfileViews: {
    all(): readonly RunQualityProfileSnapshot[];
  };
}
