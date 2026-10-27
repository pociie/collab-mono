import type { PromptRunRuntimeClaimReadinessSnapshot } from './prompt-run-runtime-claim-readiness.js';
import type { PromptRunTraceIntent } from '../lifecycle/prompt-run-start.js';

export interface PromptRunRuntimeClaimBindingImpact {
  readonly orchestratorPatch: {
    readonly boundFlowIds: string[];
  };
  readonly executionTrace: PromptRunTraceIntent;
}

export class PromptRunRuntimeClaimBindingSettlement {
  private constructor(private readonly readiness: PromptRunRuntimeClaimReadinessSnapshot) {}

  static from(
    readiness: PromptRunRuntimeClaimReadinessSnapshot,
  ): PromptRunRuntimeClaimBindingSettlement {
    return new PromptRunRuntimeClaimBindingSettlement(readiness);
  }

  orchestratorPatch(): {
    readonly boundFlowIds: string[];
  } {
    return {
      boundFlowIds: [...this.readiness.boundFlowIds],
    };
  }

  executionTrace(): PromptRunTraceIntent {
    return this.readiness.execution.trace;
  }

  bindingImpact(): PromptRunRuntimeClaimBindingImpact {
    return {
      orchestratorPatch: this.orchestratorPatch(),
      executionTrace: this.executionTrace(),
    };
  }
}
