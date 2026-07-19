import { describe, expect, it } from 'vitest';
import {
  optionChosen,
} from '../domain/execution/adjustment-surface.js';
import {
  instructionReceived,
} from '../domain/conversation/exchange.js';
import type {
  ConversationSnapshot,
} from '../domain/conversation/conversation.js';
import type {
  Instruction,
} from '../domain/conversation/exchange.js';
import {
  Plan,
} from '../domain/execution/execution-plan.js';
import type {
  PlanExecution,
} from '../domain/execution/execution-plan.js';
import {
  WorkflowAdjustmentSettlement,
} from '../domain/execution/workflow-adjustment-settlement.js';

const planExecution = (): PlanExecution =>
  Plan.start('exec-1', 'ch-1', 'ex-1', { workflowRef: 'workflow-1' })
    .propose({
      title: '조정 정산',
      description: '선택된 조정만 재개한다.',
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

const instruction = (): Instruction => ({
  id: 'instr-1',
  content: '조정 정산을 진행해줘',
  authorId: 'user-1',
  context: {},
  sentAt: new Date('2026-01-01T00:00:00.000Z'),
});

const conversation = (): ConversationSnapshot => ({
  channelId: 'ch-1',
  messages: [],
  exchanges: [instructionReceived('ex-1', 'ch-1', instruction())],
});

describe('WorkflowAdjustmentSettlement', () => {
  it('settles by resolving the instruction author from the conversation exchange', () => {
    const settledAt = new Date('2026-01-01T00:02:00.000Z');
    const response = optionChosen('proceed');

    const outcome = WorkflowAdjustmentSettlement.settleForConversation({
      conversation: conversation(),
      execution: planExecution(),
      adjustmentId: 'adj-code',
      responderId: 'user-1',
      response,
      settledAt,
    });

    expect(outcome.resolverCommand).toEqual({
      adjustmentId: 'adj-code',
      response,
      responderId: 'user-1',
    });
    expect(outcome.event).toEqual({
      kind: 'WorkflowAdjustmentSettled',
      adjustmentId: 'adj-code',
      executionId: 'exec-1',
      stepId: 'code',
      workflowId: 'workflow-1',
      responderId: 'user-1',
      response,
      settledAt,
    });
    expect(outcome.result.resolvedStep()).toBe(true);
    expect(outcome.result.toSnapshot()).toEqual({
      adjustmentId: 'adj-code',
      executionId: 'exec-1',
      stepId: 'code',
      workflowId: 'workflow-1',
      responderId: 'user-1',
      response,
      settledAt,
      resolvedStep: true,
    });
  });

  it('requires the execution exchange to exist in the conversation', () => {
    expect(() => WorkflowAdjustmentSettlement.settleForConversation({
      conversation: {
        ...conversation(),
        exchanges: [],
      },
      execution: planExecution(),
      adjustmentId: 'adj-code',
      responderId: 'user-1',
      response: optionChosen('proceed'),
    })).toThrow('Exchange not found');
  });

  it('settles the matching adjustment and projects resolver command and domain event', () => {
    const settledAt = new Date('2026-01-01T00:02:00.000Z');
    const response = optionChosen('proceed');

    const outcome = WorkflowAdjustmentSettlement.settle({
      execution: planExecution(),
      adjustmentId: 'adj-code',
      instructionAuthorId: 'user-1',
      responderId: 'user-1',
      response,
      settledAt,
    });

    const design = outcome.updatedExecution?.steps.find(step => step.id === 'design');
    const code = outcome.updatedExecution?.steps.find(step => step.id === 'code');

    expect(outcome.resolverCommand).toEqual({
      adjustmentId: 'adj-code',
      response,
      responderId: 'user-1',
    });
    expect(design?.status).toBe('awaiting-approval');
    expect(code?.status).toBe('conducting');
    expect(code?.coordination?.resolvedAt).toEqual(settledAt);
    expect(outcome.event).toEqual({
      kind: 'WorkflowAdjustmentSettled',
      adjustmentId: 'adj-code',
      executionId: 'exec-1',
      stepId: 'code',
      workflowId: 'workflow-1',
      responderId: 'user-1',
      response,
      settledAt,
    });
  });

  it('keeps the plan unchanged when no step is waiting for the submitted adjustment', () => {
    const outcome = WorkflowAdjustmentSettlement.settle({
      execution: planExecution(),
      adjustmentId: 'adj-unknown',
      instructionAuthorId: 'user-1',
      responderId: 'user-1',
      response: optionChosen('skip'),
      settledAt: new Date('2026-01-01T00:02:00.000Z'),
    });

    expect(outcome.updatedExecution).toBeUndefined();
    expect(outcome.event.stepId).toBeUndefined();
    expect(outcome.result.resolvedStep()).toBe(false);
    expect(outcome.result.toSnapshot()).toEqual(expect.objectContaining({
      adjustmentId: 'adj-unknown',
      executionId: 'exec-1',
      stepId: undefined,
      resolvedStep: false,
    }));
  });

  it('allows only the original instruction author to settle the adjustment', () => {
    expect(() => WorkflowAdjustmentSettlement.settle({
      execution: planExecution(),
      adjustmentId: 'adj-code',
      instructionAuthorId: 'user-1',
      responderId: 'user-2',
      response: optionChosen('proceed'),
    })).toThrow('Only the instruction author can respond to adjustments');
  });
});
