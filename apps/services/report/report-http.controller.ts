import 'reflect-metadata';
import {
  Controller, Post, Get,
  Body, Param,
  HttpCode, HttpException, HttpStatus,
  Inject,
} from '@nestjs/common';
import type { ReportCommandPort } from '@collab/service-report';
import type { ReportReaderPort } from '@collab/service-report';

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
    @Inject('REPORT_COMMANDS') private readonly commands: ReportCommandPort,
    @Inject('REPORT_READER')   private readonly reader:   ReportReaderPort,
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

    const actor = { id: body.userId, kind: 'user' as const };

    // 1. 보고서 초기화
    await this.commands.initialize({
      reportId:  body.reportId,
      missionId: body.missionId,
      title:     body.title,
      actor,
    });

    // 2. 목표 구조 캡처
    const record = await this.commands.captureOutline({
      reportId: body.reportId,
      sections: (body.sections ?? []).map((s, idx) => ({
        id:                     s.id,
        goalId:                 s.goalId,
        title:                  s.title,
        summary:                s.summary,
        order:                  s.order ?? idx,
        stepIds:                [],
        adjustmentRequestIds:   [],
        evidenceIds:            [],
      })),
      actor,
    });

    // 3. 원문 문서 스냅샷 캡처 (선택)
    if (body.documentSnapshot) {
      const ds = body.documentSnapshot;
      await this.commands.captureDocumentSnapshot({
        reportId: body.reportId,
        snapshot: {
          reportId:           body.reportId,
          missionId:          body.missionId,
          documentId:         ds.documentId,
          documentTitle:      ds.documentTitle,
          source:             ds.source,
          capturedAt:         new Date().toISOString(),
          blocks:             ds.blocks,
          candidateAnchorIds: ds.candidateAnchorIds,
        },
        actor,
      });
    }

    return {
      reportId:  body.reportId,
      missionId: body.missionId,
      revision:  record.revision,
    };
  }

  @Get(':reportId')
  async getReport(@Param('reportId') reportId: string) {
    if (!reportId) {
      throw new HttpException('reportId is required', HttpStatus.BAD_REQUEST);
    }
    const record = await this.reader.read(reportId);
    if (!record) {
      throw new HttpException('report not found', HttpStatus.NOT_FOUND);
    }
    return record;
  }

  @Get('health')
  @HttpCode(200)
  health() {
    return { ok: true };
  }
}
