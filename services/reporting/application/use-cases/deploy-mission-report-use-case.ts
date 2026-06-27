import type {
  DeployMissionReport,
  DeployMissionReportCommand,
} from '../ports/inbound/deploy-mission-report.js';
import type { ReportCommandPort } from '../ports/inbound/report-command-port.js';
import type { Clock } from '../ports/outbound/clock.js';

export const createDeployMissionReportUseCase = (deps: {
  commands: ReportCommandPort;
  clock: Clock;
}): DeployMissionReport => ({
  async execute(command: DeployMissionReportCommand) {
    const actor = { id: command.userId, kind: 'user' as const };

    await deps.commands.initialize({
      reportId: command.reportId,
      missionId: command.missionId,
      title: command.title,
      actor,
    });

    const record = await deps.commands.captureOutline({
      reportId: command.reportId,
      sections: (command.sections ?? []).map((section, index) => ({
        id: section.id,
        goalId: section.goalId,
        title: section.title,
        summary: section.summary,
        order: section.order ?? index,
        stepIds: [],
        adjustmentRequestIds: [],
        evidenceIds: [],
      })),
      actor,
    });

    if (command.documentSnapshot) {
      const snapshot = command.documentSnapshot;
      return deps.commands.captureDocumentSnapshot({
        reportId: command.reportId,
        snapshot: {
          reportId: command.reportId,
          missionId: command.missionId,
          documentId: snapshot.documentId,
          documentTitle: snapshot.documentTitle,
          source: snapshot.source,
          capturedAt: deps.clock.now(),
          blocks: snapshot.blocks,
          candidateAnchorIds: snapshot.candidateAnchorIds,
        },
        actor,
      });
    }

    return record;
  },
});
