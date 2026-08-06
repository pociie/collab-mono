import type { Provider } from '@nestjs/common';
import { CHAT_WORKFLOW_PROVIDERS } from './chat-workflow.providers.js';
import { CHAT_CONVERSATION_PROVIDERS } from './conversation.providers.js';
import { CHAT_ROUTING_KNOWLEDGE_PROVIDERS } from './routing-knowledge.providers.js';
import { CHAT_RUNTIME_PROVIDERS } from './runtime.providers.js';
import { CHAT_GATEWAY_SECURITY_PROVIDERS } from './security/chat-gateway-security.providers.js';

export const CHAT_GATEWAY_PROVIDERS: Provider[] = [
  ...CHAT_GATEWAY_SECURITY_PROVIDERS,
  ...CHAT_CONVERSATION_PROVIDERS,
  ...CHAT_RUNTIME_PROVIDERS,
  ...CHAT_ROUTING_KNOWLEDGE_PROVIDERS,
  ...CHAT_WORKFLOW_PROVIDERS,
];
