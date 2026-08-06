import 'reflect-metadata';
import { Controller, Inject } from '@nestjs/common';
import { status, type Metadata } from '@grpc/grpc-js';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import {
  createReportGrpcAdapter,
  ReportGrpcSafeError,
  type ReportGrpcHandler,
} from './adapters/inbound/grpc/report-grpc-adapter.js';
import type { ReportCommandPort, ReportReaderPort } from './index.js';
import type { ReportGrpcAuthorityResolver } from './adapters/inbound/grpc/security/report-grpc-authority.js';
import {
  REPORT_COMMANDS,
  REPORT_GRPC_AUTHORITY,
  REPORT_READER,
} from './providers/report.tokens.js';

@Controller()
export class ReportController {
  private readonly handler: ReportGrpcHandler;

  constructor(
    @Inject(REPORT_COMMANDS) commands: ReportCommandPort,
    @Inject(REPORT_READER) reader: ReportReaderPort,
    @Inject(REPORT_GRPC_AUTHORITY) authority: ReportGrpcAuthorityResolver,
  ) {
    this.handler = createReportGrpcAdapter({ commands, reader, authority });
  }

  @GrpcMethod('ReportService', 'Initialize')
  initialize(req: Parameters<ReportGrpcHandler['initialize']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.initialize(req, metadata));
  }

  @GrpcMethod('ReportService', 'CaptureOutline')
  captureOutline(req: Parameters<ReportGrpcHandler['captureOutline']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.captureOutline(req, metadata));
  }

  @GrpcMethod('ReportService', 'CaptureWorkflowSnapshot')
  captureWorkflowSnapshot(
    req: Parameters<ReportGrpcHandler['captureWorkflowSnapshot']>[0],
    metadata: Metadata,
  ) {
    return this.invoke(() => this.handler.captureWorkflowSnapshot(req, metadata));
  }

  @GrpcMethod('ReportService', 'SubmitWorkspaceResult')
  submitWorkspaceResult(
    req: Parameters<ReportGrpcHandler['submitWorkspaceResult']>[0],
    metadata: Metadata,
  ) {
    return this.invoke(() => this.handler.submitWorkspaceResult(req, metadata));
  }

  @GrpcMethod('ReportService', 'OpenReviewSession')
  openReviewSession(
    req: Parameters<ReportGrpcHandler['openReviewSession']>[0],
    metadata: Metadata,
  ) {
    return this.invoke(() => this.handler.openReviewSession(req, metadata));
  }

  @GrpcMethod('ReportService', 'RecordFeedback')
  recordFeedback(req: Parameters<ReportGrpcHandler['recordFeedback']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.recordFeedback(req, metadata));
  }

  @GrpcMethod('ReportService', 'ResolveFeedback')
  resolveFeedback(req: Parameters<ReportGrpcHandler['resolveFeedback']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.resolveFeedback(req, metadata));
  }

  @GrpcMethod('ReportService', 'AcceptDecision')
  acceptDecision(req: Parameters<ReportGrpcHandler['acceptDecision']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.acceptDecision(req, metadata));
  }

  @GrpcMethod('ReportService', 'AttachEvidence')
  attachEvidence(req: Parameters<ReportGrpcHandler['attachEvidence']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.attachEvidence(req, metadata));
  }

  @GrpcMethod('ReportService', 'PreparePublication')
  preparePublication(
    req: Parameters<ReportGrpcHandler['preparePublication']>[0],
    metadata: Metadata,
  ) {
    return this.invoke(() => this.handler.preparePublication(req, metadata));
  }

  @GrpcMethod('ReportService', 'CompletePublication')
  completePublication(
    req: Parameters<ReportGrpcHandler['completePublication']>[0],
    metadata: Metadata,
  ) {
    return this.invoke(() => this.handler.completePublication(req, metadata));
  }

  @GrpcMethod('ReportService', 'ReadReport')
  readReport(req: Parameters<ReportGrpcHandler['readReport']>[0], metadata: Metadata) {
    return this.invoke(() => this.handler.readReport(req, metadata));
  }

  private async invoke<T>(task: () => Promise<T>): Promise<T> {
    try {
      return await task();
    } catch (error) {
      const safe = error instanceof ReportGrpcSafeError
        ? error
        : new ReportGrpcSafeError(status.UNAVAILABLE, 'service.unavailable');
      throw new RpcException({ code: safe.code, message: safe.details });
    }
  }
}
