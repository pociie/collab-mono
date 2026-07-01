import type {
  WorkflowQualityProfile,
} from '../../domain/quality/index.js';
import {
  WorkflowQualityProfilePresence,
} from '../../domain/quality/index.js';
import type {
  WorkflowQualityProfileRepository,
} from '../ports/outbound/repositories.js';

export interface QualityProfileRequirement {
  findByDeclaration(declarationId: string): WorkflowQualityProfile;
}

export class RequiredQualityProfile implements QualityProfileRequirement {
  constructor(private readonly repo: WorkflowQualityProfileRepository) {}

  findByDeclaration(declarationId: string): WorkflowQualityProfile {
    return WorkflowQualityProfilePresence.from({
      declarationId,
      profile: this.repo.findByDeclaration(declarationId),
    }).profile();
  }
}
