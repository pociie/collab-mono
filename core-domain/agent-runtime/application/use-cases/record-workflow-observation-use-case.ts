import {
  QualityProfile,
  type QualityProfile as WorkflowQualityProfileRoot,
  type WorkflowQualityProfile,
} from '../../domain/quality/index.js';
import type {
  HarnessMetricConfig,
} from '../../domain/preset/index.js';
import type {
  RecordWorkflowObservation,
} from '../ports/inbound/record-workflow-observation.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessMetricConfigRepository,
} from '../ports/outbound/repositories.js';

export interface WorkflowQualityProfileSource {
  findByDeclaration(declarationId: string): WorkflowQualityProfile | undefined;
}

export interface WorkflowQualityProfileWriter {
  save(profile: WorkflowQualityProfile): void;
}

export interface HarnessMetricCatalogSource {
  findAll(): readonly HarnessMetricConfig[];
}

export interface WorkflowQualityProfileAssembly {
  assemble(input: {
    readonly declarationId: string;
    readonly existingProfile?: WorkflowQualityProfile;
  }): WorkflowQualityProfileRoot;
}

export class DefaultWorkflowQualityProfileAssembler implements WorkflowQualityProfileAssembly {
  assemble(input: {
    readonly declarationId: string;
    readonly existingProfile?: WorkflowQualityProfile;
  }): WorkflowQualityProfileRoot {
    return QualityProfile.forDeclaration({
      declarationId: input.declarationId,
      profile: input.existingProfile,
    });
  }
}

export interface WorkflowObservationRecordingRunnerDependencies {
  readonly profileSource: WorkflowQualityProfileSource;
  readonly profileWriter: WorkflowQualityProfileWriter;
  readonly metricSource: HarnessMetricCatalogSource;
  readonly profileAssembler?: WorkflowQualityProfileAssembly;
}

export class WorkflowObservationRecordingRunner {
  private readonly profileAssembler: WorkflowQualityProfileAssembly;

  constructor(private readonly dependencies: WorkflowObservationRecordingRunnerDependencies) {
    this.profileAssembler =
      dependencies.profileAssembler ?? new DefaultWorkflowQualityProfileAssembler();
  }

  record(input: Parameters<RecordWorkflowObservation['conduct']>[0]): void {
    const profile = this.profileAssembler.assemble({
      declarationId: input.declarationId,
      existingProfile: this.dependencies.profileSource.findByDeclaration(input.declarationId),
    });

    profile.recordObservation(input.observation);
    profile.assess(this.dependencies.metricSource.findAll());
    this.dependencies.profileWriter.save(profile.snapshot());
  }
}

export const createRecordWorkflowObservationUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  metricRepo: HarnessMetricConfigRepository,
): RecordWorkflowObservation => {
  const runner = new WorkflowObservationRecordingRunner({
    profileSource: profileRepo,
    profileWriter: profileRepo,
    metricSource: metricRepo,
  });

  return {
    conduct(input) {
      runner.record(input);
    },
  };
};
