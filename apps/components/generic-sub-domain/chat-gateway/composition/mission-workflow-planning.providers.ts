import type { Provider } from '@nestjs/common';
import { workflowPlanningUseCases } from '@collab/feature-agent-runtime/composition';
import {
  qualifyMissionWorkflowPlan,
  type AgentEntryItem,
  type HarnessContextItem,
} from '@collab/feature-agent-runtime/read-model';
import {
  GENERATE_MISSION_WORKFLOW_PLAN,
  type GenerateMissionWorkflowPlan,
  type MissionWorkflowPlanningRequest,
  type MissionWorkflowPlanningResult,
} from '../application/ports/inbound/mission-workflow-planning-use-case-ports.js';
import {
  TEAM_MODEL_SETTINGS_READER,
  type TeamModelSettingsReader,
} from '../application/ports/outbound/model-settings/team-model-settings.js';
import {
  MODEL_CLIENT_FACTORY,
  type ModelClientFactory,
} from '../application/ports/outbound/runtime/runtime-model-client.js';

interface MissionWorkflowTeamAgentEntrySource {
  readonly agent: {
    readonly id: string;
    readonly scope: readonly string[];
    readonly instructions?: string;
    readonly skills?: readonly string[];
  };
  readonly policy: AgentEntryItem['policy'];
}

interface MissionWorkflowHarnessDeclarationSource {
  readonly id: string;
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly spec: { readonly trigger: string; readonly autoRoute: boolean };
  readonly policy: { readonly maxCoordination: number };
}

export class MissionWorkflowPlanningService implements GenerateMissionWorkflowPlan {
  constructor(
    private readonly settingsReader: TeamModelSettingsReader,
    private readonly modelClients: ModelClientFactory,
  ) {}

  async conduct(request: MissionWorkflowPlanningRequest): Promise<MissionWorkflowPlanningResult> {
    const settings = await this.settingsReader.read(request.teamId, request.userId);
    const selectedAuth = settings.modelAuth.find(
      auth =>
        auth.authenticated ||
        auth.credentialStatus === 'ready' ||
        (auth.connectionMethod === 'localHttp' && Boolean(auth.baseUrl)),
    );
    const resolution = this.modelClients.create({
      providers: settings.modelProviders,
      auth: settings.modelAuth,
      preferredProviderId: selectedAuth?.providerId,
      preferredModel: selectedAuth?.selectedModel ?? settings.defaultModel,
      preferredReasoningEffort: selectedAuth?.reasoningEffort,
    });
    if (!resolution.client) throw new Error(resolution.error ?? 'workflow_model_unavailable');

    const teamAgentEntries = projectAgentEntries(settings.entries);
    const harnessContext = projectHarnessContext(settings.declarations);
    const plan = await workflowPlanningUseCases({
      workflowClient: resolution.client,
    }).generateWorkflowPlan.execute({
      missionId: request.missionId,
      mission: request.mission,
      goals: request.goals,
      teamAgentEntries,
      harnessContext,
      personalOverrides: [],
      model: selectedAuth?.selectedModel ?? settings.defaultModel,
      provider: selectedAuth?.providerId,
    });
    const qualification = qualifyMissionWorkflowPlan({
      plan,
      goals: request.goals,
      teamAgentEntries,
      harnessContext,
    });
    return qualification.status === 'qualified'
      ? {
          status: 'qualified',
          requestId: request.requestId,
          missionId: request.missionId,
          plan,
          qualification,
        }
      : {
          status: 'rejected',
          requestId: request.requestId,
          missionId: request.missionId,
          qualification,
        };
  }
}

function projectAgentEntries(
  entries: readonly MissionWorkflowTeamAgentEntrySource[],
): readonly AgentEntryItem[] {
  return entries.map(entry => ({
    agent: {
      id: entry.agent.id,
      scope: [...entry.agent.scope],
      instructions: entry.agent.instructions,
      skills: entry.agent.skills ? [...entry.agent.skills] : undefined,
    },
    policy: { ...entry.policy },
  }));
}

function projectHarnessContext(
  declarations: readonly MissionWorkflowHarnessDeclarationSource[],
): HarnessContextItem {
  return {
    harnessFlows: declarations.map(declaration => ({
      id: declaration.id,
      from: declaration.fromAgentId,
      to: declaration.toAgentId,
      trigger: declaration.spec.trigger,
      reviewGate: declaration.spec.autoRoute ? 'auto' : 'confirm',
      limits: { maxCoordination: declaration.policy.maxCoordination },
    })),
    harnessSettings: {},
  };
}

export const MISSION_WORKFLOW_PLANNING_PROVIDERS: Provider[] = [
  {
    provide: GENERATE_MISSION_WORKFLOW_PLAN,
    useFactory: (
      settingsReader: TeamModelSettingsReader,
      modelClients: ModelClientFactory,
    ): GenerateMissionWorkflowPlan =>
      new MissionWorkflowPlanningService(settingsReader, modelClients),
    inject: [TEAM_MODEL_SETTINGS_READER, MODEL_CLIENT_FACTORY],
  },
];
