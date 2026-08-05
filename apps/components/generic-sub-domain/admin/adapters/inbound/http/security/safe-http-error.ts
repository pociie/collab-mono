import { randomUUID } from 'node:crypto';
import { HttpException, type HttpStatus } from '@nestjs/common';
import type { SafeErrorDto } from '../../../../application/security-control/security-http.contracts.js';

export function safeHttpException(
  status: HttpStatus,
  code: SafeErrorDto['code'],
  retryable = false,
): HttpException {
  const body: SafeErrorDto = {
    code,
    retryable,
    correlationId: `admin_${randomUUID()}`,
  };
  return new HttpException(body, status);
}
