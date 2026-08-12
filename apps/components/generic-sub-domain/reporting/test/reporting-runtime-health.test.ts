import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  REPORT_RUNTIME_ACCEPTANCE,
  REPORT_RUNTIME_DEPENDENCY_READINESS,
  type ReportRuntimeAcceptance,
  type ReportRuntimeDependencyReadiness,
} from '../adapters/inbound/http/report-runtime-health.contract.js';
import { ReportRuntimeHealthController } from '../adapters/inbound/http/report-runtime-health.controller.js';
import { ReportingPrismaClientService } from '../composition/runtime/reporting-prisma-client.service.js';
import { ReportingReadinessStateService } from '../composition/runtime/reporting-readiness-state.service.js';
import { reportingRuntimeProviders } from '../composition/runtime/reporting-runtime.providers.js';

describe('Reporting runtime health', () => {
  it('binds adapter readiness tokens to the existing composition services', () => {
    expect(reportingRuntimeProviders).toEqual(
      expect.arrayContaining([
        { provide: REPORT_RUNTIME_ACCEPTANCE, useExisting: ReportingReadinessStateService },
        {
          provide: REPORT_RUNTIME_DEPENDENCY_READINESS,
          useExisting: ReportingPrismaClientService,
        },
      ]),
    );
  });

  it('keeps liveness independent from lifecycle and database state', () => {
    const database = dependencyReadiness(
      vi.fn<() => Promise<boolean>>().mockRejectedValue(new Error('secret database detail')),
    );
    const controller = new ReportRuntimeHealthController(acceptance(false), database);

    expect(controller.liveness()).toEqual({ ok: true });
    expect(database.isReady).not.toHaveBeenCalled();
  });

  it('fails readiness before bootstrap without querying the database', async () => {
    const database = dependencyReadiness(vi.fn<() => Promise<boolean>>().mockResolvedValue(true));
    const controller = new ReportRuntimeHealthController(acceptance(false), database);

    await expectUnavailable(controller.readiness());
    expect(database.isReady).not.toHaveBeenCalled();
  });

  it('serves readiness and the compatible report health alias after bootstrap', async () => {
    const database = dependencyReadiness(vi.fn<() => Promise<boolean>>().mockResolvedValue(true));
    const controller = new ReportRuntimeHealthController(acceptance(true), database);

    await expect(controller.readiness()).resolves.toEqual({ ok: true });
    await expect(controller.reportHealth()).resolves.toEqual({ ok: true });
    expect(database.isReady).toHaveBeenCalledTimes(2);
  });

  it('redacts database failures from readiness responses', async () => {
    const database = dependencyReadiness(
      vi.fn<() => Promise<boolean>>().mockRejectedValue(new Error('token=/secret/path')),
    );
    const controller = new ReportRuntimeHealthController(acceptance(true), database);

    const error = await captureError(controller.readiness());
    expect(error).toBeInstanceOf(HttpException);
    const exception = error as HttpException;
    expect(exception.getStatus()).toBe(503);
    expect(exception.getResponse()).toMatchObject({
      code: 'service.unavailable',
      retryable: true,
    });
    expect(JSON.stringify(exception.getResponse())).not.toContain('/secret/path');
  });

  it('stops readiness before dependency checks once shutdown begins', async () => {
    let acceptingRequests = true;
    const readinessState: ReportRuntimeAcceptance = {
      isAcceptingRequests: () => acceptingRequests,
    };
    const database = dependencyReadiness(vi.fn<() => Promise<boolean>>().mockResolvedValue(true));
    const controller = new ReportRuntimeHealthController(readinessState, database);
    await expect(controller.readiness()).resolves.toEqual({ ok: true });

    acceptingRequests = false;
    await expectUnavailable(controller.readiness());
    expect(database.isReady).toHaveBeenCalledTimes(1);
  });
});

function acceptance(acceptingRequests: boolean): ReportRuntimeAcceptance {
  return { isAcceptingRequests: () => acceptingRequests };
}

function dependencyReadiness(
  isReady: ReportRuntimeDependencyReadiness['isReady'],
): ReportRuntimeDependencyReadiness {
  return { isReady };
}

async function expectUnavailable(promise: Promise<unknown>): Promise<void> {
  const error = await captureError(promise);
  expect(error).toBeInstanceOf(HttpException);
  const exception = error as HttpException;
  expect(exception.getStatus()).toBe(503);
  expect(exception.getResponse()).toMatchObject({
    code: 'service.unavailable',
    retryable: true,
  });
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
    throw new Error('Expected readiness to fail');
  } catch (error) {
    return error;
  }
}
