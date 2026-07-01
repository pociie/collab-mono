import type {
  PromptRunRuntimeClaimReadinessSnapshot,
} from './prompt-run-runtime-claim-readiness.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunRuntimeClaimBindingImpact {
  readonly orchestratorPatch: {
    readonly boundFlowIds: string[];
  };
  readonly reasoningMessage: string;
  readonly reasoningTrace: PromptRunTraceIntent;
}

export class PromptRunRuntimeClaimBindingSettlement {
  private constructor(private readonly readiness: PromptRunRuntimeClaimReadinessSnapshot) {}

  static from(readiness: PromptRunRuntimeClaimReadinessSnapshot): PromptRunRuntimeClaimBindingSettlement {
    return new PromptRunRuntimeClaimBindingSettlement(readiness);
  }

  orchestratorPatch(): {
    readonly boundFlowIds: string[];
  } {
    return {
      boundFlowIds: [...this.readiness.boundFlowIds],
    };
  }

  reasoningMessage(): string {
    return this.readiness.reasoning.message;
  }

  reasoningTrace(): PromptRunTraceIntent {
    return this.readiness.reasoning.trace;
  }

  bindingImpact(): PromptRunRuntimeClaimBindingImpact {
    return {
      orchestratorPatch: this.orchestratorPatch(),
      reasoningMessage: this.reasoningMessage(),
      reasoningTrace: this.reasoningTrace(),
    };
  }
}
