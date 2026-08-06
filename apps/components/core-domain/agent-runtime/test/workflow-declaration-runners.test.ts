import { Agent as OpenAIAgent } from '@openai/agents';
import { Agent as StrandsAgent } from '@strands-agents/sdk';
import { describe, expect, it, vi } from 'vitest';
import {
  InMemoryAgentDefinitionRepository,
} from '../adapters/outbound/in-memory/in-memory-agent-definition-repository.js';
import {
  InMemoryWorkflowDeclarationRepository,
} from '../adapters/outbound/in-memory/in-memory-workflow-declaration-repository.js';
import {
  createAdjustWorkflowPolicyUseCase,
  DefaultWorkflowPolicyAdjustmentAssembler,
  WorkflowPolicyAdjustmentRunner,
  type WorkflowPolicyAdjustmentAssembly,
  type WorkflowPolicyAdjustmentOutcomeAssembly,
} from '../application/use-cases/adjust-workflow-policy-use-case.js';
import {
  createAdjustWorkflowSpecUseCase,
  DefaultWorkflowSpecAdjustmentAssembler,
  WorkflowSpecAdjustmentRunner,
  type WorkflowSpecAdjustmentAssembly,
  type WorkflowSpecAdjustmentOutcomeAssembly,
} from '../application/use-cases/adjust-workflow-spec-use-case.js';
import {
  createDeclareWorkflowUseCase,
  DefaultWorkflowDeclarationAssembler,
  WorkflowDeclarationRunner,
  type WorkflowDeclarationAssembly,
  type WorkflowDeclarationOutcomeAssembly,
} from '../application/use-cases/declare-workflow-use-case.js';
import {
  RequiredAgentDefinition,
} from '../application/use-cases/agent-definition-requirement.js';
import {
  RequiredWorkflowDeclaration,
} from '../application/use-cases/workflow-declaration-requirement.js';
import type { AgentDefinition } from '../domain/agent-definition/index.js';
import {
  WorkflowDeclarationDraft,
  type HandoffSpec,
} from '../domain/workflow-declaration/index.js';
import {
  createBaseAgent,
  withHandoffs,
  withWorkScope,
} from '../adapters/outbound/framework/openai-agents/agent-factory.js';
import {
  createStrandsAgent,
  withStrandsWorkScope,
} from '../adapters/outbound/framework/strands/agent-factory.js';
import {
  providerHostReady,
  providerHostRejected,
} from '../application/model-execution/provider-host-enforcement.js';

describe('workflow declaration application runners', () => {
  it('promotes partial workflow declaration input through a domain draft', () => {
    const declaration = WorkflowDeclarationDraft.from({
      id: 'workflow-draft',
      fromAgentId: 'agent-a',
      toAgentId: 'agent-b',
      handoff: handoffSpec(),
      spec: {
        trigger: 'approval_required',
      },
      policy: {
        maxCoordination: 5,
      },
    }).declaration();

    expect(declaration.spec).toMatchObject({
      trigger: 'approval_required',
      context: 'recent_outputs',
      autoRoute: true,
    });
    expect(declaration.policy).toMatchObject({
      maxSessionWait: '4h',
      maxCoordination: 5,
    });
    expect(declaration.artifacts.workflowScript).toContain('workflow-draft');
  });

  it('declares a workflow through the declaration runner collaborator', () => {
    const agentRepo = agentRepositoryWith('agent-a', 'agent-b');
    const declarationRepo = new InMemoryWorkflowDeclarationRepository();
    const runner = new WorkflowDeclarationRunner({
      agentRequirement: new RequiredAgentDefinition(agentRepo),
      declarationWriter: declarationRepo,
    });

    const outcome = runner.declare({
      id: 'workflow-1',
      fromAgentId: 'agent-a',
      toAgentId: 'agent-b',
      handoff: handoffSpec(),
      spec: {
        trigger: 'approval_required',
      },
      policy: {
        maxCoordination: 5,
      },
    });

    const declaration = declarationRepo.findById(outcome.declarationId);
    expect(outcome).toEqual({ declarationId: 'workflow-1' });
    expect(declaration?.fromAgentId).toBe('agent-a');
    expect(declaration?.toAgentId).toBe('agent-b');
    expect(declaration?.spec).toMatchObject({
      trigger: 'approval_required',
      context: 'recent_outputs',
      autoRoute: true,
    });
    expect(declaration?.policy).toMatchObject({
      maxSessionWait: '4h',
      maxCoordination: 5,
    });
    expect(declaration?.artifacts.workflowScript).toContain('workflow-1');
  });

  it('keeps the workflow declaration inbound port delegated to the runner collaborator', () => {
    const agentRepo = agentRepositoryWith('agent-a', 'agent-b');
    const declarationRepo = new InMemoryWorkflowDeclarationRepository();
    const useCase = createDeclareWorkflowUseCase(agentRepo, declarationRepo);

    useCase.conduct({
      id: 'workflow-port',
      fromAgentId: 'agent-a',
      toAgentId: 'agent-b',
      handoff: handoffSpec(),
    });

    expect(declarationRepo.findById('workflow-port')?.id).toBe('workflow-port');
  });

  it('assembles workflow declarations and outcomes through injected collaborators', () => {
    const agentRepo = agentRepositoryWith('agent-a', 'agent-b');
    const declarationRepo = new InMemoryWorkflowDeclarationRepository();
    const received: unknown[] = [];
    const defaultAssembler = new DefaultWorkflowDeclarationAssembler();
    const declarationAssembler: WorkflowDeclarationAssembly = {
      assemble(input) {
        received.push({
          stage: 'declaration',
          id: input.id,
          fromAgentId: input.fromAgentId,
          toAgentId: input.toAgentId,
        });
        return defaultAssembler.assemble(input);
      },
    };
    const outcomeAssembler: WorkflowDeclarationOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          declarationId: input.declaration.id,
        });
        return {
          declarationId: input.declaration.id,
        };
      },
    };
    const runner = new WorkflowDeclarationRunner({
      agentRequirement: new RequiredAgentDefinition(agentRepo),
      declarationWriter: declarationRepo,
      declarationAssembler,
      outcomeAssembler,
    });

    const outcome = runner.declare({
      id: 'workflow-assembled',
      fromAgentId: 'agent-a',
      toAgentId: 'agent-b',
      handoff: handoffSpec(),
    });

    expect(outcome).toEqual({ declarationId: 'workflow-assembled' });
    expect(declarationRepo.findById('workflow-assembled')?.id).toBe('workflow-assembled');
    expect(received).toEqual([
      {
        stage: 'declaration',
        id: 'workflow-assembled',
        fromAgentId: 'agent-a',
        toAgentId: 'agent-b',
      },
      {
        stage: 'outcome',
        declarationId: 'workflow-assembled',
      },
    ]);
  });

  it('adjusts workflow spec through the spec adjustment runner collaborator', () => {
    const declarationRepo = declaredWorkflowRepository();
    const runner = new WorkflowSpecAdjustmentRunner(
      declarationRepo,
      new RequiredWorkflowDeclaration(declarationRepo),
    );

    const outcome = runner.adjust({
      declarationId: 'workflow-adjust',
      spec: {
        context: 'full_mission',
        autoRoute: false,
      },
    });

    const declaration = declarationRepo.findById('workflow-adjust');
    expect(outcome).toEqual({ declarationId: 'workflow-adjust' });
    expect(declaration?.spec.context).toBe('full_mission');
    expect(declaration?.spec.autoRoute).toBe(false);
    expect(declaration?.artifacts.markdownDoc).toContain('full_mission');
  });

  it('adjusts workflow policy through the policy adjustment runner collaborator', () => {
    const declarationRepo = declaredWorkflowRepository();
    const runner = new WorkflowPolicyAdjustmentRunner(
      declarationRepo,
      new RequiredWorkflowDeclaration(declarationRepo),
    );

    const outcome = runner.adjust({
      declarationId: 'workflow-adjust',
      policy: {
        maxSessionWait: '24h',
      },
    });

    expect(outcome).toEqual({ declarationId: 'workflow-adjust' });
    expect(declarationRepo.findById('workflow-adjust')?.policy.maxSessionWait)
      .toBe('24h');
  });

  it('assembles workflow spec adjustments through injected collaborators', () => {
    const declarationRepo = declaredWorkflowRepository();
    const received: unknown[] = [];
    const defaultAssembler = new DefaultWorkflowSpecAdjustmentAssembler();
    const adjustmentAssembler: WorkflowSpecAdjustmentAssembly = {
      assemble(input) {
        received.push({
          stage: 'spec-adjustment',
          declarationId: input.declaration.id,
          autoRoute: input.spec.autoRoute,
        });
        return defaultAssembler.assemble(input);
      },
    };
    const outcomeAssembler: WorkflowSpecAdjustmentOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'spec-outcome',
          declarationId: input.declaration.id,
        });
        return {
          declarationId: input.declaration.id,
        };
      },
    };
    const runner = new WorkflowSpecAdjustmentRunner(
      declarationRepo,
      new RequiredWorkflowDeclaration(declarationRepo),
      {
        adjustmentAssembler,
        outcomeAssembler,
      },
    );

    const outcome = runner.adjust({
      declarationId: 'workflow-adjust',
      spec: {
        autoRoute: false,
      },
    });

    expect(outcome).toEqual({ declarationId: 'workflow-adjust' });
    expect(declarationRepo.findById('workflow-adjust')?.spec.autoRoute).toBe(false);
    expect(received).toEqual([
      {
        stage: 'spec-adjustment',
        declarationId: 'workflow-adjust',
        autoRoute: false,
      },
      {
        stage: 'spec-outcome',
        declarationId: 'workflow-adjust',
      },
    ]);
  });

  it('assembles workflow policy adjustments through injected collaborators', () => {
    const declarationRepo = declaredWorkflowRepository();
    const received: unknown[] = [];
    const defaultAssembler = new DefaultWorkflowPolicyAdjustmentAssembler();
    const adjustmentAssembler: WorkflowPolicyAdjustmentAssembly = {
      assemble(input) {
        received.push({
          stage: 'policy-adjustment',
          declarationId: input.declaration.id,
          maxCoordination: input.policy.maxCoordination,
        });
        return defaultAssembler.assemble(input);
      },
    };
    const outcomeAssembler: WorkflowPolicyAdjustmentOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'policy-outcome',
          declarationId: input.declaration.id,
        });
        return {
          declarationId: input.declaration.id,
        };
      },
    };
    const runner = new WorkflowPolicyAdjustmentRunner(
      declarationRepo,
      new RequiredWorkflowDeclaration(declarationRepo),
      {
        adjustmentAssembler,
        outcomeAssembler,
      },
    );

    const outcome = runner.adjust({
      declarationId: 'workflow-adjust',
      policy: {
        maxCoordination: 3,
      },
    });

    expect(outcome).toEqual({ declarationId: 'workflow-adjust' });
    expect(declarationRepo.findById('workflow-adjust')?.policy.maxCoordination).toBe(3);
    expect(received).toEqual([
      {
        stage: 'policy-adjustment',
        declarationId: 'workflow-adjust',
        maxCoordination: 3,
      },
      {
        stage: 'policy-outcome',
        declarationId: 'workflow-adjust',
      },
    ]);
  });

  it('keeps adjustment inbound ports delegated to their runner collaborators', () => {
    const declarationRepo = declaredWorkflowRepository();

    createAdjustWorkflowSpecUseCase(declarationRepo).conduct({
      declarationId: 'workflow-adjust',
      spec: {
        trigger: 'upstream_complete',
      },
    });
    createAdjustWorkflowPolicyUseCase(declarationRepo).conduct({
      declarationId: 'workflow-adjust',
      policy: {
        maxCoordination: 1,
      },
    });

    const declaration = declarationRepo.findById('workflow-adjust');
    expect(declaration?.spec.trigger).toBe('upstream_complete');
    expect(declaration?.policy.maxCoordination).toBe(1);
  });
});

describe('legacy framework agent factory provider-host closure', () => {
  const driftAttestation = {
    attestCli: async () => providerHostReady('claude_cli'),
    attestOpenAIAgents: () => providerHostRejected(
      'openai_agents_sdk',
      'provider_host_version_unknown',
    ),
    attestStrandsAgents: () => providerHostRejected(
      'strands_agents_sdk',
      'provider_host_version_unknown',
    ),
  };

  it('constructs OpenAI agents only with explicit empty registrations', () => {
    const configurations: Record<string, unknown>[] = [];
    const factory = vi.fn((config: Record<string, unknown>) => {
      configurations.push(config);
      return new OpenAIAgent(config as never);
    });

    const agent = createBaseAgent(
      agentDefinition('openai-empty'),
      'gpt-test',
      [],
      factory as never,
    );

    expect(factory).toHaveBeenCalledOnce();
    expect(configurations[0]).toMatchObject({
      tools: [],
      mcpServers: [],
    });
    expect(agent.tools).toEqual([]);
    expect(agent.mcpServers).toEqual([]);

    const scoped = withWorkScope(agent, {
      workAreaId: 'area',
      guidance: 'Stay within area.',
    });
    const handedOff = withHandoffs(scoped, []);
    expect(scoped.tools).toEqual([]);
    expect(scoped.mcpServers).toEqual([]);
    expect(handedOff.tools).toEqual([]);
    expect(handedOff.mcpServers).toEqual([]);
  });

  it('rejects nonempty or uninspectable OpenAI registration before construction or clone', () => {
    const factory = vi.fn(() => {
      throw new Error('must not construct');
    });
    expect(() => createBaseAgent(
      agentDefinition('openai-blocked'),
      'gpt-test',
      [{} as never],
      factory,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_allowlist_nonempty',
      wouldBlock: true,
    }));
    expect(factory).not.toHaveBeenCalled();

    expect(() => createBaseAgent(
      agentDefinition('openai-drift'),
      'gpt-test',
      [],
      factory as never,
      driftAttestation,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_version_unknown',
      wouldBlock: true,
    }));
    expect(factory).not.toHaveBeenCalled();

    const malformedNames = new Proxy([], {
      getOwnPropertyDescriptor() {
        throw new Error('synthetic registration value');
      },
    });
    expect(() => createBaseAgent(
      agentDefinition('openai-malformed'),
      'gpt-test',
      malformedNames,
      factory as never,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_registration_unverifiable',
    }));
    expect(factory).not.toHaveBeenCalled();

    const base = createBaseAgent(agentDefinition('openai-clone'), 'gpt-test', []);
    base.tools.push({} as never);
    const clone = vi.spyOn(base, 'clone');
    expect(() => withWorkScope(base, {
      workAreaId: 'area',
      guidance: 'scope',
    })).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_allowlist_nonempty',
    }));
    expect(clone).not.toHaveBeenCalled();

    const cloneSource = createBaseAgent(
      agentDefinition('openai-clone-result'),
      'gpt-test',
      [],
    );
    const unsafeClone = createBaseAgent(
      agentDefinition('openai-unsafe-result'),
      'gpt-test',
      [],
    );
    unsafeClone.mcpServers.push({} as never);
    vi.spyOn(cloneSource, 'clone').mockReturnValue(unsafeClone);
    expect(() => withHandoffs(cloneSource, []))
      .toThrowError(expect.objectContaining({
        message: 'provider host enforcement blocked',
        reason: 'provider_host_allowlist_nonempty',
      }));

    const accessorBase = createBaseAgent(
      agentDefinition('openai-accessor'),
      'gpt-test',
      [],
    );
    Object.defineProperty(accessorBase, 'mcpServers', {
      configurable: true,
      get() {
        throw new Error('synthetic registration value');
      },
    });
    expect(() => withHandoffs(accessorBase, []))
      .toThrowError(expect.objectContaining({
        message: 'provider host enforcement blocked',
        reason: 'provider_host_registration_unverifiable',
      }));
  });

  it('constructs and reconstructs Strands agents only with explicit empty tools', () => {
    const configurations: Record<string, unknown>[] = [];
    const factory = vi.fn((config: Record<string, unknown>) => {
      configurations.push(config);
      return new StrandsAgent({
        ...config,
        model: 'gpt-test',
        printer: false,
      });
    });

    const agent = createStrandsAgent(
      agentDefinition('strands-empty'),
      {} as never,
      [],
      factory as never,
    );
    const scoped = withStrandsWorkScope(
      agent,
      { workAreaId: 'area', guidance: 'Stay within area.' },
      factory as never,
    );

    expect(factory).toHaveBeenCalledTimes(2);
    expect(configurations).toEqual([
      expect.objectContaining({ tools: [] }),
      expect.objectContaining({
        tools: [],
        systemPrompt: expect.stringContaining('Stay within area.'),
      }),
    ]);
    expect((agent as unknown as { _mcpClients: unknown[] })._mcpClients).toEqual([]);
    expect((scoped as unknown as { _mcpClients: unknown[] })._mcpClients).toEqual([]);
  });

  it('rejects nonempty or uninspectable Strands registration before construction', () => {
    const factory = vi.fn(() => {
      throw new Error('must not construct');
    });
    expect(() => createStrandsAgent(
      agentDefinition('strands-blocked'),
      {} as never,
      [{} as never],
      factory as never,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_allowlist_nonempty',
      wouldBlock: true,
    }));
    expect(factory).not.toHaveBeenCalled();

    expect(() => createStrandsAgent(
      agentDefinition('strands-drift'),
      {} as never,
      [],
      factory as never,
      driftAttestation,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_version_unknown',
      wouldBlock: true,
    }));
    expect(factory).not.toHaveBeenCalled();

    const base = createStrandsAgent(
      agentDefinition('strands-accessor'),
      {} as never,
      [],
      ((config: Record<string, unknown>) => new StrandsAgent({
        ...config,
        model: 'gpt-test',
        printer: false,
      })) as never,
    );
    Object.defineProperty(base, '_mcpClients', {
      configurable: true,
      get() {
        throw new Error('synthetic registration value');
      },
    });
    const reconstruction = vi.fn();
    expect(() => withStrandsWorkScope(
      base,
      { workAreaId: 'area', guidance: 'scope' },
      reconstruction as never,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_registration_unverifiable',
    }));
    expect(reconstruction).not.toHaveBeenCalled();

    const reconstructionSource = createStrandsAgent(
      agentDefinition('strands-reconstruction'),
      {} as never,
      [],
      ((config: Record<string, unknown>) => new StrandsAgent({
        ...config,
        model: 'gpt-test',
        printer: false,
      })) as never,
    );
    const unsafeReconstruction = vi.fn((config: Record<string, unknown>) => {
      const reconstructed = new StrandsAgent({
        ...config,
        model: 'gpt-test',
        printer: false,
      });
      (reconstructed as unknown as { _mcpClients: unknown[] })
        ._mcpClients.push({});
      return reconstructed;
    });
    expect(() => withStrandsWorkScope(
      reconstructionSource,
      { workAreaId: 'area', guidance: 'scope' },
      unsafeReconstruction as never,
    )).toThrowError(expect.objectContaining({
      message: 'provider host enforcement blocked',
      reason: 'provider_host_allowlist_nonempty',
    }));
  });
});

const agentRepositoryWith = (
  ...ids: readonly string[]
): InMemoryAgentDefinitionRepository => {
  const repository = new InMemoryAgentDefinitionRepository();

  for (const id of ids) {
    repository.save(agentDefinition(id));
  }

  return repository;
};

const declaredWorkflowRepository = (): InMemoryWorkflowDeclarationRepository => {
  const declarationRepo = new InMemoryWorkflowDeclarationRepository();
  const agentRepo = agentRepositoryWith('agent-a', 'agent-b');
  new WorkflowDeclarationRunner({
    agentRequirement: new RequiredAgentDefinition(agentRepo),
    declarationWriter: declarationRepo,
  }).declare({
    id: 'workflow-adjust',
    fromAgentId: 'agent-a',
    toAgentId: 'agent-b',
    handoff: handoffSpec(),
  });
  return declarationRepo;
};

const agentDefinition = (id: string): AgentDefinition => ({
  id,
  tier: 'team',
  name: id,
  role: 'runtime collaborator',
  scope: ['workspace'],
  instructions: 'Do the work.',
  skills: [],
  mcps: [],
  initScript: '',
});

const handoffSpec = (): HandoffSpec => ({
  trigger: 'on-ready',
  content: 'Pass context and evidence.',
  reviewGate: 'required',
  conflictRule: 'escalate',
});
