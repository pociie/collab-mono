import { describe, expect, it, vi } from 'vitest';
import {
  WorkflowModificationService,
} from './workflow-modification.service.js';

const request = {
  teamId: 'team-1',
  userId: 'user-1',
  text: '첫 번째 단계를 승인 필요로 변경해줘',
  stepContext: [{
    goalId: 'goal-1',
    goalTitle: 'Implement',
    agentId: 'agent-1',
    agentRole: 'developer',
    index: 0,
  }],
};

describe('WorkflowModificationService', () => {
  it('returns a parsed workflow modification when model and parser are available', async () => {
    const parser = {
      parse: vi.fn(async () => ({
        kind: 'toggle_approval' as const,
        goalId: 'goal-1',
        requiresApproval: true,
      })),
    };
    const service = workflowModificationService({ parser });

    await expect(service.proposeSafely(request)).resolves.toEqual({
      kind: 'toggle_approval',
      goalId: 'goal-1',
      requiresApproval: true,
    });
    expect(parser.parse).toHaveBeenCalledWith(expect.objectContaining({
      text: request.text,
      stepContext: request.stepContext,
      aiClient: expect.any(Object),
    }));
  });

  it('returns null when no AI client can be created', async () => {
    const parser = {
      parse: vi.fn(),
    };
    const service = workflowModificationService({
      parser,
      modelClientFactory: {
        create: vi.fn(() => ({ client: null })),
      },
    });

    await expect(service.proposeSafely(request)).resolves.toBeNull();
    expect(parser.parse).not.toHaveBeenCalled();
  });

  it('returns null when proposal parsing fails', async () => {
    const service = workflowModificationService({
      parser: {
        parse: vi.fn(async () => {
          throw new Error('parse failed');
        }),
      },
    });

    await expect(service.proposeSafely(request)).resolves.toBeNull();
  });

  it('publishes a workflow modification proposal through the client publisher', async () => {
    const projection = publisher();
    const client = { emit: vi.fn() };
    const service = workflowModificationService({
      publisher: projection,
      parser: {
        parse: vi.fn(async () => ({
          kind: 'toggle_approval' as const,
          goalId: 'goal-1',
          requiresApproval: true,
        })),
      },
    });

    await service.proposeForClient(client as never, request);

    expect(projection.workflowModificationProposed).toHaveBeenCalledWith(client, {
      kind: 'toggle_approval',
      goalId: 'goal-1',
      requiresApproval: true,
    });
  });
});

function workflowModificationService(input: {
  readonly parser: { parse(input: unknown): Promise<unknown> };
  readonly modelClientFactory?: { create(input: unknown): { client: unknown } };
  readonly publisher?: { workflowModificationProposed(client: unknown, modification: unknown): void };
}): WorkflowModificationService {
  return new WorkflowModificationService(
    {
      read: vi.fn(async () => ({
        modelProviders: [],
        modelAuth: [],
      })),
    } as never,
    (input.modelClientFactory ?? {
      create: vi.fn(() => ({ client: {} })),
    }) as never,
    input.parser as never,
    (input.publisher ?? publisher()) as never,
  );
}

function publisher() {
  return {
    workflowModificationProposed: vi.fn(),
  };
}
