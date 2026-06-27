// gRPC 인바운드 어댑터 포트 — NestJS @nestjs/microservices 구현 계약
//
// 실제 NestJS 구현:
//   @GrpcMethod('ProvenanceService', '<Method>')
//   async <method>(request: <Request>): Promise<GrpcTraceResultResponse> {
//     const result = await this.useCase.execute(request);
//     return toGrpcResponse(result);
//   }
//
// NestJS 설치 후 apps/services/provenance-app/provenance.controller.ts 에 구현한다.
import type { TraceEvidence } from '../../../application/ports/inbound/trace-evidence.js';
import type { TracePublication } from '../../../application/ports/inbound/trace-publication.js';

export type GrpcTraceResultResponse = {
  pathsJson:       Buffer; // JSON-serialized ProvenancePath[]
  diagnosticsJson: Buffer; // JSON-serialized TrackingDiagnostic[]
};

export interface ProvenanceGrpcHandler {
  traceEvidence(req: {
    reportId: string;
    evidenceId: string;
  }): Promise<GrpcTraceResultResponse>;

  tracePublication(req: {
    reportId: string;
    publicationId: string;
  }): Promise<GrpcTraceResultResponse>;
}

export const createProvenanceGrpcAdapter = (
  traceEvidence: TraceEvidence,
  tracePublication: TracePublication,
): ProvenanceGrpcHandler => ({
  async traceEvidence({ reportId, evidenceId }) {
    const result = await traceEvidence.execute({ reportId, evidenceId });
    return {
      pathsJson:       Buffer.from(JSON.stringify(result.paths)),
      diagnosticsJson: Buffer.from(JSON.stringify(result.diagnostics)),
    };
  },

  async tracePublication({ reportId, publicationId }) {
    const result = await tracePublication.execute({ reportId, publicationId });
    return {
      pathsJson:       Buffer.from(JSON.stringify(result.paths)),
      diagnosticsJson: Buffer.from(JSON.stringify(result.diagnostics)),
    };
  },
});
