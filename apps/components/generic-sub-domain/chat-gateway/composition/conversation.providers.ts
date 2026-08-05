import type { Provider } from '@nestjs/common';
import { CONVERSATION_CAPABILITY_PROVIDERS } from './conversation-capability.providers.js';
import { CONVERSATION_COORDINATION_PROVIDERS } from './conversation-coordination.providers.js';
import { CONVERSATION_MODULE_PROVIDERS } from './conversation-module.providers.js';
import { GATE_ENFORCEMENT_PROVIDERS } from './gate-enforcement.providers.js';

export const CHAT_CONVERSATION_PROVIDERS: Provider[] = [
  ...GATE_ENFORCEMENT_PROVIDERS,
  ...CONVERSATION_MODULE_PROVIDERS,
  ...CONVERSATION_CAPABILITY_PROVIDERS,
  ...CONVERSATION_COORDINATION_PROVIDERS,
];
