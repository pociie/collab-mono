export interface WorkspaceSubscriptionDispatchInput {
  readonly route: string;
  readonly payload: unknown;
}

export interface WorkspaceSubscriptionDispatchPort {
  dispatch(input: WorkspaceSubscriptionDispatchInput): Promise<void>;
}
