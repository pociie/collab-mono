import type {
  ChatGatewayServiceAudience,
  ChatGatewayServiceAuthority,
} from '../outbound/security/protected-service-request.js';

export interface ChatGatewaySecurityOptions {
  readonly trustedOrigins: readonly string[];
  readonly adminServiceUrl: string;
  readonly boardServiceUrl: string;
  readonly serviceAuthorities: Readonly<
    Record<ChatGatewayServiceAudience, ChatGatewayServiceAuthority>
  >;
}

export const CHAT_GATEWAY_SECURITY_OPTIONS = Symbol('CHAT_GATEWAY_SECURITY_OPTIONS');

export class ChatGatewaySecurityConfigurationError extends Error {
  constructor() {
    super('Chat Gateway security configuration is invalid');
    this.name = 'ChatGatewaySecurityConfigurationError';
  }
}
