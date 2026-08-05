/** Process-local identity handle; its concrete Agent Runtime shape stays at adapter edges. */
export type PromptRunCancellationSessionHandle = object;

export interface PromptRunCancellationSessionRegistration {
  readonly cancellationSignal: AbortSignal;
}

export interface PromptRunCancellationSessionRegistry {
  register(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  }): PromptRunCancellationSessionRegistration;

  settle(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  }): void;

  cancel(orchestratorRunId: string): void;
}
