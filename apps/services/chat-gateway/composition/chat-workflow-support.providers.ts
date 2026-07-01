import type { Provider } from '@nestjs/common';
import {
  CHAT_CLIENT_PROJECTION_PROVIDERS,
} from './chat-client-projection.providers.js';
import {
  CHAT_CONTEXT_PROVIDERS,
} from './chat-context.providers.js';
import {
  WORKFLOW_PARSER_PROVIDERS,
} from './workflow-parser.providers.js';
import {
  WORKSPACE_PROVIDERS,
} from './workspace.providers.js';

export const CHAT_WORKFLOW_SUPPORT_PROVIDERS: Provider[] = [
  ...CHAT_CLIENT_PROJECTION_PROVIDERS,
  ...CHAT_CONTEXT_PROVIDERS,
  ...WORKSPACE_PROVIDERS,
  ...WORKFLOW_PARSER_PROVIDERS,
];
