export const PROMPT_RUN_GATE_EVALUATION_RECORDER = Symbol('PROMPT_RUN_GATE_EVALUATION_RECORDER');

export type PromptRunGateScopeStatus = 'matched' | 'missed' | 'expired' | 'not_configured';

export interface PromptRunGateScopeEvidence {
  readonly requestRefId: string;
  readonly requestedMode: 'enforced' | 'development_open';
  readonly effectiveMode: 'enforced' | 'development_open';
  readonly campaignId?: string;
  readonly scopeStatus: PromptRunGateScopeStatus;
  readonly reasons: readonly string[];
  readonly observedAt: number;
}

export interface PromptRunGateConversationEvaluation {
  readonly posture: 'enforced' | 'development_open';
  readonly evaluatedDecision: string;
  readonly effectiveDecision: string;
  readonly wouldBlock: boolean;
  readonly rules: readonly {
    readonly ruleId: string;
    readonly evaluatedDecision: string;
    readonly effectiveDecision: string;
    readonly hardSafety: boolean;
    readonly wouldBlock: boolean;
  }[];
}

export interface PromptRunGateRuntimeEvaluation {
  readonly posture: 'enforced' | 'development_open';
  readonly rules: readonly {
    readonly ruleId: string;
    readonly target: string;
    readonly strength: string;
    readonly evaluatedDecision: string;
    readonly effectiveDecision: string;
    readonly wouldBlock: boolean;
    readonly observedAt: number;
  }[];
}

export interface RecordPromptRunConversationGateEvaluationInput {
  readonly scope: PromptRunGateScopeEvidence;
  readonly evaluation: PromptRunGateConversationEvaluation;
}

export interface RecordPromptRunRuntimeGateEvaluationInput {
  readonly scope: PromptRunGateScopeEvidence;
  readonly runId: string;
  readonly evaluation: PromptRunGateRuntimeEvaluation;
}

export interface PromptRunGateEvaluationRecorder {
  recordConversation(input: RecordPromptRunConversationGateEvaluationInput): void;
  recordRuntime(input: RecordPromptRunRuntimeGateEvaluationInput): void;
}
