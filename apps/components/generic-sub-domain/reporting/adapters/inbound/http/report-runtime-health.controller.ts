import { Controller, Get, HttpCode, HttpStatus, Inject } from '@nestjs/common';
import {
  REPORT_RUNTIME_ACCEPTANCE,
  REPORT_RUNTIME_DEPENDENCY_READINESS,
  type ReportRuntimeAcceptance,
  type ReportRuntimeDependencyReadiness,
} from './report-runtime-health.contract.js';
import { safeReportHttpException } from './report-http-security.js';

@Controller()
export class ReportRuntimeHealthController {
  constructor(
    @Inject(REPORT_RUNTIME_ACCEPTANCE)
    private readonly readinessState: ReportRuntimeAcceptance,
    @Inject(REPORT_RUNTIME_DEPENDENCY_READINESS)
    private readonly database: ReportRuntimeDependencyReadiness,
  ) {}

  @Get('liveness')
  @HttpCode(HttpStatus.OK)
  liveness() {
    return { ok: true };
  }

  @Get('readiness')
  @HttpCode(HttpStatus.OK)
  readiness() {
    return this.requireReadiness();
  }

  @Get('report/health')
  @HttpCode(HttpStatus.OK)
  reportHealth() {
    return this.requireReadiness();
  }

  private async requireReadiness() {
    if (!this.readinessState.isAcceptingRequests()) {
      throw unavailable();
    }

    try {
      if (!(await this.database.isReady())) throw unavailable();
    } catch {
      throw unavailable();
    }

    return { ok: true };
  }
}

function unavailable() {
  return safeReportHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'service.unavailable', true);
}
