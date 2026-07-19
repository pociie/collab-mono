import type {
  ExecutionConfidenceReport,
  ExecutionTaskProfile,
} from '../../../domain/confidence/index.js';
import type { ContextInspectionReport } from './inspect-context.js';
import type { ContextSufficiencyVerdict } from '../outbound/context-reviewer.js';
import type { WorkflowAIToolPolicy } from '../outbound/workflow-ai-client.js';
import type { RuntimeTaskProfile } from '../../../domain/confidence/index.js';

export interface ConfidenceAgentCandidate {
  readonly id: string;
  readonly role?: string;
  readonly scope?: readonly string[];
}

export interface ConfidenceRuntimeManifest {
  readonly provider?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly loadedContextCount?: number;
}

export interface ConfidenceVerificationSignals {
  readonly hasTests?: boolean;
  readonly hasDiff?: boolean;
  readonly hasOutputContract?: boolean;
  readonly hasReviewCriteria?: boolean;
}

export interface EvaluateExecutionConfidenceInput {
  readonly requestRef: string;
  readonly userInstruction: string;
  readonly task?: ExecutionTaskProfile;
  readonly workAreaIds?: readonly string[];
  readonly agentCandidates?: readonly ConfidenceAgentCandidate[];
  readonly runtimeManifest?: ConfidenceRuntimeManifest;
  readonly contextInspectionReport?: ContextInspectionReport;
  readonly contextSufficiencyVerdict?: ContextSufficiencyVerdict;
  readonly toolPolicy?: WorkflowAIToolPolicy;
  readonly runtimeTaskProfile?: RuntimeTaskProfile;
  readonly sessionRecallSummary?: string;
  readonly verificationSignals?: ConfidenceVerificationSignals;
}

export interface EvaluateExecutionConfidence {
  conduct(input: EvaluateExecutionConfidenceInput): ExecutionConfidenceReport;
}
