import { describe, expect, it } from 'vitest';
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
