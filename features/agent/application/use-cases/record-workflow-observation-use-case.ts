import { observationRecorded, assessQuality } from '../../domain/index.js';
import type { RecordWorkflowObservation } from '../ports/inbound/record-workflow-observation.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessMetricConfigRepository,
} from '../ports/outbound/repositories.js';

export const createRecordWorkflowObservationUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  metricRepo: HarnessMetricConfigRepository,
): RecordWorkflowObservation => ({
  conduct({ declarationId, observation }) {
    const existing = profileRepo.findByDeclaration(declarationId);
    const profile = existing ?? {
      id: `qp-${declarationId}`,
      declarationId,
      observations: [],
      signals: [],
      gates: [],
      proposals: [],
    };

    const withObs = observationRecorded(profile, observation);
    const metrics = metricRepo.findAll();
    const assessed = assessQuality(withObs, metrics);
    profileRepo.save(assessed);
  },
});
