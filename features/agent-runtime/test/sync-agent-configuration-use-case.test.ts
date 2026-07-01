import { describe, expect, it } from 'vitest';
import {
  AgentConfigurationSyncRunner,
  createSyncAgentConfigurationUseCase,
  type AgentConfigurationBaseDefinitionRequirement,
  type AgentConfigurationInheritancePlanAssembly,
  type AgentConfigurationSyncOutcomeAssembly,
} from '../application/use-cases/sync-agent-configuration-use-case.js';
import type {
  AgentConfigurationInheritanceWriter,
} from '../application/use-cases/sync-agent-configuration-use-case.js';
import type { AgentDefinitionRepository } from '../application/ports/outbound/repositories.js';
import {
  agentDefined,
  DefinitionInstructionInheritancePlan,
  type AgentDefinition,
  type AgentTier,
} from '../domain/agent-definition/index.js';

describe('createSyncAgentConfigurationUseCase', () => {
  it('syncs inherited personal agent instructions from the base definition', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use latest team instructions.',
    };
    const inheritedPersonal = agentDefined(
      'personal-inherited',
      'personal',
      'Personal Front',
      'frontend',
      'team-front',
    );
    const overriddenPersonal = {
      ...agentDefined('personal-overridden', 'personal', 'Personal Front Override', 'frontend', 'team-front'),
      instructions: 'Keep my local instructions.',
    };
    const saved: AgentDefinition[] = [];
    const repository: AgentDefinitionRepository = {
      findById: id => (id === base.id ? base : undefined),
      findByTier: (_tier: AgentTier) => [],
      findByBaseAgent: baseAgentId => (
        baseAgentId === base.id ? [inheritedPersonal, overriddenPersonal] : []
      ),
      save: agent => saved.push(agent),
    };

    expect(createSyncAgentConfigurationUseCase(repository).conduct({
      baseAgentId: 'team-front',
    })).toEqual({
      syncedAgentIds: ['personal-inherited'],
    });
    expect(saved).toEqual([
      {
        ...inheritedPersonal,
        instructions: 'Use latest team instructions.',
      },
    ]);
  });

  it('fails fast when the base definition does not exist', () => {
    const repository: AgentDefinitionRepository = {
      findById: () => undefined,
      findByTier: () => [],
      findByBaseAgent: () => [],
      save: () => {},
    };

    expect(() => createSyncAgentConfigurationUseCase(repository).conduct({
      baseAgentId: 'missing',
    })).toThrow('Base agent not found: missing');
  });

  it('uses source and writer roles without depending on repository concrete shape', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use latest team instructions.',
    };
    const inheritedPersonal = agentDefined(
      'personal-inherited',
      'personal',
      'Personal Front',
      'frontend',
      'team-front',
    );
    const savedPlanIds: string[][] = [];
    const writer: AgentConfigurationInheritanceWriter = {
      saveUpdatedPersonalDefinitions(plan) {
        savedPlanIds.push([...plan.updatedPersonalDefinitionIds()]);
      },
    };

    const outcome = new AgentConfigurationSyncRunner(
      {
        baseDefinition: id => (id === base.id ? base : undefined),
        personalDefinitionsForBase: id => (id === base.id ? [inheritedPersonal] : []),
      },
      writer,
    ).syncBaseDefinition('team-front');

    expect(outcome).toEqual({
      syncedAgentIds: ['personal-inherited'],
    });
    expect(savedPlanIds).toEqual([['personal-inherited']]);
  });

  it('assembles inheritance plan and sync outcome through injected collaborators', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use injected team instructions.',
    };
    const inheritedPersonal = agentDefined(
      'personal-inherited',
      'personal',
      'Personal Front',
      'frontend',
      'team-front',
    );
    const received: unknown[] = [];
    const writer: AgentConfigurationInheritanceWriter = {
      saveUpdatedPersonalDefinitions(plan) {
        received.push({
          stage: 'writer',
          updatedIds: [...plan.updatedPersonalDefinitionIds()],
        });
      },
    };
    const planAssembler: AgentConfigurationInheritancePlanAssembly = {
      assemble(input) {
        received.push({
          stage: 'plan',
          baseId: input.base.id,
          personalCount: input.personalDefinitions.length,
        });
        return DefinitionInstructionInheritancePlan.forBaseDefinition(input);
      },
    };
    const outcomeAssembler: AgentConfigurationSyncOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          updatedIds: [...input.plan.updatedPersonalDefinitionIds()],
        });
        return {
          syncedAgentIds: input.plan.updatedPersonalDefinitionIds()
            .map(id => `${id}:projected`),
        };
      },
    };

    const outcome = new AgentConfigurationSyncRunner(
      {
        baseDefinition: id => (id === base.id ? base : undefined),
        personalDefinitionsForBase: id => (id === base.id ? [inheritedPersonal] : []),
      },
      writer,
      planAssembler,
      outcomeAssembler,
    ).syncBaseDefinition('team-front');

    expect(outcome).toEqual({
      syncedAgentIds: ['personal-inherited:projected'],
    });
    expect(received).toEqual([
      {
        stage: 'plan',
        baseId: 'team-front',
        personalCount: 1,
      },
      {
        stage: 'writer',
        updatedIds: ['personal-inherited'],
      },
      {
        stage: 'outcome',
        updatedIds: ['personal-inherited'],
      },
    ]);
  });

  it('requires the base definition through an injected collaborator', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use required team instructions.',
    };
    const inheritedPersonal = agentDefined(
      'personal-inherited',
      'personal',
      'Personal Front',
      'frontend',
      'team-front',
    );
    const received: unknown[] = [];
    const baseRequirement: AgentConfigurationBaseDefinitionRequirement = {
      require(baseAgentId) {
        received.push({ stage: 'base-requirement', baseAgentId });
        return base;
      },
    };
    const writer: AgentConfigurationInheritanceWriter = {
      saveUpdatedPersonalDefinitions(plan) {
        received.push({
          stage: 'writer',
          updatedIds: [...plan.updatedPersonalDefinitionIds()],
        });
      },
    };

    const outcome = new AgentConfigurationSyncRunner(
      {
        baseDefinition() {
          throw new Error('baseDefinition should be owned by the injected requirement');
        },
        personalDefinitionsForBase: id => (id === base.id ? [inheritedPersonal] : []),
      },
      writer,
      undefined,
      undefined,
      baseRequirement,
    ).syncBaseDefinition('team-front');

    expect(outcome).toEqual({
      syncedAgentIds: ['personal-inherited'],
    });
    expect(received).toEqual([
      {
        stage: 'base-requirement',
        baseAgentId: 'team-front',
      },
      {
        stage: 'writer',
        updatedIds: ['personal-inherited'],
      },
    ]);
  });
});
