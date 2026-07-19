import type {
  ContextFinding,
  ContextInspectionStatus,
  ContextRequestIntent,
  ContextSufficiencyVerdict,
  LoadedContextItem,
} from '../runtime/runtime-read-model.js';
import type { WorkflowAIClient } from '../runtime/runtime-read-model.js';

export const CHAT_CONTEXT_REVIEWER_FACTORY = Symbol('CHAT_CONTEXT_REVIEWER_FACTORY');

export type ContextAgentRole = 'orchestrator' | 'sub_agent';

export interface ContextReviewInput {
  readonly userRequest: string;
  readonly agentRole: ContextAgentRole;
  readonly intent?: ContextRequestIntent;
  readonly loadedContext: readonly LoadedContextItem[];
  readonly inspectionStatus: ContextInspectionStatus;
  readonly missingContext: readonly ContextFinding[];
  readonly riskyContext: readonly ContextFinding[];
  readonly misplacedContext: readonly ContextFinding[];
  readonly exceededBudgetKinds: readonly string[];
}

export interface ContextSufficiencyReviewResult {
  readonly status: ContextSufficiencyVerdict['status'];
  readonly missingContextCandidates: ContextSufficiencyVerdict['missingContextCandidates'];
  readonly rationale: ContextSufficiencyVerdict['rationale'];
}

export interface ContextReviewer {
  review(input: ContextReviewInput): Promise<ContextSufficiencyReviewResult>;
}

export interface ChatContextReviewerFactory {
  create(input: {
    aiClient: WorkflowAIClient;
    model?: string;
    provider?: string;
  }): ContextReviewer;
}
