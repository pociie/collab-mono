import 'reflect-metadata';
import {
  Controller, Post, Get,
  Body, Param,
  HttpCode, HttpException, HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { ReportRecord } from '@collab/service-reporting';
import { DeployMissionReportCommand } from './cqrs/commands/deploy-mission-report.command.js';
import { ReadReportQuery } from './cqrs/queries/read-report.query.js';

interface DeployMissionBody {
  reportId:  string;
  missionId: string;
  title:     string;
  userId:    string;
  sections:  Array<{
    id:      string;
    goalId:  string;
    title:   string;
    summary: string;
    order:   number;
  }>;
  documentSnapshot?: {
    documentId:         string;
    documentTitle:      string;
    source:             string;
    blocks:             Array<{ id: string; type: string; text: string; candidate?: boolean }>;
    candidateAnchorIds: string[];
  };
}

@Controller('report')
export class ReportHttpController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  /**
   * 미션 배포 — Initialize + CaptureOutline + (optional) DocumentSnapshot을 하나의 HTTP 호출로 묶는다.
   * 웹 앱의 MissionEditorModal 배포 버튼이 호출하는 진입점.
   */
  @Post('deploy')
  @HttpCode(201)
  async deployMission(@Body() body: DeployMissionBody) {
    if (!body?.reportId || !body?.missionId || !body?.title || !body?.userId) {
      throw new HttpException(
        'reportId, missionId, title, userId are required',
        HttpStatus.BAD_REQUEST,
      );
    }

    const record = await this.commandBus.execute<
      DeployMissionReportCommand,
      ReportRecord
    >(new DeployMissionReportCommand(body));

    return {
      reportId:  body.reportId,
      missionId: body.missionId,
      revision:  record.revision,
    };
  }

  @Get('health')
  @HttpCode(200)
  health() {
    return { ok: true };
  }

  @Get(':reportId')
  async getReport(@Param('reportId') reportId: string) {
    if (!reportId) {
      throw new HttpException('reportId is required', HttpStatus.BAD_REQUEST);
    }
    const record = await this.queryBus.execute<
      ReadReportQuery,
      ReportRecord | undefined
    >(new ReadReportQuery(reportId));
    if (!record) {
      throw new HttpException('report not found', HttpStatus.NOT_FOUND);
    }
    return record;
  }
}
