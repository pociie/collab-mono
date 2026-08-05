import { status, type Metadata } from '@grpc/grpc-js';
import type { ReportCommandPort } from '../../../application/ports/inbound/report-command-port.js';
import type { ReportReaderPort } from '../../../application/ports/inbound/report-reader-port.js';
import {
  authorizeReportResource,
  type ReportSubject,
} from '../../../domain/report/report-authorization.js';
import {
  ReportGrpcSafeError,
} from './security/report-grpc-authority.js';
import type { ReportGrpcAuthorityResolver } from './security/report-grpc-authority.js';

export type GrpcReportRecordResponse = { recordJson: Buffer };
export type ReportGrpcMetadata = Pick<Metadata, 'get'>;

type ReportRequest = { reportId: string };

export interface ReportGrpcHandler {
  initialize(req: {
    reportId: string; teamId: string; missionId: string; title: string;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  captureOutline(req: {
    reportId: string;
    sections: Array<{
      id: string; goalId: string; title: string; summary: string; order: number;
      workflowId?: string; stepIds: string[]; adjustmentRequestIds: string[]; evidenceIds: string[];
    }>;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  captureWorkflowSnapshot(req: {
    reportId: string; snapshotJson: Buffer;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  submitWorkspaceResult(req: ReportRequest, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  openReviewSession(req: {
    reportId: string; sessionId: string;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  recordFeedback(req: {
    reportId: string; sessionId: string; feedbackId: string; sectionId: string;
    goalId?: string; adjustmentRequestId?: string; quote?: string; body: string;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  resolveFeedback(req: {
    reportId: string; sessionId: string; feedbackId: string; resolvedAt?: string;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  acceptDecision(req: {
    reportId: string; sessionId: string; decisionId: string; sectionId: string;
    goalId: string; adjustmentRequestId?: string; selectedOptionIds: string[]; rationale?: string;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  attachEvidence(req: {
    reportId: string;
    evidence: {
      id: string; kind: string; label: string; goalId?: string; workflowId?: string;
      stepId?: string; adjustmentRequestId?: string; ref?: string; preview?: string;
      beforeRef?: string; afterRef?: string;
    };
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  preparePublication(req: {
    reportId: string; publicationId: string; target: string; evidenceIds: string[];
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  completePublication(req: {
    reportId: string; publicationId: string; externalRef?: string;
  }, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
  readReport(req: ReportRequest, metadata: ReportGrpcMetadata): Promise<GrpcReportRecordResponse>;
}

export const createReportGrpcAdapter = (deps: {
  commands: ReportCommandPort;
  reader: ReportReaderPort;
  authority: ReportGrpcAuthorityResolver;
}): ReportGrpcHandler => {
  const write = async (
    reportId: string,
    metadata: ReportGrpcMetadata,
    conduct: (actor: { id: string; kind: 'user' }) => Promise<unknown>,
  ): Promise<GrpcReportRecordResponse> => safeGrpc(async () => {
    const authority = await deps.authority.resolve(metadata, 'report:write');
    const record = await requireReport(reportId);
    requireAccess(authority.subject, record.report.teamId, 'write');
    return encode(await conduct({ id: authority.subject.principalId, kind: 'user' }));
  });

  const requireReport = async (reportId: string) => {
    const record = await deps.reader.read(reportId);
    if (!record) throw new ReportGrpcSafeError(status.NOT_FOUND, 'resource.not-found');
    return record;
  };

  return {
    initialize: (request, metadata) => safeGrpc(async () => {
      const authority = await deps.authority.resolve(metadata, 'report:write');
      requireValidInitialize(request);
      requireAccess(authority.subject, request.teamId, 'write');
      return encode(await deps.commands.initialize({
        reportId: request.reportId,
        teamId: request.teamId,
        missionId: request.missionId,
        title: request.title,
        actor: { id: authority.subject.principalId, kind: 'user' },
      }));
    }),
    captureOutline: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.captureOutline({
        reportId: request.reportId,
        sections: request.sections.map(section => ({
          id: section.id,
          goalId: section.goalId,
          title: section.title,
          summary: section.summary,
          order: section.order,
          workflowId: section.workflowId,
          stepIds: section.stepIds,
          adjustmentRequestIds: section.adjustmentRequestIds,
          evidenceIds: section.evidenceIds,
        })),
        actor,
      }),
    ),
    captureWorkflowSnapshot: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.captureWorkflowSnapshot({
        reportId: request.reportId,
        snapshot: parseJsonBuffer(request.snapshotJson),
        actor,
      }),
    ),
    submitWorkspaceResult: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.submitWorkspaceResult({ reportId: request.reportId, actor }),
    ),
    openReviewSession: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.openReviewSession({
        reportId: request.reportId,
        sessionId: request.sessionId,
        actor,
      }),
    ),
    recordFeedback: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.recordFeedback({
        reportId: request.reportId,
        sessionId: request.sessionId,
        feedbackId: request.feedbackId,
        sectionId: request.sectionId,
        goalId: request.goalId,
        adjustmentRequestId: request.adjustmentRequestId,
        authorId: actor.id,
        quote: request.quote,
        body: request.body,
        actor,
      }),
    ),
    resolveFeedback: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.resolveFeedback({
        reportId: request.reportId,
        sessionId: request.sessionId,
        feedbackId: request.feedbackId,
        resolvedAt: request.resolvedAt,
        actor,
      }),
    ),
    acceptDecision: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.acceptDecision({
        reportId: request.reportId,
        sessionId: request.sessionId,
        decisionId: request.decisionId,
        sectionId: request.sectionId,
        goalId: request.goalId,
        adjustmentRequestId: request.adjustmentRequestId,
        selectedOptionIds: request.selectedOptionIds,
        rationale: request.rationale,
        actor,
      }),
    ),
    attachEvidence: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.attachEvidence({
        reportId: request.reportId,
        evidence: { ...request.evidence, kind: request.evidence.kind as never },
        actor,
      }),
    ),
    preparePublication: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.preparePublication({
        reportId: request.reportId,
        publicationId: request.publicationId,
        target: request.target as never,
        evidenceIds: request.evidenceIds,
        actor,
      }),
    ),
    completePublication: (request, metadata) => write(request.reportId, metadata, actor =>
      deps.commands.completePublication({
        reportId: request.reportId,
        publicationId: request.publicationId,
        externalRef: request.externalRef,
        actor,
      }),
    ),
    readReport: (request, metadata) => safeGrpc(async () => {
      const authority = await deps.authority.resolve(metadata, 'report:read');
      const record = await requireReport(request.reportId);
      requireAccess(authority.subject, record.report.teamId, 'read');
      return encode(record);
    }),
  };
};

function requireAccess(
  subject: ReportSubject,
  teamId: string,
  action: 'read' | 'write',
): void {
  const decision = authorizeReportResource(subject, teamId, action);
  if (decision.allowed) return;
  if (decision.reason === 'forbidden') {
    throw new ReportGrpcSafeError(status.PERMISSION_DENIED, 'auth.forbidden');
  }
  throw new ReportGrpcSafeError(status.NOT_FOUND, 'resource.not-found');
}

async function safeGrpc(task: () => Promise<GrpcReportRecordResponse>): Promise<GrpcReportRecordResponse> {
  try {
    return await task();
  } catch (error) {
    if (error instanceof ReportGrpcSafeError) throw error;
    throw new ReportGrpcSafeError(status.UNAVAILABLE, 'service.unavailable');
  }
}

function requireValidInitialize(request: {
  reportId: string; teamId: string; missionId: string; title: string;
}): void {
  if (!request.reportId || !request.teamId || !request.missionId || !request.title) {
    throw new ReportGrpcSafeError(status.INVALID_ARGUMENT, 'request.invalid');
  }
}

function parseJsonBuffer(value: Buffer): never {
  try {
    return JSON.parse(value.toString('utf8')) as never;
  } catch {
    throw new ReportGrpcSafeError(status.INVALID_ARGUMENT, 'request.invalid');
  }
}

function encode(value: unknown): GrpcReportRecordResponse {
  return { recordJson: Buffer.from(JSON.stringify(value)) };
}

export * from './security/report-grpc-authority.js';
