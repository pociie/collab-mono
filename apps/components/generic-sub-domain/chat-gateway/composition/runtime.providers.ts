import type { Provider } from '@nestjs/common';
import { RUNTIME_ADAPTER_PROVIDERS } from './runtime-adapter.providers.js';
import { RUNTIME_COLLABORATION_PROVIDERS } from './runtime-collaboration.providers.js';
import { RUNTIME_SESSION_PROVIDERS } from './runtime-session.providers.js';
import { RUNTIME_MODE_SHADOW_PROVIDERS } from './runtime-mode-shadow.providers.js';
import { RUNTIME_CONTEXT_DISCLOSURE_SHADOW_PROVIDERS } from './runtime-context-disclosure-shadow.providers.js';

export const CHAT_RUNTIME_PROVIDERS: Provider[] = [
  ...RUNTIME_COLLABORATION_PROVIDERS,
  ...RUNTIME_ADAPTER_PROVIDERS,
  ...RUNTIME_SESSION_PROVIDERS,
  ...RUNTIME_MODE_SHADOW_PROVIDERS,
  ...RUNTIME_CONTEXT_DISCLOSURE_SHADOW_PROVIDERS,
];
