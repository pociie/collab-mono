import type { Provider } from '@nestjs/common';
import {
  RUNTIME_ADAPTER_PROVIDERS,
} from './runtime-adapter.providers.js';
import {
  RUNTIME_COLLABORATION_PROVIDERS,
} from './runtime-collaboration.providers.js';
import {
  RUNTIME_SESSION_PROVIDERS,
} from './runtime-session.providers.js';

export const CHAT_RUNTIME_PROVIDERS: Provider[] = [
  ...RUNTIME_COLLABORATION_PROVIDERS,
  ...RUNTIME_ADAPTER_PROVIDERS,
  ...RUNTIME_SESSION_PROVIDERS,
];
