import type {
  PromptRunGateEvaluationRecorder,
  PromptRunGateScopeEvidence,
  RecordPromptRunConversationGateEvaluationInput,
  RecordPromptRunRuntimeGateEvaluationInput,
} from '../../../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';

interface PrivateConversationEvaluation {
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

interface PrivateRuntimeEvaluation {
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

interface PrivatePromptRunGateEvaluationRecord {
  readonly schemaVersion: 1;
  readonly policyVersion: 'gateway-gate-posture-mapping-v1';
  readonly requestRefId: string;
  readonly runId?: string;
  readonly evaluatedAt: number;
  readonly configuration: {
    readonly requestedMode: 'enforced' | 'development_open';
    readonly effectiveMode: 'enforced' | 'development_open';
    readonly campaignId?: string;
    readonly scopeStatus: PromptRunGateScopeEvidence['scopeStatus'];
    readonly reasons: readonly string[];
  };
  readonly conversation?: PrivateConversationEvaluation;
  readonly runtime?: PrivateRuntimeEvaluation;
}

export class InMemoryPromptRunGateEvaluationRecorderService implements PromptRunGateEvaluationRecorder {
  private readonly records = new Map<string, PrivatePromptRunGateEvaluationRecord>();

  constructor(private readonly capacity = 256) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error('prompt run gate recorder capacity invalid');
    }
  }

  recordConversation(input: RecordPromptRunConversationGateEvaluationInput): void {
    this.upsert(
      input.scope.requestRefId,
      deepFreeze({
        ...this.baseRecord(input.scope),
        conversation: input.evaluation,
      }),
    );
  }

  recordRuntime(input: RecordPromptRunRuntimeGateEvaluationInput): void {
    const prior = this.records.get(input.scope.requestRefId);
    this.upsert(
      input.scope.requestRefId,
      deepFreeze({
        ...this.baseRecord(input.scope),
        ...(prior?.conversation ? { conversation: prior.conversation } : {}),
        runId: input.runId,
        runtime: input.evaluation,
      }),
    );
  }

  private baseRecord(scope: PromptRunGateScopeEvidence): PrivatePromptRunGateEvaluationRecord {
    return {
      schemaVersion: 1,
      policyVersion: 'gateway-gate-posture-mapping-v1',
      requestRefId: scope.requestRefId,
      evaluatedAt: scope.observedAt,
      configuration: {
        requestedMode: scope.requestedMode,
        effectiveMode: scope.effectiveMode,
        ...(scope.campaignId === undefined ? {} : { campaignId: scope.campaignId }),
        scopeStatus: scope.scopeStatus,
        reasons: [...scope.reasons],
      },
    };
  }

  private upsert(requestRefId: string, record: PrivatePromptRunGateEvaluationRecord): void {
    if (!this.records.has(requestRefId) && this.records.size >= this.capacity) {
      const oldest = this.records.keys().next().value as string | undefined;
      if (oldest !== undefined) this.records.delete(oldest);
    }
    this.records.set(requestRefId, record);
  }
}

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) {
    value.forEach(deepFreeze);
  } else if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
  }
  return Object.freeze(value);
}
