import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  UPDATE_WORKSPACE_MISSION_STATUS,
  WRITE_WORKSPACE_EXTRACTION_RECORD,
  WRITE_WORKSPACE_MISSION_DEPLOY_RECORD,
  type UpdateWorkspaceMissionStatus,
  type WriteWorkspaceExtractionRecord,
  type WriteWorkspaceMissionDeployRecord,
} from '../../../../composition/workspace-storage/workspace-storage.tokens.js';
import {
  WORKSPACE_MISSION_OVERLAY,
  type WorkspaceMissionOverlay,
} from '../../../../composition/runtime/workspace-runtime.tokens.js';
import {
  READ_WORKSPACE_DASHBOARD_OVERVIEW,
  type ReadWorkspaceDashboardOverview,
} from '../../../../composition/workspace-read-model/workspace-read-model.tokens.js';
import {
  AssignMissionCommand,
  ConfirmMissionDeployCommand,
  ExtractMissionsCommand,
  SetMissionActiveCommand,
  UnassignMissionCommand,
  UpdateMissionGoalCommand,
} from './commands.js';

const MISSION_DETAIL_FIELDS = {
  목적: 'purpose',
  산출물: 'deliverable',
  의존성: 'dependencies',
  '완료 기준': 'completionCriteria',
  검증: 'validation',
  '중단 조건': 'stopConditions',
} as const;

type MissionDetailKey = (typeof MISSION_DETAIL_FIELDS)[keyof typeof MISSION_DETAIL_FIELDS];
type ParsedMissionDetail = Partial<Record<MissionDetailKey, string>>;

export interface ParsedMissionGoal {
  readonly title: string;
  readonly detail?: ParsedMissionDetail;
}

export interface ParsedMissionCandidateDetails {
  readonly detail?: ParsedMissionDetail;
  readonly goals: readonly ParsedMissionGoal[];
}

const GOAL_HEADING = /^(?:#{1,6}\s+)?Goal\s*:\s*(.+?)\s*$/gimu;

export function parseMissionDetail(markdown: string | undefined): ParsedMissionDetail | undefined {
  if (!markdown) return undefined;
  const detail: ParsedMissionDetail = {};
  let activeKey: MissionDetailKey | undefined;
  for (const rawLine of markdown.split(/\r?\n/u)) {
    const line = rawLine
      .trim()
      .replace(/^#{1,6}\s+/u, '')
      .replace(/^[-*]\s+/u, '');
    if (!line) continue;
    if (/^(?:Mission|Goal)\s*:|^Goals$/iu.test(line)) {
      activeKey = undefined;
      continue;
    }
    const field =
      /^(?:\*\*)?(목적|산출물|의존성|완료 기준|검증|중단 조건)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/u.exec(
        line,
      );
    const label = field?.[1] as keyof typeof MISSION_DETAIL_FIELDS | undefined;
    if (label) {
      activeKey = MISSION_DETAIL_FIELDS[label];
      detail[activeKey] = field?.[2]?.trim() ?? '';
      continue;
    }
    if (activeKey) detail[activeKey] = `${detail[activeKey] ?? ''} ${line}`.trim();
  }
  return Object.values(detail).some(Boolean) ? detail : undefined;
}

export function parseMissionCandidateDetails(
  markdown: string | undefined,
): ParsedMissionCandidateDetails {
  if (!markdown) return { goals: [] };
  const goalHeadings = [...markdown.matchAll(GOAL_HEADING)];
  const missionBodyEnd = goalHeadings[0]?.index ?? markdown.length;
  return {
    detail: parseMissionDetail(markdown.slice(0, missionBodyEnd)),
    goals: goalHeadings.map((heading, index) => {
      const bodyStart = (heading.index ?? 0) + heading[0].length;
      const bodyEnd = goalHeadings[index + 1]?.index ?? markdown.length;
      const detail = parseMissionDetail(markdown.slice(bodyStart, bodyEnd));
      return {
        title: heading[1]?.trim() || `Goal ${index + 1}`,
        ...(detail ? { detail } : {}),
      };
    }),
  };
}

@CommandHandler(AssignMissionCommand)
export class AssignMissionHandler implements ICommandHandler<AssignMissionCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(command: AssignMissionCommand) {
    this.missionOverlay.assign(command.input.goalId, command.input.assigneeId);
    return { ok: true };
  }
}

@CommandHandler(UnassignMissionCommand)
export class UnassignMissionHandler implements ICommandHandler<UnassignMissionCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(command: UnassignMissionCommand) {
    this.missionOverlay.unassign(command.input.goalId);
    return { ok: true };
  }
}

@CommandHandler(UpdateMissionGoalCommand)
export class UpdateMissionGoalHandler implements ICommandHandler<UpdateMissionGoalCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(command: UpdateMissionGoalCommand) {
    if (command.input.status !== undefined || command.input.progress !== undefined) {
      this.missionOverlay.updateGoal(command.input.goalId, {
        status: command.input.status,
        progress: command.input.progress,
      });
    }
    return { ok: true };
  }
}

@CommandHandler(ExtractMissionsCommand)
export class ExtractMissionsHandler implements ICommandHandler<ExtractMissionsCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
    @Inject(WRITE_WORKSPACE_EXTRACTION_RECORD)
    private readonly writeExtractionRecord: WriteWorkspaceExtractionRecord,
    @Inject(READ_WORKSPACE_DASHBOARD_OVERVIEW)
    private readonly readDashboardOverview: ReadWorkspaceDashboardOverview,
  ) {}
  async execute(command: ExtractMissionsCommand) {
    const overview = await this.readDashboardOverview.conduct({
      teamId: command.input.teamId,
      activeDocId: command.input.documentId,
      allowedProjectIds: [command.input.projectId],
    });
    const activeDocument = overview.activeDocument;
    const requestedAnchors = new Set(command.input.sourceAnchorIds);
    const candidates = (activeDocument.blocks ?? [])
      .filter(block => block.candidate && requestedAnchors.has(block.id))
      .map(block => {
        const parsed = parseMissionCandidateDetails(block.markdown);
        return {
          documentId: command.input.documentId,
          anchorId: block.id,
          title: block.text.trim() || 'Mission 후보',
          teamId: command.input.teamId,
          projectId: command.input.projectId,
          workAreaId: activeDocument.workAreaId,
          ...(parsed.detail ? { detail: parsed.detail } : {}),
          ...(parsed.goals.length > 0 ? { goals: parsed.goals } : {}),
        };
      });
    const novel = this.missionOverlay.extractMissions(candidates);
    const skipped = command.input.sourceAnchorIds.filter(id => !novel.includes(id));
    if (novel.length > 0) {
      void this.writeExtractionRecord
        .conduct({
          documentId: command.input.documentId,
          extractedAnchorIds: novel,
        })
        .catch(err => console.warn('[extractMissions] 저장 실패:', err));
    }
    return { ok: true, extracted: novel, skipped };
  }
}

@CommandHandler(SetMissionActiveCommand)
export class SetMissionActiveHandler implements ICommandHandler<SetMissionActiveCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
    @Inject(UPDATE_WORKSPACE_MISSION_STATUS)
    private readonly updateMissionStatus: UpdateWorkspaceMissionStatus,
  ) {}
  async execute(command: SetMissionActiveCommand) {
    this.missionOverlay.setActive(command.input.missionId);
    if (command.input.documentId) {
      void this.updateMissionStatus
        .conduct({
          missionId: command.input.missionId,
          documentId: command.input.documentId,
          status: 'active',
        })
        .catch(err => console.warn('[setMissionActive] 저장 실패:', err));
    }
    return { ok: true };
  }
}

@CommandHandler(ConfirmMissionDeployCommand)
export class ConfirmMissionDeployHandler implements ICommandHandler<ConfirmMissionDeployCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
    @Inject(WRITE_WORKSPACE_MISSION_DEPLOY_RECORD)
    private readonly writeMissionDeployRecord: WriteWorkspaceMissionDeployRecord,
  ) {}
  async execute(command: ConfirmMissionDeployCommand) {
    this.missionOverlay.confirmDeploy(command.input.missionId, command.input.reportId);
    void this.writeMissionDeployRecord
      .conduct(command.input)
      .catch(err => console.warn('[confirmMissionDeploy] 저장 실패:', err));
    return { ok: true, confirmedAt: command.input.confirmedAt ?? new Date().toISOString() };
  }
}

export const missionWorkflowCommandHandlers = [
  AssignMissionHandler,
  UnassignMissionHandler,
  UpdateMissionGoalHandler,
  ExtractMissionsHandler,
  SetMissionActiveHandler,
  ConfirmMissionDeployHandler,
];
