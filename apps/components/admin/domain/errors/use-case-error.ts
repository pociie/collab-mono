export type UseCaseErrorReason = 'not_found' | 'service_unavailable';

export class UseCaseError extends Error {
  readonly reason: UseCaseErrorReason;

  constructor(reason: UseCaseErrorReason, message: string) {
    super(message);
    this.name = 'UseCaseError';
    this.reason = reason;
  }
}

export function resourceNotFound(message: string): UseCaseError {
  return new UseCaseError('not_found', message);
}

export function serviceUnavailable(message: string): UseCaseError {
  return new UseCaseError('service_unavailable', message);
}
