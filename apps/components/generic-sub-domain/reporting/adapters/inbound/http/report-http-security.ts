import { randomUUID } from 'node:crypto';
import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';

export const NORMAL_SESSION_COOKIE = 'collab_session';

export interface ReportSecurityHttpRequest {
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
}

export type SafeReportHttpCode =
  | 'auth.unauthenticated'
  | 'auth.forbidden'
  | 'request.invalid'
  | 'resource.not-found'
  | 'service.unavailable';

export interface SafeReportHttpErrorDto {
  readonly code: SafeReportHttpCode;
  readonly retryable: boolean;
  readonly correlationId: string;
}

export function safeReportHttpException(
  status: HttpStatus,
  code: SafeReportHttpCode,
  retryable = false,
): HttpException {
  return new HttpException(safeReportHttpError(code, retryable), status);
}

export function safeReportHttpError(
  code: SafeReportHttpCode,
  retryable = false,
): SafeReportHttpErrorDto {
  return { code, retryable, correlationId: `reporting_${randomUUID()}` };
}

@Catch()
export class ReportSafeHttpExceptionFilter implements ExceptionFilter {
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
    response.status(mappedStatus).json(safeReportHttpError(code, retryable));
  }
}

export function readNormalSession(request: ReportSecurityHttpRequest): string | undefined {
  const header = request.headers.cookie;
  if (typeof header !== 'string') return undefined;
  let result: string | undefined;
  for (const segment of header.split(';')) {
    const separator = segment.indexOf('=');
    if (separator < 0 || segment.slice(0, separator).trim() !== NORMAL_SESSION_COOKIE) continue;
    if (result !== undefined) return undefined;
    const encoded = segment.slice(separator + 1).trim();
    try {
      const value = decodeURIComponent(encoded);
      if (!boundedSecret(value)) return undefined;
      result = value;
    } catch {
      return undefined;
    }
  }
  return result;
}

export function requireExactTrustedOrigin(
  request: ReportSecurityHttpRequest,
  trustedOrigins: readonly string[],
): void {
  const value = request.headers.origin;
  if (typeof value !== 'string' || !trustedOrigins.includes(value)) {
    throw safeReportHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
  }
}

function boundedSecret(value: string): boolean {
  return value.length >= 32 && value.length <= 512 && !/[\s,]/.test(value);
}

function mapStatus(status: number): [number, SafeReportHttpCode, boolean] {
  if (status === 400) return [400, 'request.invalid', false];
  if (status === 401) return [401, 'auth.unauthenticated', false];
  if (status === 403) return [403, 'auth.forbidden', false];
  if (status === 404) return [404, 'resource.not-found', false];
  if (status === 503) return [503, 'service.unavailable', true];
  return [500, 'service.unavailable', false];
}

function isSafeError(value: unknown, status: number): value is SafeReportHttpErrorDto {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  const [, expectedCode, expectedRetryable] = mapStatus(status);
  return (
    Object.keys(candidate).sort().join(',') === 'code,correlationId,retryable' &&
    candidate['code'] === expectedCode &&
    candidate['retryable'] === expectedRetryable &&
    typeof candidate['correlationId'] === 'string' &&
    /^reporting_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      candidate['correlationId'],
    )
  );
}
