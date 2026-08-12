import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Optional,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  authorizeReportResource,
  type ReportRecord,
  type ReportSessionAuthorityReader,
} from './index.js';
import { DeployMissionReportCommand } from './cqrs/commands/deploy-mission-report.command.js';
import { ReadReportQuery } from './cqrs/queries/read-report.query.js';
import type { ReportingSecurityOptions } from './composition/security/reporting-security.options.js';
import {
  readNormalSession,
  requireExactTrustedOrigin,
  safeReportHttpException,
  type ReportSecurityHttpRequest,
} from './adapters/inbound/http/report-http-security.js';
import { REPORT_SECURITY_OPTIONS, REPORT_SESSIONS } from './providers/report.tokens.js';
import { ReportingPrismaClientService } from './composition/runtime/reporting-prisma-client.service.js';

interface DeployMissionBody {
  reportId: string;
  teamId: string;
  missionId: string;
  title: string;
  sections: Array<{
    id: string;
    goalId: string;
    title: string;
    summary: string;
    order: number;
  }>;
  documentSnapshot?: {
    documentId: string;
    documentTitle: string;
    source: string;
    blocks: Array<{ id: string; type: string; text: string; candidate?: boolean }>;
    candidateAnchorIds: string[];
  };
}

@Controller('report')
export class ReportHttpController {
  constructor(
    @Inject(CommandBus)
    private readonly commandBus: CommandBus,
    @Inject(QueryBus)
    private readonly queryBus: QueryBus,
    @Inject(REPORT_SESSIONS)
    private readonly sessions: ReportSessionAuthorityReader,
    @Inject(REPORT_SECURITY_OPTIONS)
    private readonly security: ReportingSecurityOptions,
    @Optional()
    @Inject(ReportingPrismaClientService)
    private readonly database?: ReportingPrismaClientService,
  ) {}

  /**
   * 미션 배포 — Initialize + CaptureOutline + (optional) DocumentSnapshot을 하나의 HTTP 호출로 묶는다.
   * 웹 앱의 MissionEditorModal 배포 버튼이 호출하는 진입점.
   */
  @Post('deploy')
  @HttpCode(201)
  async deployMission(@Body() body: DeployMissionBody, @Req() request: ReportSecurityHttpRequest) {
    requireExactTrustedOrigin(request, this.security.trustedOrigins);
    const subject = await this.requireSubject(request);
    if (!body?.reportId || !body?.teamId || !body?.missionId || !body?.title) {
      throw safeReportHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }
    const access = authorizeReportResource(subject, body.teamId, 'write');
    this.requireAccess(access);
    try {
      const record = await this.commandBus.execute<DeployMissionReportCommand, ReportRecord>(
        new DeployMissionReportCommand({
          reportId: body.reportId,
          teamId: body.teamId,
          missionId: body.missionId,
          title: body.title,
          sections: body.sections,
          documentSnapshot: body.documentSnapshot,
          actor: { id: access.principalId, kind: 'user' },
        }),
      );
      return {
        reportId: body.reportId,
        missionId: body.missionId,
        revision: record.revision,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw safeReportHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'service.unavailable', true);
    }
  }

  @Get('health')
  @HttpCode(200)
  async health() {
    if (this.database && !(await this.database.isReady())) {
      throw safeReportHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'service.unavailable', true);
    }
    return { ok: true };
  }

  @Get(':reportId')
  async getReport(@Param('reportId') reportId: string, @Req() request: ReportSecurityHttpRequest) {
    const subject = await this.requireSubject(request);
    if (!reportId) {
      throw safeReportHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    }
    try {
      const record = await this.queryBus.execute<ReadReportQuery, ReportRecord | undefined>(
        new ReadReportQuery(reportId),
      );
      if (!record) this.throwNotFound();
      const access = authorizeReportResource(subject, record.report.teamId, 'read');
      this.requireAccess(access);
      return record;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw safeReportHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'service.unavailable', true);
    }
  }

  private async requireSubject(request: ReportSecurityHttpRequest) {
    const opaqueSession = readNormalSession(request);
    if (!opaqueSession) {
      throw safeReportHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
    }
    const subject = await this.sessions.read(opaqueSession);
    if (!subject) {
      throw safeReportHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
    }
    return subject;
  }

  private requireAccess(
    decision: ReturnType<typeof authorizeReportResource>,
  ): asserts decision is Extract<
    ReturnType<typeof authorizeReportResource>,
    { readonly allowed: true }
  > {
    if (decision.allowed) return;
    if (decision.reason === 'forbidden') {
      throw safeReportHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
    this.throwNotFound();
  }

  private throwNotFound(): never {
    throw safeReportHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  }
}
