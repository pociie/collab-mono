// gRPC 인바운드 어댑터 포트 — NestJS @nestjs/microservices 구현 계약
//
// 실제 NestJS 구현:
//   @GrpcMethod('ReportService', '<Method>')
//   async <method>(request: <Request>): Promise<{ recordJson: Buffer }> {
//     const result = await this.commands.<method>(toCommand(request));
//     return { recordJson: Buffer.from(JSON.stringify(result)) };
//   }
//
// NestJS 설치 후 apps/services/report/src/report.controller.ts 에 구현한다.
import type { ReportCommandPort } from '../../../application/ports/inbound/report-command-port.js';
import type { ReportReaderPort } from '../../../application/ports/inbound/report-reader-port.js';

// proto ReportRecordResponse.record_json 에 들어갈 직렬화 결과
export type GrpcReportRecordResponse = { recordJson: Buffer };

// gRPC 서버가 구현해야 하는 핸들러 인터페이스
// @GrpcMethod 데코레이터를 붙이기 전 순수 TypeScript 계약
export interface ReportGrpcHandler {
  initialize(req: {
    reportId: string; missionId: string; title: string;
    actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  captureOutline(req: {
    reportId: string;
    sections: Array<{
      id: string; goalId: string; title: string; summary: string; order: number;
      workflowId?: string; stepIds: string[]; adjustmentRequestIds: string[]; evidenceIds: string[];
    }>;
    actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  captureWorkflowSnapshot(req: {
    reportId: string; snapshotJson: Buffer; actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  submitWorkspaceResult(req: {
    reportId: string; actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  openReviewSession(req: {
    reportId: string; sessionId: string; actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  recordFeedback(req: {
    reportId: string; sessionId: string; feedbackId: string; sectionId: string;
    goalId?: string; adjustmentRequestId?: string;
    authorId: string; quote?: string; body: string;
    actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  resolveFeedback(req: {
    reportId: string; sessionId: string; feedbackId: string;
    resolvedAt?: string; actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  acceptDecision(req: {
    reportId: string; sessionId: string; decisionId: string; sectionId: string;
    goalId: string; adjustmentRequestId?: string;
    selectedOptionIds: string[]; rationale?: string;
    actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  attachEvidence(req: {
    reportId: string;
    evidence: {
      id: string; kind: string; label: string;
      goalId?: string; workflowId?: string; stepId?: string;
      adjustmentRequestId?: string; ref?: string; preview?: string;
      beforeRef?: string; afterRef?: string;
    };
    actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  preparePublication(req: {
    reportId: string; publicationId: string; target: string;
    evidenceIds: string[]; actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  completePublication(req: {
    reportId: string; publicationId: string; externalRef?: string;
    actor: { id: string; kind: string };
  }): Promise<GrpcReportRecordResponse>;

  readReport(req: { reportId: string }): Promise<GrpcReportRecordResponse>;
}

// 어댑터 팩토리 — NestJS @Injectable() 클래스가 이 팩토리를 호출해 구현체를 반환한다
export const createReportGrpcAdapter = (
  commands: ReportCommandPort,
  reader: ReportReaderPort,
): ReportGrpcHandler => ({
  async initialize({ reportId, missionId, title, actor }) {
    const result = await commands.initialize({
      reportId, missionId, title,
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async captureOutline({ reportId, sections, actor }) {
    const result = await commands.captureOutline({
      reportId,
      sections: sections.map(s => ({
        id: s.id, goalId: s.goalId, title: s.title, summary: s.summary, order: s.order,
        workflowId: s.workflowId, stepIds: s.stepIds,
        adjustmentRequestIds: s.adjustmentRequestIds, evidenceIds: s.evidenceIds,
      })),
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async captureWorkflowSnapshot({ reportId, snapshotJson, actor }) {
    const result = await commands.captureWorkflowSnapshot({
      reportId,
      snapshot: JSON.parse(snapshotJson.toString()),
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async submitWorkspaceResult({ reportId, actor }) {
    const result = await commands.submitWorkspaceResult({
      reportId, actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async openReviewSession({ reportId, sessionId, actor }) {
    const result = await commands.openReviewSession({
      reportId, sessionId, actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async recordFeedback({ reportId, sessionId, feedbackId, sectionId, goalId, adjustmentRequestId, authorId, quote, body, actor }) {
    const result = await commands.recordFeedback({
      reportId, sessionId, feedbackId, sectionId, goalId, adjustmentRequestId,
      authorId, quote, body, actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async resolveFeedback({ reportId, sessionId, feedbackId, resolvedAt, actor }) {
    const result = await commands.resolveFeedback({
      reportId, sessionId, feedbackId, resolvedAt,
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async acceptDecision({ reportId, sessionId, decisionId, sectionId, goalId, adjustmentRequestId, selectedOptionIds, rationale, actor }) {
    const result = await commands.acceptDecision({
      reportId, sessionId, decisionId, sectionId, goalId, adjustmentRequestId,
      selectedOptionIds, rationale,
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async attachEvidence({ reportId, evidence, actor }) {
    const result = await commands.attachEvidence({
      reportId,
      evidence: { ...evidence, kind: evidence.kind as never },
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async preparePublication({ reportId, publicationId, target, evidenceIds, actor }) {
    const result = await commands.preparePublication({
      reportId, publicationId, target: target as never, evidenceIds,
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async completePublication({ reportId, publicationId, externalRef, actor }) {
    const result = await commands.completePublication({
      reportId, publicationId, externalRef,
      actor: { id: actor.id, kind: actor.kind as never },
    });
    return { recordJson: Buffer.from(JSON.stringify(result)) };
  },

  async readReport({ reportId }) {
    const result = await reader.read(reportId);
    return { recordJson: Buffer.from(JSON.stringify(result ?? null)) };
  },
});
