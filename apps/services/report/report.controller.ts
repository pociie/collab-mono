import 'reflect-metadata';
import { Controller, Inject } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { createReportGrpcAdapter, type ReportGrpcHandler } from '@collab/service-reporting/grpc';
import type { ReportCommandPort, ReportReaderPort } from '@collab/service-reporting';
import { REPORT_COMMANDS, REPORT_READER } from './providers/report.tokens.js';

@Controller()
export class ReportController {
  private readonly handler: ReportGrpcHandler;

  constructor(
    @Inject(REPORT_COMMANDS) commands: ReportCommandPort,
    @Inject(REPORT_READER) reader: ReportReaderPort,
  ) {
    this.handler = createReportGrpcAdapter(commands, reader);
  }

  @GrpcMethod('ReportService', 'Initialize')
  initialize(req: Parameters<ReportGrpcHandler['initialize']>[0]) {
    return this.handler.initialize(req);
  }

  @GrpcMethod('ReportService', 'CaptureOutline')
  captureOutline(req: Parameters<ReportGrpcHandler['captureOutline']>[0]) {
    return this.handler.captureOutline(req);
  }

  @GrpcMethod('ReportService', 'CaptureWorkflowSnapshot')
  captureWorkflowSnapshot(req: Parameters<ReportGrpcHandler['captureWorkflowSnapshot']>[0]) {
    return this.handler.captureWorkflowSnapshot(req);
  }

  @GrpcMethod('ReportService', 'SubmitWorkspaceResult')
  submitWorkspaceResult(req: Parameters<ReportGrpcHandler['submitWorkspaceResult']>[0]) {
    return this.handler.submitWorkspaceResult(req);
  }

  @GrpcMethod('ReportService', 'OpenReviewSession')
  openReviewSession(req: Parameters<ReportGrpcHandler['openReviewSession']>[0]) {
    return this.handler.openReviewSession(req);
  }

  @GrpcMethod('ReportService', 'RecordFeedback')
  recordFeedback(req: Parameters<ReportGrpcHandler['recordFeedback']>[0]) {
    return this.handler.recordFeedback(req);
  }

  @GrpcMethod('ReportService', 'ResolveFeedback')
  resolveFeedback(req: Parameters<ReportGrpcHandler['resolveFeedback']>[0]) {
    return this.handler.resolveFeedback(req);
  }

  @GrpcMethod('ReportService', 'AcceptDecision')
  acceptDecision(req: Parameters<ReportGrpcHandler['acceptDecision']>[0]) {
    return this.handler.acceptDecision(req);
  }

  @GrpcMethod('ReportService', 'AttachEvidence')
  attachEvidence(req: Parameters<ReportGrpcHandler['attachEvidence']>[0]) {
    return this.handler.attachEvidence(req);
  }

  @GrpcMethod('ReportService', 'PreparePublication')
  preparePublication(req: Parameters<ReportGrpcHandler['preparePublication']>[0]) {
    return this.handler.preparePublication(req);
  }

  @GrpcMethod('ReportService', 'CompletePublication')
  completePublication(req: Parameters<ReportGrpcHandler['completePublication']>[0]) {
    return this.handler.completePublication(req);
  }

  @GrpcMethod('ReportService', 'ReadReport')
  readReport(req: Parameters<ReportGrpcHandler['readReport']>[0]) {
    return this.handler.readReport(req);
  }
}
