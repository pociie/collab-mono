import {
  resourceNotFound,
  serviceUnavailable,
} from '../../../domain/errors/use-case-error.js';
import type { PersonalSettingsReader } from '../../ports/outbound/personal-settings-reader.js';
import type { TeamProjectionReaderPort } from '../../ports/outbound/team-projection-reader.js';
import type { ReadTeamDashboardSummary } from '../../ports/inbound/read-team-dashboard-summary.js';
import type { ReadTeamNavigation } from '../../ports/inbound/read-team-navigation.js';
import type { ListTeamStoreRecords } from '../../ports/inbound/read-team-store-records.js';
import type { ReadTeamWorkAreas } from '../../ports/inbound/read-team-work-areas.js';
import type { ReadTeamWorkspaceContext } from '../../ports/inbound/read-team-workspace-context.js';

export class ReadTeamNavigationUseCase implements ReadTeamNavigation {
  constructor(private readonly projection: TeamProjectionReaderPort) {}

  async conduct(input: { activeTeamId?: string }) {
    await this.projection.ensureFresh();
    if (this.projection.status.error && this.projection.status.itemCount === 0) {
      throw serviceUnavailable(this.projection.status.error);
    }
    return this.projection.findNavigation(input.activeTeamId);
  }
}

export class ReadTeamDashboardSummaryUseCase implements ReadTeamDashboardSummary {
  constructor(private readonly projection: TeamProjectionReaderPort) {}

  async conduct(input: { teamId: string }) {
    await this.projection.ensureFresh();
    const dashboard = this.projection.findDashboard(input.teamId);
    if (!dashboard) {
      if (this.projection.status.error) {
        throw serviceUnavailable(this.projection.status.error);
      }
      throw resourceNotFound('team not found');
    }
    return dashboard;
  }
}

export class ReadTeamWorkAreasUseCase implements ReadTeamWorkAreas {
  constructor(private readonly projection: TeamProjectionReaderPort) {}

  async conduct(input: { teamId: string }) {
    await this.projection.ensureFresh();
    const catalog = this.projection.findWorkAreaCatalog(input.teamId);
    if (!catalog) {
      throw resourceNotFound('team not found');
    }
    return catalog;
  }
}

export class ReadTeamWorkspaceContextUseCase implements ReadTeamWorkspaceContext {
  constructor(
    private readonly projection: TeamProjectionReaderPort,
    private readonly personalSettings: PersonalSettingsReader,
  ) {}

  async conduct(input: { teamId: string; userId: string }) {
    await this.projection.ensureFresh();
    const ctx = this.projection.findWorkspaceContext(input.teamId, input.userId);
    if (!ctx) {
      throw resourceNotFound('team not found');
    }
    const settings = await this.personalSettings.findByUser(input.userId);
    if (!settings) return ctx;
    return {
      ...ctx,
      personalContext: {
        userId: input.userId,
        activeTeamId: settings.activeTeamId || input.teamId,
        activeProjectId: settings.activeProjectId || ctx.personalContext.activeProjectId,
        assignedWorkAreaIds: settings.assignedWorkAreaIds,
        role: settings.role ?? ctx.personalContext.role,
        slotPluginMap: settings.slotPluginMap,
      },
    };
  }
}

export class ListTeamStoreRecordsUseCase implements ListTeamStoreRecords {
  constructor(private readonly projection: TeamProjectionReaderPort) {}

  async conduct() {
    await this.projection.ensureFresh();
    return this.projection.allTeams();
  }
}
