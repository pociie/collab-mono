import { InMemoryWorkflowEventJournal as InMemoryWorkflowEventJournalAdapter } from '../../adapters/outbound/memory/in-memory-workflow-event-journal.js';
import {
  createWorkflowAdjustmentListener as createWorkflowAdjustmentEventHandlerInternal,
} from '../../adapters/inbound/event/workflow-adjustment-listener.js';
import {
  createWorkflowDeclarationListener as createWorkflowDeclarationEventHandlerInternal,
} from '../../adapters/inbound/event/workflow-declaration-listener.js';
import type {
  GoalWorkspaceFeedbackReader,
} from '../goal/goal-workspace-read-model-composition.js';

export type AdjustmentSettledPayload = {
  adjustmentId: string;
  executionId: string;
  stepId?: string;
  workflowId?: string;
  goalId?: string;
  responderId: string;
  settledAt: Date;
};

export interface WorkflowEventJournal {
  append(entry: AdjustmentSettledPayload): void;
  getAll(workflowId?: string): readonly AdjustmentSettledPayload[];
  flush(workflowId?: string): AdjustmentSettledPayload[];
}

export function createInMemoryWorkflowEventJournal(): WorkflowEventJournal {
  return new InMemoryWorkflowEventJournalAdapter();
}

export type WorkflowAdjustmentSettledEvent = {
  kind: 'WorkflowAdjustmentSettled';
  adjustmentId: string;
  executionId: string;
  stepId?: string;
  goalId?: string;
  workflowId?: string;
  responderId: string;
  response:
    | { kind: 'option_selected'; optionId: string }
    | { kind: 'form_submitted'; answers: Record<string, string> };
  settledAt: Date;
};

export type WorkflowAdjustmentEventHandler = (event: WorkflowAdjustmentSettledEvent) => void;

export function createWorkflowAdjustmentEventHandler(
  cache: GoalWorkspaceFeedbackReader & { invalidate(goalId: string): void },
  journal?: WorkflowEventJournal,
): WorkflowAdjustmentEventHandler {
  return createWorkflowAdjustmentEventHandlerInternal(cache as never, journal as never);
}

export type WorkflowDeclarationImprovedEvent = {
  kind: 'WorkflowDeclarationImproved';
  goalId?: string;
};

export type WorkflowDeclarationEventHandler = (event: WorkflowDeclarationImprovedEvent) => void;

export function createWorkflowDeclarationEventHandler(
  cache: { invalidate(goalId: string): void; clear(): void },
): WorkflowDeclarationEventHandler {
  return createWorkflowDeclarationEventHandlerInternal(cache as never) as WorkflowDeclarationEventHandler;
}
