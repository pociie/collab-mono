import 'reflect-metadata';
import { Controller, Get, Post, Body, HttpCode, Inject } from '@nestjs/common';
import {
  createWorkflowAdjustmentListener,
  createWorkflowDeclarationListener,
  type AdjustmentSettledEvent,
  type GoalWorkspaceCache,
  type WorkflowDeclarationEventHandler,
} from '@collab/feature-workspace-model/engine';
import type { WorkflowEventJournal } from '@collab/feature-workspace-model';
import { WORKSPACE_CACHE, WORKSPACE_JOURNAL } from './providers/workspace.tokens.js';

// WorkflowDeclarationImproved 구조적 서브타입 — feature-agent 직접 의존 없이 정의
type WorkflowDeclarationImprovedEvent = {
  kind: 'WorkflowDeclarationImproved';
  declarationId: string;
  workflowId?: string;
  goalId?: string;
  changeDescription: string;
  appliedAt: Date | string;
};

@Controller()
export class DaprSubscriptionController {
  private readonly onAdjustmentSettled: (event: AdjustmentSettledEvent) => void;
  private readonly onDeclarationImproved: WorkflowDeclarationEventHandler;

  constructor(
    @Inject(WORKSPACE_CACHE) cache: GoalWorkspaceCache,
    @Inject(WORKSPACE_JOURNAL) journal: WorkflowEventJournal,
  ) {
    this.onAdjustmentSettled = createWorkflowAdjustmentListener(cache, journal);
    this.onDeclarationImproved = createWorkflowDeclarationListener(cache);
  }

  @Get('dapr/subscribe')
  getSubscriptions() {
    return [
      {
        pubsubname: 'pubsub',
        topic: 'workflow-events',
        route: '/workflow-events',
      },
      {
        pubsubname: 'pubsub',
        topic: 'declaration-events',
        route: '/declaration-events',
      },
    ];
  }

  @Post('workflow-events')
  @HttpCode(200)
  handleWorkflowEvent(@Body() envelope: { data: AdjustmentSettledEvent }) {
    const event = envelope.data;
    if (event?.kind === 'WorkflowAdjustmentSettled') {
      if (event.settledAt && typeof event.settledAt === 'string') {
        (event as AdjustmentSettledEvent).settledAt = new Date(event.settledAt);
      }
      this.onAdjustmentSettled(event);
    }
    return { status: 'SUCCESS' };
  }

  @Post('declaration-events')
  @HttpCode(200)
  handleDeclarationEvent(@Body() envelope: { data: WorkflowDeclarationImprovedEvent }) {
    const event = envelope.data;
    if (event?.kind === 'WorkflowDeclarationImproved') {
      if (event.appliedAt && typeof event.appliedAt === 'string') {
        event.appliedAt = new Date(event.appliedAt);
      }
      this.onDeclarationImproved(event as WorkflowDeclarationImprovedEvent & { appliedAt: Date });
    }
    return { status: 'SUCCESS' };
  }
}
