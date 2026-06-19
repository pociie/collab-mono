import 'reflect-metadata';
import { Controller, Inject } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { createTrackerGrpcAdapter, type TrackerGrpcHandler } from '@collab/service-tracker/grpc';
import type { TraceEvidence, TracePublication } from '@collab/service-tracker';

@Controller()
export class TrackerController {
  private readonly handler: TrackerGrpcHandler;

  constructor(
    @Inject('TRACE_EVIDENCE') traceEvidence: TraceEvidence,
    @Inject('TRACE_PUBLICATION') tracePublication: TracePublication,
  ) {
    this.handler = createTrackerGrpcAdapter(traceEvidence, tracePublication);
  }

  @GrpcMethod('TrackerService', 'TraceEvidence')
  traceEvidence(req: Parameters<TrackerGrpcHandler['traceEvidence']>[0]) {
    return this.handler.traceEvidence(req);
  }

  @GrpcMethod('TrackerService', 'TracePublication')
  tracePublication(req: Parameters<TrackerGrpcHandler['tracePublication']>[0]) {
    return this.handler.tracePublication(req);
  }
}
