import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { BoardSafeHttpExceptionFilter, safeBoardHttpException } from './safe-http-error.js';

describe('BoardSafeHttpExceptionFilter', () => {
  it.each([
    {
      code: 'auth.forbidden',
      retryable: false,
      correlationId: 'board_00000000-0000-4000-8000-000000000000',
      providerBody: 'token tok_secret at https://provider.invalid/private',
    },
    {
      code: 'resource.not-found',
      retryable: false,
      correlationId: 'board_00000000-0000-4000-8000-000000000000',
    },
    {
      code: 'auth.forbidden',
      retryable: true,
      correlationId: 'request-provider-secret',
    },
  ])('replaces a safe-looking malicious payload with a canonical shape', payload => {
    const released = catchWithFilter(new HttpException(payload, HttpStatus.FORBIDDEN));

    expect(released.status).toBe(HttpStatus.FORBIDDEN);
    expect(released.body).toMatchObject({ code: 'auth.forbidden', retryable: false });
    expect(Object.keys(released.body as object).sort()).toEqual([
      'code',
      'correlationId',
      'retryable',
    ]);
    expect(JSON.stringify(released.body)).not.toContain('tok_secret');
    expect(JSON.stringify(released.body)).not.toContain('provider.invalid');
    expect(JSON.stringify(released.body)).not.toContain('request-provider-secret');
  });

  it('preserves only a canonical status-matched exception', () => {
    const canonical = safeBoardHttpException(
      HttpStatus.SERVICE_UNAVAILABLE,
      'storage.unavailable',
      true,
    );
    const released = catchWithFilter(canonical);

    expect(released.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(released.body).toBe(canonical.getResponse());
  });
});

function catchWithFilter(exception: unknown): { status: number; body: unknown } {
  const released: { status: number; body: unknown } = { status: 0, body: undefined };
  const json = vi.fn((body: unknown) => {
    released.body = body;
  });
  const status = vi.fn((code: number) => {
    released.status = code;
    return { json };
  });
  new BoardSafeHttpExceptionFilter().catch(exception, {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as never);
  return released;
}
