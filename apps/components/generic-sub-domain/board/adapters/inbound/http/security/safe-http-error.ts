import { randomUUID } from 'node:crypto';
import {
  Catch,
  HttpException,
  type ArgumentsHost,
  type ExceptionFilter,
  type HttpStatus,
} from '@nestjs/common';
export interface BoardSafeErrorDto {
  readonly code:
    | 'request.invalid'
    | 'auth.unauthenticated'
    | 'auth.forbidden'
    | 'resource.not-found'
    | 'internal-service.unauthorized'
    | 'storage.unavailable'
    | 'internal.unavailable';
  readonly retryable: boolean;
  readonly correlationId: string;
}

export function safeBoardHttpException(
  status: HttpStatus,
  code: BoardSafeErrorDto['code'],
  retryable = false,
): HttpException {
  return new HttpException(safeBoardError(code, retryable), status);
}

export function safeBoardError(
  code: BoardSafeErrorDto['code'],
  retryable = false,
): BoardSafeErrorDto {
  return { code, retryable, correlationId: `board_${randomUUID()}` };
}

export function safeBoardErrorResponse(
  status: number,
  code: BoardSafeErrorDto['code'],
  retryable = false,
): Response {
  return Response.json(safeBoardError(code, retryable), {
    status,
    headers: { 'cache-control': 'private, no-store' },
  });
}

@Catch()
export class BoardSafeHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<{
      status(code: number): { json(body: unknown): void };
    }>();
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const existing = exception instanceof HttpException ? exception.getResponse() : undefined;
    if (isSafeError(existing, status)) {
      response.status(status).json(existing);
      return;
    }
    const [mappedStatus, code, retryable] = mapStatus(status);
    response.status(mappedStatus).json(safeBoardError(code, retryable));
  }
}

function mapStatus(status: number): [number, BoardSafeErrorDto['code'], boolean] {
  if (status === 400) return [400, 'request.invalid', false];
  if (status === 401) return [401, 'auth.unauthenticated', false];
  if (status === 403) return [403, 'auth.forbidden', false];
  if (status === 404) return [404, 'resource.not-found', false];
  if (status === 503) return [503, 'internal.unavailable', true];
  return [500, 'internal.unavailable', false];
}

function isSafeError(value: unknown, status: number): value is BoardSafeErrorDto {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (Object.keys(value).sort().join(',') !== 'code,correlationId,retryable') return false;
  const candidate = value as Partial<BoardSafeErrorDto>;
  if (
    !/^board_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      candidate.correlationId ?? '',
    )
  ) {
    return false;
  }
  return allowedSafePairs(status).some(
    ([code, retryable]) => candidate.code === code && candidate.retryable === retryable,
  );
}

function allowedSafePairs(
  status: number,
): readonly (readonly [BoardSafeErrorDto['code'], boolean])[] {
  if (status === 400) return [['request.invalid', false]];
  if (status === 401) {
    return [
      ['auth.unauthenticated', false],
      ['internal-service.unauthorized', false],
    ];
  }
  if (status === 403) return [['auth.forbidden', false]];
  if (status === 404) return [['resource.not-found', false]];
  if (status === 503) {
    return [
      ['storage.unavailable', true],
      ['internal.unavailable', true],
    ];
  }
  if (status === 500) return [['internal.unavailable', false]];
  return [];
}
