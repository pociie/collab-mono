import type { Provider } from '@nestjs/common';
import {
  AdminSessionAuthorityResolver,
  CHAT_SOCKET_SESSION_AUTHORITY,
} from '../../adapters/inbound/websocket/security/admin-session-authority-resolver.js';
import {
  CHAT_GATEWAY_SECURITY_OPTIONS,
  resolveChatGatewaySecurityOptions,
  type ChatGatewaySecurityOptions,
} from './chat-gateway-security.options.js';

export const CHAT_GATEWAY_SECURITY_PROVIDERS: Provider[] = [
  {
    provide: CHAT_GATEWAY_SECURITY_OPTIONS,
    useFactory: resolveChatGatewaySecurityOptions,
  },
  {
    provide: CHAT_SOCKET_SESSION_AUTHORITY,
    useFactory: (options: ChatGatewaySecurityOptions): AdminSessionAuthorityResolver =>
      new AdminSessionAuthorityResolver(options.adminServiceUrl),
    inject: [CHAT_GATEWAY_SECURITY_OPTIONS],
  },
];
