import { agentDefined } from '../../domain/agent-definition/index.js';
import type {
  AgentDefinition,
} from '../../domain/agent-definition/index.js';
import type { DefineAgent, AgentDefinitionOutcome } from '../ports/inbound/define-agent.js';
import type { AgentDefinitionRepository } from '../ports/outbound/repositories.js';

type DefineAgentInput = Parameters<DefineAgent['conduct']>[0];

export interface AgentDefinitionWriter {
  save(agent: AgentDefinition): void;
}

export interface AgentDefinitionAssembly {
  assemble(input: DefineAgentInput): AgentDefinition;
}

export class DefaultAgentDefinitionAssembler implements AgentDefinitionAssembly {
  assemble({ id, tier, name, role, baseAgentId }: DefineAgentInput): AgentDefinition {
    return agentDefined(id, tier, name, role, baseAgentId);
  }
}

export interface AgentDefinitionOutcomeAssembly {
  assemble(input: {
    readonly agent: AgentDefinition;
  }): AgentDefinitionOutcome;
}

export class DefaultAgentDefinitionOutcomeAssembler implements AgentDefinitionOutcomeAssembly {
  assemble(input: {
    readonly agent: AgentDefinition;
  }): AgentDefinitionOutcome {
    return { agentId: input.agent.id } satisfies AgentDefinitionOutcome;
  }
}

export class AgentDefinitionRegistration {
  private readonly agentAssembler: AgentDefinitionAssembly;
  private readonly outcomeAssembler: AgentDefinitionOutcomeAssembly;

  constructor(
    private readonly writer: AgentDefinitionWriter,
    private readonly dependencies: {
      readonly agentAssembler?: AgentDefinitionAssembly;
      readonly outcomeAssembler?: AgentDefinitionOutcomeAssembly;
    } = {},
  ) {
    this.agentAssembler =
      dependencies.agentAssembler ?? new DefaultAgentDefinitionAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultAgentDefinitionOutcomeAssembler();
  }

  register(input: DefineAgentInput): AgentDefinitionOutcome {
    const agent = this.agentAssembler.assemble(input);
    this.writer.save(agent);

    return this.outcomeAssembler.assemble({ agent });
  }
}

export const createDefineAgentUseCase = (
  repo: AgentDefinitionRepository,
): DefineAgent => {
  const registration = new AgentDefinitionRegistration(repo);

  return {
    conduct(input) {
      return registration.register(input);
    },
  };
};
