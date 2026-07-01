import { teamFounded } from '../../../domain/team/team.js';
import type { FoundTeam } from '../../ports/inbound/found-team.js';
import type { TeamRepository } from '../../ports/outbound/repositories.js';
import type { HarnessConfigRepository } from '../../ports/outbound/repositories.js';
import type { EventPublisher } from '../../ports/outbound/event-publisher.js';
import type { HarnessMetricCatalogReader } from '../../ports/outbound/harness-metric-catalog-reader.js';
import { harnessConfigInitialized } from '../../../domain/harness/harness-config.js';

export const createFoundTeamUseCase = (
  teamRepo: TeamRepository,
  harnessRepo: HarnessConfigRepository,
  catalogReader: HarnessMetricCatalogReader,
  eventPublisher?: EventPublisher,
): FoundTeam => ({
  conduct({ id, name, handle, founderUserId, color, language }) {
    const team = teamFounded(id, name, handle, founderUserId, { color, language });
    teamRepo.save(team);

    const seeds = catalogReader.findAll().map(e => ({
      id: e.id,
      gate: e.gate,
      module: e.module,
      label: e.label,
      warnCondition: e.warnCondition,
      enabled: e.defaultEnabled,
    }));
    const harness = harnessConfigInitialized(`${id}-harness`, id, seeds);
    harnessRepo.save(harness);

    eventPublisher?.publish({
      kind: 'TeamFounded',
      teamId: team.id,
      name: team.name,
      handle: team.handle,
      founderUserId,
      occurredAt: new Date(),
    });

    return team;
  },
});
