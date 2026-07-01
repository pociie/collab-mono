import { describe, expect, it } from 'vitest';
import {
  InstructionExchange,
  Session,
} from '../domain/conversation/index.js';
import {
  ExecutionPlanConversation,
  Plan,
  type ExecutionStep,
} from '../domain/execution/index.js';

const step = (
  id: string,
  overrides?: Partial<ExecutionStep>,
): ExecutionStep => ({
  id,
  label: id,
  agent: 'code',
  complexity: 2,
  status: 'pending',
  requiredApproval: false,
  dependsOn: [],
  ...overrides,
});

const exchange = InstructionExchange.receive('exchange-1', 'channel-1', {
  id: 'instruction-1',
  content: 'build plan',
  authorId: 'user-1',
  context: {},
  sentAt: new Date('2026-01-01T00:00:00.000Z'),
}).toSnapshot();

describe('ExecutionPlanConversation', () => {
  it('presents a proposed plan as execution state and conversation card', () => {
    const execution = Plan.start('execution-1', 'channel-1', exchange.id).toSnapshot();
    const conversation = Session.start('channel-1')
      .recordExchange(exchange)
      .toSnapshot();

    const outcome = ExecutionPlanConversation.from({
      conversation,
      exchange,
      execution,
    }).presentProposal({
      title: 'Refactor plan',
      description: 'Move behavior into domain collaboration.',
      steps: [step('inspect'), step('implement', { dependsOn: ['inspect'] })],
    });

    expect(outcome.execution).toMatchObject({
      id: 'execution-1',
      status: 'awaiting-approval',
      title: 'Refactor plan',
      progress: { concluded: 0, total: 2 },
    });
    expect(outcome.message).toMatchObject({
      id: 'execution-1-card',
      kind: 'plan-card',
      content: 'execution-1',
      exchangeId: 'exchange-1',
    });
    expect(outcome.conversation.messages).toEqual([
      expect.objectContaining({ id: 'execution-1-card', kind: 'plan-card' }),
    ]);
  });

  it('requests coordination as step state and conversation card', () => {
    const execution = Plan.start('execution-1', 'channel-1', exchange.id)
      .propose({
        title: 'Approval plan',
        description: 'Ask for a human decision.',
        steps: [step('review')],
      })
      .confirm('user-1')
      .toSnapshot();
    const conversation = Session.start('channel-1')
      .recordExchange(exchange)
      .toSnapshot();

    const outcome = ExecutionPlanConversation.from({
      conversation,
      exchange,
      execution,
      currentExecution: execution,
    }).requestCoordination({
      adjustmentId: 'adjustment-1',
      stepId: 'review',
    });

    expect(outcome.execution?.steps[0]).toMatchObject({
      id: 'review',
      status: 'awaiting-approval',
      coordination: {
        adjustmentId: 'adjustment-1',
      },
    });
    expect(outcome.message).toMatchObject({
      id: 'adjustment-1-card',
      kind: 'coordination-card',
      content: 'adjustment-1',
      adjustmentId: 'adjustment-1',
      exchangeId: 'exchange-1',
    });
    expect(outcome.conversation.messages).toEqual([
      expect.objectContaining({ id: 'adjustment-1-card', kind: 'coordination-card' }),
    ]);
  });
});
