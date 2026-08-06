import type { ConversationPurposeDecision } from '../../../domain/input/conversation-purpose.js';

export interface DecideConversationPurposeInput {
  readonly content: string;
  readonly requestRefId: string;
  readonly taskRefId?: string;
}

export interface DecideConversationPurpose {
  conduct(input: DecideConversationPurposeInput): ConversationPurposeDecision;
}
