import type {
  DeployMissionReport,
  ReportCommandPort,
  ReportReaderPort,
} from '@collab/service-reporting';
import type { ReportComposition } from '@collab/service-reporting/engine';
import { createInMemoryReportComposition } from '@collab/service-reporting/engine';
import {
  REPORT_COMMANDS,
  REPORT_COMPOSITION,
  REPORT_DEPLOY_MISSION,
  REPORT_READER,
} from './report.tokens.js';

export const reportProviders = [
  {
    provide: REPORT_COMPOSITION,
    useFactory: (): ReportComposition => createInMemoryReportComposition(),
  },
  {
    provide: REPORT_COMMANDS,
    useFactory: (composition: ReportComposition): ReportCommandPort => composition.commands,
    inject: [REPORT_COMPOSITION],
  },
  {
    provide: REPORT_READER,
    useFactory: (composition: ReportComposition): ReportReaderPort => composition.reader,
    inject: [REPORT_COMPOSITION],
  },
  {
    provide: REPORT_DEPLOY_MISSION,
    useFactory: (composition: ReportComposition): DeployMissionReport => composition.deployMission,
    inject: [REPORT_COMPOSITION],
  },
];
