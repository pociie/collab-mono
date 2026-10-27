import type { InstructionIntent } from './instruction-intent.js';

export type ConversationInstructionPurposeHint = 'compose_bounded_content';

export type ConversationInstructionEffectHint = 'reply_only';

export interface ConversationInstructionRoutingHints {
  readonly purposeHint?: ConversationInstructionPurposeHint;
  readonly effectHint?: ConversationInstructionEffectHint;
}

export function applyConversationInstructionRoutingHints(input: {
  readonly intent: InstructionIntent;
  readonly hints: ConversationInstructionRoutingHints;
}): InstructionIntent {
  if (!requestsBoundedReplyContent(input.hints)) return input.intent;

  return {
    ...input.intent,
    kind: 'reply_requested',
    confidence: 1,
    reason:
      '명시적 대화 목적과 효과가 콘텐츠를 워크스페이스 변경 없이 응답 안에서 작성하도록 제한합니다.',
    writePermission: 'denied',
  };
}

export function requestsBoundedReplyContent(hints: ConversationInstructionRoutingHints): boolean {
  return hints.purposeHint === 'compose_bounded_content' && hints.effectHint === 'reply_only';
}
