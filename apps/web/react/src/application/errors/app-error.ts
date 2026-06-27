export type AppErrorKind =
  | 'network'
  | 'http'
  | 'validation'
  | 'auth'
  | 'sync'
  | 'unknown';

export interface AppErrorOptions {
  kind: AppErrorKind;
  message: string;
  status?: number;
  code?: string;
  retryable?: boolean;
  cause?: unknown;
}

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly retryable: boolean;
  readonly cause?: unknown;

  constructor(options: AppErrorOptions) {
    super(options.message);
    this.name = 'AppError';
    this.kind = options.kind;
    this.status = options.status;
    this.code = options.code;
    this.retryable = options.retryable ?? options.kind === 'network';
    this.cause = options.cause;
  }
}

export function toAppError(error: unknown, fallback = '요청을 처리하지 못했습니다.'): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error) {
    return new AppError({
      kind: 'unknown',
      message: error.message || fallback,
      cause: error,
    });
  }
  return new AppError({
    kind: 'unknown',
    message: typeof error === 'string' && error.length > 0 ? error : fallback,
    cause: error,
  });
}

export function errorMessage(error: unknown, fallback = '요청을 처리하지 못했습니다.'): string {
  return toAppError(error, fallback).message;
}
