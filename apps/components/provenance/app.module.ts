import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { ProvenanceController } from './provenance.controller.js';
import { createDaprReportTraceReader } from '@collab/service-provenance/dapr';
import {
  createProvenanceComposition,
  createEngineHierarchyRelationInspector,
} from '@collab/service-provenance/engine';
import { DaprClient } from '@dapr/dapr';

const dapr = new DaprClient();
const reportTraceReader = createDaprReportTraceReader(dapr);
const hierarchyRelationInspector = createEngineHierarchyRelationInspector();
const composition = createProvenanceComposition({ reportTraceReader, hierarchyRelationInspector });

@Module({
  controllers: [ProvenanceController],
  providers: [
    { provide: 'TRACE_EVIDENCE', useValue: composition.traceEvidence },
    { provide: 'TRACE_PUBLICATION', useValue: composition.tracePublication },
  ],
})
export class AppModule {}
