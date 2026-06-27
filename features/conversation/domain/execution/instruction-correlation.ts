import type { InstructionIntent } from '../input/instruction-intent.js';

export type ConversationInstructionRoute = 'status_query' | 'workspace_edit_plan' | 'model_response';

export type ConversationRequestRef = {
  readonly id: string;
  readonly label: string;
  readonly excerpt: string;
};

export type ConversationTaskRef = {
  readonly id: string;
  readonly label: string;
  readonly status?: 'queued' | 'running' | 'completed' | 'failed';
};

export function instructionExcerpt(content: string, maxLength = 48): string {
  return content.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function createConversationRequestRef(input: {
  readonly id: string;
  readonly content: string;
  readonly label?: string;
  readonly requestRef?: ConversationRequestRef;
}): ConversationRequestRef {
  return input.requestRef ?? {
    id: input.id,
    label: input.label ?? '요청',
    excerpt: instructionExcerpt(input.content),
  };
}

export function routeForInstructionIntent(input: {
  readonly intent: InstructionIntent;
  readonly hasWorkspacePath: boolean;
}): ConversationInstructionRoute {
  if (input.intent.kind === 'status_requested') return 'status_query';
  if (input.hasWorkspacePath && input.intent.kind === 'workspace_change_requested') return 'workspace_edit_plan';
  return 'model_response';
}
