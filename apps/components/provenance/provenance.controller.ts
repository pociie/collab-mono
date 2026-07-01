import 'reflect-metadata';
import { Controller, Inject } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { createProvenanceGrpcAdapter, type ProvenanceGrpcHandler } from '@collab/service-provenance/grpc';
import type { TraceEvidence, TracePublication } from '@collab/service-provenance';

@Controller()
export class ProvenanceController {
  private readonly handler: ProvenanceGrpcHandler;

  constructor(
    @Inject('TRACE_EVIDENCE') traceEvidence: TraceEvidence,
    @Inject('TRACE_PUBLICATION') tracePublication: TracePublication,
  ) {
    this.handler = createProvenanceGrpcAdapter(traceEvidence, tracePublication);
  }

  @GrpcMethod('ProvenanceService', 'TraceEvidence')
  traceEvidence(req: Parameters<ProvenanceGrpcHandler['traceEvidence']>[0]) {
    return this.handler.traceEvidence(req);
  }

  @GrpcMethod('ProvenanceService', 'TracePublication')
  tracePublication(req: Parameters<ProvenanceGrpcHandler['tracePublication']>[0]) {
    return this.handler.tracePublication(req);
  }
}
