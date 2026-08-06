import { requireSocketRequestAuthority } from '../../security/socket-request-authority-context.js';

export type ChatGatewayServiceAudience = 'admin' | 'board';

export interface ChatGatewayServiceAuthority {
  readonly serviceId: string;
  readonly audience: ChatGatewayServiceAudience;
  readonly token: string;
}

export class ProtectedServiceRequestRejectedError extends Error {
  constructor() {
    super('internal.unavailable');
    this.name = 'ProtectedServiceRequestRejectedError';
  }
}

export function protectedServiceHeaders(input: {
  readonly authority: ChatGatewayServiceAuthority | undefined;
  readonly audience: ChatGatewayServiceAudience;
  readonly teamId: string;
  readonly principalId?: string;
}): Readonly<Record<string, string>> {
  const request = requireSocketRequestAuthority();
  const service = input.authority;
  if (
    !service ||
    service.audience !== input.audience ||
    !safeIdentifier(service.serviceId) ||
    service.token.length < 32 ||
    service.token.length > 512 ||
    !safeIdentifier(input.teamId) ||
    (input.principalId !== undefined && input.principalId !== request.principalId) ||
    !request.memberships.some(membership => membership.teamId === input.teamId)
  ) {
    throw new ProtectedServiceRequestRejectedError();
  }

  return {
    'x-collab-service-id': service.serviceId,
    'x-collab-service-audience': service.audience,
    'x-collab-service-token': service.token,
    'x-collab-on-behalf-of-session': request.opaqueSession,
  };
}

function safeIdentifier(value: string): boolean {
  return value.length >= 1 && value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}
