import {
  BaseAgentDefinitionRequirement,
  DefinitionInstructionInheritancePlan,
  type AgentDefinition,
} from '../../domain/agent-definition/index.js';
import type { SyncAgentConfiguration, SyncOutcome } from '../ports/inbound/sync-agent-configuration.js';
import type { AgentDefinitionRepository } from '../ports/outbound/repositories.js';

export interface AgentConfigurationInheritanceSource {
  baseDefinition(baseAgentId: string): AgentDefinition | undefined;
  personalDefinitionsForBase(baseAgentId: string): readonly AgentDefinition[];
}

export interface AgentConfigurationBaseDefinitionRequirement {
  require(baseAgentId: string): AgentDefinition;
}

export class SourceAgentConfigurationBaseDefinitionRequirement
implements AgentConfigurationBaseDefinitionRequirement {
  constructor(private readonly source: AgentConfigurationInheritanceSource) {}

  require(baseAgentId: string): AgentDefinition {
    return BaseAgentDefinitionRequirement.from({
      baseAgentId,
      definition: this.source.baseDefinition(baseAgentId),
    }).definition();
  }
}

export class RepositoryAgentConfigurationInheritanceSource implements AgentConfigurationInheritanceSource {
  constructor(private readonly repo: AgentDefinitionRepository) {}

  baseDefinition(baseAgentId: string): AgentDefinition | undefined {
    return this.repo.findById(baseAgentId);
  }

  personalDefinitionsForBase(baseAgentId: string): readonly AgentDefinition[] {
    return this.repo.findByBaseAgent(baseAgentId);
  }
}

export interface AgentConfigurationInheritanceWriter {
  saveUpdatedPersonalDefinitions(plan: DefinitionInstructionInheritancePlan): void;
}

export class RepositoryAgentConfigurationInheritanceWriter implements AgentConfigurationInheritanceWriter {
  constructor(private readonly repo: AgentDefinitionRepository) {}

  saveUpdatedPersonalDefinitions(plan: DefinitionInstructionInheritancePlan): void {
    for (const updated of plan.updatedPersonalDefinitions()) {
      this.repo.save(updated);
    }
  }
}

export interface AgentConfigurationInheritancePlanAssembly {
  assemble(input: {
    readonly base: AgentDefinition;
    readonly personalDefinitions: readonly AgentDefinition[];
  }): DefinitionInstructionInheritancePlan;
}

export class DefaultAgentConfigurationInheritancePlanAssembler
implements AgentConfigurationInheritancePlanAssembly {
  assemble(input: {
    readonly base: AgentDefinition;
    readonly personalDefinitions: readonly AgentDefinition[];
  }): DefinitionInstructionInheritancePlan {
    return DefinitionInstructionInheritancePlan.forBaseDefinition(input);
  }
}

export interface AgentConfigurationSyncOutcomeAssembly {
  assemble(input: {
    readonly plan: DefinitionInstructionInheritancePlan;
  }): SyncOutcome;
}

export class DefaultAgentConfigurationSyncOutcomeAssembler
implements AgentConfigurationSyncOutcomeAssembly {
  assemble(input: {
    readonly plan: DefinitionInstructionInheritancePlan;
  }): SyncOutcome {
    return { syncedAgentIds: [...input.plan.updatedPersonalDefinitionIds()] };
  }
}

export const createSyncAgentConfigurationUseCase = (
  repo: AgentDefinitionRepository,
  dependencies: {
    readonly planAssembler?: AgentConfigurationInheritancePlanAssembly;
    readonly outcomeAssembler?: AgentConfigurationSyncOutcomeAssembly;
  } = {},
): SyncAgentConfiguration => {
  const runner = new AgentConfigurationSyncRunner(
    new RepositoryAgentConfigurationInheritanceSource(repo),
    new RepositoryAgentConfigurationInheritanceWriter(repo),
    dependencies.planAssembler,
    dependencies.outcomeAssembler,
  );

  return {
    conduct({ baseAgentId }) {
      return runner.syncBaseDefinition(baseAgentId);
    },
  };
};

export class AgentConfigurationSyncRunner {
  constructor(
    private readonly source: AgentConfigurationInheritanceSource,
    private readonly writer: AgentConfigurationInheritanceWriter,
    private readonly planAssembler: AgentConfigurationInheritancePlanAssembly =
      new DefaultAgentConfigurationInheritancePlanAssembler(),
    private readonly outcomeAssembler: AgentConfigurationSyncOutcomeAssembly =
      new DefaultAgentConfigurationSyncOutcomeAssembler(),
    private readonly baseRequirement: AgentConfigurationBaseDefinitionRequirement =
      new SourceAgentConfigurationBaseDefinitionRequirement(source),
  ) {}

  syncBaseDefinition(baseAgentId: string): SyncOutcome {
    const base = this.baseRequirement.require(baseAgentId);
    const personalAgents = this.source.personalDefinitionsForBase(baseAgentId);
    const inheritancePlan = this.planAssembler.assemble({
      base,
      personalDefinitions: personalAgents,
    });

    this.writer.saveUpdatedPersonalDefinitions(inheritancePlan);

    return this.outcomeAssembler.assemble({ plan: inheritancePlan });
  }
}
