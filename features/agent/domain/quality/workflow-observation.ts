export type WorkflowObservation = {
  readonly runId: string;
  readonly declarationId: string;
  readonly capturedAt: Date;
  readonly confidence?: {
    readonly score: number;
    readonly threshold: number;
    readonly decision: string;
    readonly lowConfidenceAction?: string;
    readonly recovered?: boolean;
  };
  readonly consensus?: {
    readonly agreementScore: number;
    readonly quorumStatus: string;
    readonly dissentCount: number;
    readonly decision: string;
  };
  readonly spans: {
    readonly agentTurns: number;
    readonly toolCalls: number;
    readonly failedToolCalls: number;
    readonly handoffs: number;
    readonly guardrailRejections: number;
    readonly totalTokens: number;
    readonly durationMs: number;
    readonly reasoningSteps: number;
  };
  readonly outcome: 'completed' | 'policy_exceeded' | 'approval_required' | 'error';
};
