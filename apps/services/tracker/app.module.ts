import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TrackerController } from './tracker.controller.js';
import { createDaprReportTraceReader } from '@collab/service-tracker/dapr';
import {
  createTrackerComposition,
  createEngineHierarchyRelationInspector,
} from '@collab/service-tracker/engine';
import { DaprClient } from '@dapr/dapr';

const dapr = new DaprClient();
const reportTraceReader = createDaprReportTraceReader(dapr);
const hierarchyRelationInspector = createEngineHierarchyRelationInspector();
const composition = createTrackerComposition({ reportTraceReader, hierarchyRelationInspector });

@Module({
  controllers: [TrackerController],
  providers: [
    { provide: 'TRACE_EVIDENCE', useValue: composition.traceEvidence },
    { provide: 'TRACE_PUBLICATION', useValue: composition.tracePublication },
  ],
})
export class AppModule {}
