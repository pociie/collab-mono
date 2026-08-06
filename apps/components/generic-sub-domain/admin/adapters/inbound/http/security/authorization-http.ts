import { HttpStatus } from '@nestjs/common';
import {
  authorizeTeamScope,
  type RequestAuthority,
  type ServiceCapability,
  type TeamAuthorizationAction,
} from '../../../../application/security-control/request-authority.js';
import { safeHttpException } from './safe-http-error.js';
import type { SecurityHttpRequest } from './http-types.js';
import type { RequestAuthorityHttpResolver } from './request-authority-http-resolver.js';
import type { SecurityHttpPolicy } from './security-http-policy.js';
import { hasExactTrustedOrigin } from './trusted-origin.js';

export async function resolveAuthorityOrThrow(
  resolver: RequestAuthorityHttpResolver,
  request: SecurityHttpRequest,
): Promise<RequestAuthority> {
  const result = await resolver.resolve(request);
  if (result.outcome === 'invalid-service') {
    throw safeHttpException(HttpStatus.UNAUTHORIZED, 'internal-service.unauthorized');
  }
  return result.authority;
}

export function requireTeamAuthority(
  authority: RequestAuthority,
  teamId: string,
  action: TeamAuthorizationAction,
  serviceCapability: Extract<ServiceCapability, 'team:read' | 'team:write'>,
) {
  const decision = authorizeTeamScope(authority, teamId, action, serviceCapability);
  if (decision.allowed) return decision;
  if (decision.reason === 'unauthenticated') {
    throw safeHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
  }
  if (decision.reason === 'not-found') {
    throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  }
  throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
}

export function requirePrincipalAuthority(
  authority: RequestAuthority,
  targetPrincipalId: string | undefined,
  serviceCapability: Extract<ServiceCapability, 'team:read' | 'team:write'>,
): { readonly principalId: string } {
  if (authority.kind === 'public' || authority.kind === 'setup') {
    throw safeHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
  }
  if (authority.kind === 'service') {
    if (!authority.capabilities.includes(serviceCapability) || !authority.onBehalfOf) {
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
    if (targetPrincipalId && targetPrincipalId !== authority.onBehalfOf.principalId) {
      throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
    }
    return { principalId: authority.onBehalfOf.principalId };
  }
  if (targetPrincipalId && targetPrincipalId !== authority.principalId) {
    throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  }
  return { principalId: authority.principalId };
}

export function requireBrowserAuthority(
  authority: RequestAuthority,
): Extract<RequestAuthority, { readonly kind: 'browser' }> {
  if (authority.kind === 'public' || authority.kind === 'setup') {
    throw safeHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
  }
  if (authority.kind !== 'browser') {
    throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
  }
  return authority;
}

export function requireBrowserMutationOrigin(
  authority: RequestAuthority,
  request: SecurityHttpRequest,
  policy: SecurityHttpPolicy,
): void {
  if (authority.kind === 'browser' && !hasExactTrustedOrigin(request, policy.trustedOrigins)) {
    throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
  }
}
