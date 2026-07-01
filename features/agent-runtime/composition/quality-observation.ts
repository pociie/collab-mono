import {
  InMemoryHarnessMetricConfigRepository,
} from '../adapters/outbound/in-memory/in-memory-harness-metric-config-repository.js';
import {
  InMemoryWorkflowQualityProfileRepository,
} from '../adapters/outbound/in-memory/in-memory-workflow-quality-profile-repository.js';
import {
  evaluateHandoffEvidenceGateUseCase,
} from './handoff-evidence-gate.js';
import {
  createProjectAgentConsensusOutputsUseCase,
} from '../application/use-cases/project-agent-consensus-outputs-use-case.js';
import {
  createRecordWorkflowObservationUseCase,
} from '../application/use-cases/record-workflow-observation-use-case.js';
import {
  createValidateAgentConsensusUseCase,
} from '../application/use-cases/validate-agent-consensus-use-case.js';
import {
  flowDeclared,
} from '../domain/workflow-declaration/workflow-declaration.js';
import {
  proposeImprovements,
} from '../domain/quality/workflow-quality-profile.js';
import type {
  EvaluateHandoffEvidenceGate,
} from '../application/ports/inbound/evaluate-handoff-evidence-gate.js';
import type {
  RecordWorkflowObservation,
} from '../application/ports/inbound/record-workflow-observation.js';
import type {
  ProjectAgentConsensusOutputs,
  ValidateAgentConsensus,
} from '../application/ports/inbound/validate-agent-consensus.js';
import type {
  HarnessMetricConfigRepository,
  WorkflowQualityProfileRepository,
} from '../application/ports/outbound/repositories.js';
import type {
  WorkflowQualityProfile,
} from '../domain/quality/workflow-quality-profile.js';

export type {
  HarnessMetricConfigRepository,
  WorkflowQualityProfileRepository,
} from '../application/ports/outbound/repositories.js';

export interface QualityObservationUseCases {
  readonly projectAgentConsensusOutputs: ProjectAgentConsensusOutputs;
  readonly validateAgentConsensus: ValidateAgentConsensus;
  readonly evaluateHandoffEvidenceGate: EvaluateHandoffEvidenceGate;
  readonly recordWorkflowObservation: RecordWorkflowObservation;
  readonly proposeRuntimeImprovements: {
    conduct(input: { readonly declarationId: string }): void;
  };
  readonly qualityProfileViews: {
    all(): WorkflowQualityProfile[];
  };
}

export interface QualityObservationRepositories {
  readonly qualityProfiles?: WorkflowQualityProfileRepository;
  readonly metricConfigs?: HarnessMetricConfigRepository;
}

export function qualityObservationUseCases(
  repositories: QualityObservationRepositories = {},
): QualityObservationUseCases {
  const qualityProfiles = repositories.qualityProfiles ?? new InMemoryWorkflowQualityProfileRepository();
  const metricConfigs = repositories.metricConfigs ?? new InMemoryHarnessMetricConfigRepository();
  return {
    projectAgentConsensusOutputs: createProjectAgentConsensusOutputsUseCase(),
    validateAgentConsensus: createValidateAgentConsensusUseCase(),
    evaluateHandoffEvidenceGate: evaluateHandoffEvidenceGateUseCase(),
    recordWorkflowObservation: createRecordWorkflowObservationUseCase(
      qualityProfiles,
      metricConfigs,
    ),
    proposeRuntimeImprovements: {
      conduct(input) {
        const profile = qualityProfiles.findByDeclaration(input.declarationId);
        if (!profile) return;
        qualityProfiles.save(qualityProfileWithRuntimeProposals({
          profile,
          declarationId: input.declarationId,
        }));
      },
    },
    qualityProfileViews: {
      all() {
        return qualityProfiles.findAll();
      },
    },
  };
}

export function qualityProfileWithRuntimeProposals(input: {
  readonly profile: WorkflowQualityProfile;
  readonly declarationId: string;
}): WorkflowQualityProfile {
  const declaration = flowDeclared(input.declarationId, 'orchestrator', 'runtime-agent', {
    trigger: 'runtime observation',
    content: 'Use runtime context, policy, and consensus observations to improve future runs.',
    reviewGate: 'quality_signal',
    conflictRule: 'user_approval_required',
  });
  return proposeImprovements(input.profile, declaration);
}
