import { describe, expect, it } from 'vitest';
import {
  AgentDefinitionRegistration,
  createDefineAgentUseCase,
  DefaultAgentDefinitionAssembler,
  type AgentDefinitionAssembly,
  type AgentDefinitionOutcomeAssembly,
} from '../application/use-cases/define-agent-use-case.js';
import type { AgentDefinitionRepository } from '../application/ports/outbound/repositories.js';
import type { AgentDefinition } from '../domain/agent-definition/index.js';

describe('createDefineAgentUseCase', () => {
  it('registers an agent definition through an injected writer collaborator', () => {
    const saved: AgentDefinition[] = [];
    const outcome = new AgentDefinitionRegistration({
      save: agent => saved.push(agent),
    }).register({
      id: 'team-planner',
      tier: 'team',
      name: 'Team Planner',
      role: 'planning',
    });

    expect(outcome).toEqual({ agentId: 'team-planner' });
    expect(saved[0]).toEqual(expect.objectContaining({
      id: 'team-planner',
      tier: 'team',
      role: 'planning',
    }));
  });

  it('assembles agent definitions and outcomes through injected collaborators', () => {
    const saved: AgentDefinition[] = [];
    const received: unknown[] = [];
    const defaultAssembler = new DefaultAgentDefinitionAssembler();
    const agentAssembler: AgentDefinitionAssembly = {
      assemble(input) {
        received.push({
          stage: 'agent',
          id: input.id,
          tier: input.tier,
        });
        return defaultAssembler.assemble(input);
      },
    };
    const outcomeAssembler: AgentDefinitionOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          agentId: input.agent.id,
        });
        return {
          agentId: input.agent.id,
        };
      },
    };

    const outcome = new AgentDefinitionRegistration({
      save: agent => saved.push(agent),
    }, {
      agentAssembler,
      outcomeAssembler,
    }).register({
      id: 'team-runner',
      tier: 'team',
      name: 'Team Runner',
      role: 'runtime',
    });

    expect(outcome).toEqual({ agentId: 'team-runner' });
    expect(saved[0]?.id).toBe('team-runner');
    expect(received).toEqual([
      {
        stage: 'agent',
        id: 'team-runner',
        tier: 'team',
      },
      {
        stage: 'outcome',
        agentId: 'team-runner',
      },
    ]);
  });

  it('registers an agent definition through the agent-definition domain constructor', () => {
    const saved: AgentDefinition[] = [];
    const repository: AgentDefinitionRepository = {
      findById: () => undefined,
      findByTier: () => [],
      findByBaseAgent: () => [],
      save: agent => saved.push(agent),
    };

    const outcome = createDefineAgentUseCase(repository).conduct({
      id: 'personal-reviewer',
      tier: 'personal',
      name: 'Personal Reviewer',
      role: 'review',
      baseAgentId: 'team-reviewer',
    });

    expect(outcome).toEqual({ agentId: 'personal-reviewer' });
    expect(saved).toEqual([
      {
        id: 'personal-reviewer',
        tier: 'personal',
        name: 'Personal Reviewer',
        role: 'review',
        scope: [],
        instructions: '',
        skills: [],
        mcps: [],
        initScript: '',
        baseAgentId: 'team-reviewer',
      },
    ]);
  });
});
