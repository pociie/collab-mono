import { Inject, Injectable } from '@nestjs/common';
import {
  createWorkflowAdjustmentEventHandler,
  createWorkflowDeclarationEventHandler,
  type GoalWorkspaceCache,
  type WorkflowAdjustmentSettledEvent,
  type WorkflowDeclarationEventHandler,
} from '@collab/feature-workspace-model/composition';
import type { WorkflowEventJournal } from '@collab/feature-workspace-model/composition';
import type {
  WorkspaceSubscriptionDispatchInput,
  WorkspaceSubscriptionDispatchPort,
} from '../runtime/workspace-runtime.tokens.js';
import { WORKSPACE_CACHE, WORKSPACE_JOURNAL } from '../runtime/workspace-runtime.tokens.js';

type WorkflowDeclarationImprovedEvent = {
  kind: 'WorkflowDeclarationImproved';
  declarationId: string;
  workflowId?: string;
  goalId?: string;
  changeDescription: string;
  appliedAt: Date | string;
};

@Injectable()
export class WorkspaceSubscriptionDispatcher implements WorkspaceSubscriptionDispatchPort {
  private readonly onAdjustmentSettled: (event: WorkflowAdjustmentSettledEvent) => void;
  private readonly onDeclarationImproved: WorkflowDeclarationEventHandler;

  constructor(
    @Inject(WORKSPACE_CACHE) cache: GoalWorkspaceCache,
    @Inject(WORKSPACE_JOURNAL) journal: WorkflowEventJournal,
  ) {
    this.onAdjustmentSettled = createWorkflowAdjustmentEventHandler(cache, journal);
    this.onDeclarationImproved = createWorkflowDeclarationEventHandler(cache);
  }

  async dispatch(input: WorkspaceSubscriptionDispatchInput): Promise<void> {
    if (input.route === 'workflow-events') {
      this.dispatchWorkflowEvent(input.payload);
      return;
    }
    if (input.route === 'declaration-events') {
      this.dispatchDeclarationEvent(input.payload);
    }
  }

  private dispatchWorkflowEvent(payload: unknown): void {
    const event = this.unwrapData<WorkflowAdjustmentSettledEvent>(payload);
    if (event?.kind !== 'WorkflowAdjustmentSettled') return;
    if (event.settledAt && typeof event.settledAt === 'string') {
      event.settledAt = new Date(event.settledAt);
    }
    this.onAdjustmentSettled(event);
  }

  private dispatchDeclarationEvent(payload: unknown): void {
    const event = this.unwrapData<WorkflowDeclarationImprovedEvent>(payload);
    if (event?.kind !== 'WorkflowDeclarationImproved') return;
    if (event.appliedAt && typeof event.appliedAt === 'string') {
      event.appliedAt = new Date(event.appliedAt);
    }
    this.onDeclarationImproved(
      event as WorkflowDeclarationImprovedEvent & { appliedAt: Date },
    );
  }

  private unwrapData<TEvent>(payload: unknown): TEvent | undefined {
    if (!payload || typeof payload !== 'object') return undefined;
    if ('data' in payload) {
      return (payload as { data?: TEvent }).data;
    }
    return payload as TEvent;
  }
}
