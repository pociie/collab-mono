import { describe, expect, it } from 'vitest';
import type {
  GeneratedWorkflowPlanBody,
  GenerateWorkflowPlanInput,
} from '../domain/workflow-declaration/index.js';
import { WorkflowPlanGenerationRetrySchedule } from '../domain/workflow-declaration/index.js';
import type {
  WorkflowAIClient,
  WorkflowAIClientInput,
} from '../application/ports/outbound/workflow-ai-client.js';
import {
  createGenerateWorkflowPlanUseCase,
  DefaultWorkflowPlanGenerationRequestMaterialAssembler,
  WorkflowGenerationError,
  type WorkflowPlanGenerationAttemptDelay,
  type WorkflowPlanGenerationRequestMaterialAssembly,
} from '../application/use-cases/generate-workflow-plan-use-case.js';

describe('createGenerateWorkflowPlanUseCase', () => {
  it('generates workflow plans through the workflow AI client boundary', async () => {
    const structuredInputs: unknown[] = [];
    const client = workflowClient({
      async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
        structuredInputs.push(input);
        return planBody() as T;
      },
    });

    const plan = await createGenerateWorkflowPlanUseCase(client, {
      retrySchedule: WorkflowPlanGenerationRetrySchedule.fromDelays([0]),
    }).execute(input());

    expect(plan).toMatchObject({
      missionId: 'mission-1',
      source: 'llm',
      reasoning: 'Use a backend agent and reviewer.',
      confidence: 0.82,
    });
    expect(structuredInputs).toEqual([
      expect.objectContaining({
        model: 'gpt-test',
        provider: 'openai',
        schema: expect.objectContaining({
          type: 'object',
          required: expect.arrayContaining(['workflowPatternDecision', 'agentTopologyProposal']),
        }),
      }),
    ]);
  });

  it('assembles generation request material through an injected collaborator', async () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultWorkflowPlanGenerationRequestMaterialAssembler();
    const requestMaterialAssembler: WorkflowPlanGenerationRequestMaterialAssembly = {
      assemble(generationInput) {
        received.push({
          missionId: generationInput.missionId,
          goalCount: generationInput.goals.length,
        });
        return defaultAssembler.assemble(generationInput);
      },
    };
    const client = workflowClient({
      async generateStructured<T>(): Promise<T> {
        return planBody() as T;
      },
    });

    const plan = await createGenerateWorkflowPlanUseCase(client, {
      requestMaterialAssembler,
      retrySchedule: WorkflowPlanGenerationRetrySchedule.fromDelays([0]),
    }).execute(input());

    expect(plan.missionId).toBe('mission-1');
    expect(received).toEqual([
      {
        missionId: 'mission-1',
        goalCount: 1,
      },
    ]);
  });

  it('raises workflow generation errors after the configured retry schedule is exhausted', async () => {
    const attempts: number[] = [];
    const client = workflowClient({
      async generateStructured() {
        throw new Error('model unavailable');
      },
    });

    await expect(
      createGenerateWorkflowPlanUseCase(client, {
        retrySchedule: WorkflowPlanGenerationRetrySchedule.fromDelays([0, 0]),
      }).execute(input(), {
        onAttempt: attempt => attempts.push(attempt),
      }),
    ).rejects.toBeInstanceOf(WorkflowGenerationError);
    expect(attempts).toEqual([1, 2]);
  });

  it('delegates retry waiting to an injected attempt delay collaborator', async () => {
    const delayedAttempts: unknown[] = [];
    let callCount = 0;
    const attemptDelay: WorkflowPlanGenerationAttemptDelay = {
      async wait(attempt) {
        delayedAttempts.push({
          number: attempt.number,
          delayMs: attempt.delayMs,
        });
      },
    };
    const client = workflowClient({
      async generateStructured<T>(): Promise<T> {
        callCount += 1;
        if (callCount === 1) throw new Error('temporary model failure');
        return planBody() as T;
      },
    });

    const plan = await createGenerateWorkflowPlanUseCase(client, {
      retrySchedule: WorkflowPlanGenerationRetrySchedule.fromDelays([25, 0]),
      attemptDelay,
    }).execute(input());

    expect(plan.missionId).toBe('mission-1');
    expect(delayedAttempts).toEqual([
      { number: 1, delayMs: 25 },
      { number: 2, delayMs: 0 },
    ]);
  });

  it('uses an injected clock for generated workflow plan timestamps', async () => {
    const client = workflowClient({
      async generateStructured<T>(): Promise<T> {
        return planBody() as T;
      },
    });

    const plan = await createGenerateWorkflowPlanUseCase(client, {
      retrySchedule: WorkflowPlanGenerationRetrySchedule.fromDelays([0]),
      clock: {
        now: () => new Date('2026-06-29T12:00:00.000Z'),
        nowMs: () => 0,
      },
    }).execute(input());

    expect(plan.generatedAt).toBe('2026-06-29T12:00:00.000Z');
  });
});

function workflowClient(implementation: {
  readonly generateStructured: WorkflowAIClient['generateStructured'];
}): WorkflowAIClient {
  return {
    generateStructured: implementation.generateStructured,
    generateText: async () => 'unused',
  };
}

function input(): GenerateWorkflowPlanInput {
  return {
    missionId: 'mission-1',
    model: 'gpt-test',
    provider: 'openai',
    goals: [
      {
        goalId: 'goal-1',
        title: 'Implement API',
        category: 'backend',
        suggestedAgentKinds: ['back'],
      },
    ],
    teamAgentEntries: [
      {
        agent: {
          id: 'agent-backend',
          scope: ['api'],
          instructions: 'Implement backend work.',
          skills: [],
        },
        policy: {
          requiresApproval: true,
          allowModelOverride: false,
          allowInstructionAppend: true,
          preferredModel: 'gpt-test',
          preferredProvider: 'openai',
        },
      },
    ],
    harnessContext: {
      harnessFlows: [],
      harnessSettings: {},
    },
    personalOverrides: [],
  };
}

function planBody(): GeneratedWorkflowPlanBody {
  return {
    reasoning: 'Use a backend agent and reviewer.',
    confidence: 0.82,
    steps: [
      {
        goalId: 'goal-1',
        agentId: 'agent-backend',
        agentRole: 'back',
        parallelWith: [],
        trigger: 'always',
        decisionGate: 'confirm',
        reasoning: 'Backend agent owns API work.',
      },
    ],
    risks: ['review required'],
    warnings: [],
  };
}
