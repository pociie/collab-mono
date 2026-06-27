import { DeployMissionReportHandler } from './handlers/deploy-mission-report.handler.js';
import { ReadReportHandler } from './handlers/read-report.handler.js';
import { ReportMissionDeployedHandler } from './handlers/report-mission-deployed.handler.js';

export const reportCommandHandlers = [
  DeployMissionReportHandler,
];

export const reportQueryHandlers = [
  ReadReportHandler,
];

export const reportEventHandlers = [
  ReportMissionDeployedHandler,
];
