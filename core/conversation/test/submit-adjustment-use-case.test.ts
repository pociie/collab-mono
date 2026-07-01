import { describe, expect, it, vi } from 'vitest';
import { createSubmitAdjustmentUseCase } from '../application/use-cases/submit-adjustment-use-case.js';
import type {
  ConversationRepository,
  ExecutionRepository,
} from '../application/ports/outbound/repositories.js';
import type { AdjustmentResolver } from '../application/ports/outbound/workflow-registry.js';
import type { EventPublisher } from '../application/ports/outbound/event-publisher.js';
import {
  instructionReceived,
} from '../domain/conversation/exchange.js';
import {
  optionChosen,
} from '../domain/execution/adjustment-surface.js';
import {
  Plan,
} from '../domain/execution/execution-plan.js';
import type {
  Conversation,
} from '../domain/conversation/conversation.js';
import type { Instruction } from '../domain/conversation/exchange.js';
import type { Execution } from '../domain/execution/execution.js';

const instruction = (): Instruction => ({
  id: 'instr-1',
  content: 'subagent 승인 흐름을 진행해줘',
  authorId: 'user-1',
  context: {},
  sentAt: new Date('2026-01-01T00:00:00.000Z'),
});

const makeConversation = (): Conversation => ({
  channelId: 'ch-1',
  messages: [],
  exchanges: [instructionReceived('ex-1', 'ch-1', instruction())],
});

const makeExecution = (): Execution =>
  Plan.start('exec-1', 'ch-1', 'ex-1')
    .propose({
      title: '조정 테스트',
      description: '두 단계 조정 중 선택된 조정만 재개한다.',
      steps: [
        {
          id: 'design',
          label: 'design',
          agent: 'design',
          complexity: 2,
          status: 'pending',
          requiredApproval: true,
          dependsOn: [],
        },
        {
          id: 'code',
          label: 'code',
          agent: 'code',
          complexity: 2,
          status: 'pending',
          requiredApproval: true,
          dependsOn: [],
        },
      ],
    })
    .confirm('user-1')
    .requestStepCoordination('design', 'adj-design', new Date('2026-01-01T00:00:00.000Z'))
    .requestStepCoordination('code', 'adj-code', new Date('2026-01-01T00:00:00.000Z'))
    .toSnapshot();

const makeConversationRepo = (conversation: Conversation): ConversationRepository => ({
  save: vi.fn(),
  findByChannel: () => conversation,
  addMessage: vi.fn(),
  substituteMessage: vi.fn(),
  addExchange: vi.fn(),
  settleExchange: vi.fn(),
});

const makeExecutionRepo = (execution: Execution): ExecutionRepository & { current: () => Execution } => {
  let state = execution;
  return {
    current: () => state,
    save: vi.fn(),
    update(_id, patch) {
      state = { ...state, ...patch } as Execution;
    },
    findById(id) {
      return state.id === id ? state : undefined;
    },
    findByChannel(channelId) {
      return state.channelId === channelId ? [state] : [];
    },
  };
};

describe('SubmitAdjustmentUseCase', () => {
  it('제출된 adjustmentId와 연결된 단계만 재개한다', () => {
    const executionRepo = makeExecutionRepo(makeExecution());
    const resolver: AdjustmentResolver = {
      resolve: vi.fn(),
    };
    const publisher: EventPublisher = {
      publish: vi.fn(),
    };
    const useCase = createSubmitAdjustmentUseCase(
      executionRepo,
      makeConversationRepo(makeConversation()),
      resolver,
      publisher,
    );

    useCase.conduct({
      adjustmentId: 'adj-code',
      executionId: 'exec-1',
      responderId: 'user-1',
      response: optionChosen('proceed'),
    });

    const updated = executionRepo.current();
    if (updated.kind !== 'plan') throw new Error('Expected plan execution');
    const design = updated.steps.find(step => step.id === 'design');
    const code = updated.steps.find(step => step.id === 'code');

    expect(design?.status).toBe('awaiting-approval');
    expect(design?.coordination?.adjustmentId).toBe('adj-design');
    expect(code?.status).toBe('conducting');
    expect(code?.coordination?.adjustmentId).toBe('adj-code');
    expect(code?.coordination?.resolvedAt).toBeInstanceOf(Date);
    expect(resolver.resolve).toHaveBeenCalledWith({
      adjustmentId: 'adj-code',
      response: optionChosen('proceed'),
      responderId: 'user-1',
    });
    expect(publisher.publish).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'WorkflowAdjustmentSettled',
      adjustmentId: 'adj-code',
      executionId: 'exec-1',
      stepId: 'code',
    }));
  });
});
