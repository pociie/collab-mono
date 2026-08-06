import type { PromptRunShadowModeAttemptCancellation } from './prompt-run-shadow-mode-binding-registry.js';

/** Process-local identity handle; its concrete Agent Runtime shape stays at adapter edges. */
export type PromptRunCancellationSessionHandle = object;

export interface PromptRunCancellationSessionRegistration {
  readonly cancellationSignal: AbortSignal;
}

export interface PromptRunCancellationSessionRegistry {
  register(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
    readonly attemptCancellation?: PromptRunShadowModeAttemptCancellation;
  }): PromptRunCancellationSessionRegistration;

  settle(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  }): void;

  cancel(orchestratorRunId: string): void;
}
