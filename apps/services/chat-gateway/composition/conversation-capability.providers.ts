import type { Provider } from '@nestjs/common';
import {
  CHAT_COMPOSITION,
} from './chat-gateway.tokens.js';
import {
  CLOSE_DISCUSSION,
  CONFIRM_PLAN,
  HALT_EXECUTION,
  OPEN_CHAT_SESSION,
  PUBLISH_MESSAGE,
  RECEIVE_INSTRUCTION,
  SUBMIT_ADJUSTMENT,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import type {
  ChatComposition,
} from './conversation-module.providers.js';

export const CONVERSATION_CAPABILITY_PROVIDERS: Provider[] = [
  { provide: OPEN_CHAT_SESSION, useFactory: (composition: ChatComposition) => composition.openChatSession, inject: [CHAT_COMPOSITION] },
  { provide: PUBLISH_MESSAGE, useFactory: (composition: ChatComposition) => composition.publishMessage, inject: [CHAT_COMPOSITION] },
  { provide: RECEIVE_INSTRUCTION, useFactory: (composition: ChatComposition) => composition.receiveInstruction, inject: [CHAT_COMPOSITION] },
  { provide: HALT_EXECUTION, useFactory: (composition: ChatComposition) => composition.haltExecution, inject: [CHAT_COMPOSITION] },
  { provide: CONFIRM_PLAN, useFactory: (composition: ChatComposition) => composition.confirmExecutionPlan, inject: [CHAT_COMPOSITION] },
  { provide: SUBMIT_ADJUSTMENT, useFactory: (composition: ChatComposition) => composition.submitAdjustment, inject: [CHAT_COMPOSITION] },
  { provide: CLOSE_DISCUSSION, useFactory: (composition: ChatComposition) => composition.closeDiscussion, inject: [CHAT_COMPOSITION] },
];
