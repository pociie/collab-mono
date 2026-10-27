export class UnifiedRuntimeExecutionUnavailableError extends Error {
  readonly name = 'UnifiedRuntimeExecutionUnavailableError';

  constructor() {
    super('Unified runtime execution unavailable');
  }
}
