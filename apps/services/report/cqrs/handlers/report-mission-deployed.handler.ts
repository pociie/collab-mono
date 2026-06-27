import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { ReportMissionDeployedEvent } from '../events/report-mission-deployed.event.js';

@EventsHandler(ReportMissionDeployedEvent)
export class ReportMissionDeployedHandler implements IEventHandler<ReportMissionDeployedEvent> {
  handle(_event: ReportMissionDeployedEvent) {
    // Extension point for future projections/integration events.
  }
}
