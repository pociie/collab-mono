import { timingSafeEqual } from 'node:crypto';
import type { AdminSecurityApplicationService } from '../../../../application/security-control/admin-security-application.service.js';
import type {
  RequestAuthority,
  ServiceCapability,
} from '../../../../application/security-control/request-authority.js';
import type { SecurityHttpRequest } from './http-types.js';
import { NORMAL_SESSION_COOKIE, readCookie } from './security-cookies.js';

const SERVICE_ID_HEADER = 'x-collab-service-id';
const SERVICE_AUDIENCE_HEADER = 'x-collab-service-audience';
const SERVICE_TOKEN_HEADER = 'x-collab-service-token';
const OBO_SESSION_HEADER = 'x-collab-on-behalf-of-session';

export interface AdminServiceIdentity {
  readonly serviceId: string;
  readonly audience: 'admin';
  readonly capabilities: readonly ServiceCapability[];
  readonly token: string;
}

export type RequestAuthorityResolution =
  | { readonly outcome: 'available'; readonly authority: RequestAuthority }
  | { readonly outcome: 'invalid-service' };

/**
 * Transport adapter for the locked RequestAuthority contract. Service callers
 * choose neither their capability set nor an OBO projection: both are resolved
 * from server configuration and a current opaque normal session.
 */
export class RequestAuthorityHttpResolver {
  private readonly services: ReadonlyMap<string, AdminServiceIdentity>;

  constructor(
    private readonly security: AdminSecurityApplicationService,
    services: readonly AdminServiceIdentity[] = [],
  ) {
    this.services = new Map(services.map(service => [service.serviceId, service]));
  }

  async resolve(request: SecurityHttpRequest): Promise<RequestAuthorityResolution> {
    if (hasAnyServiceHeader(request)) return this.resolveService(request);

    const token = readCookie(request.headers.cookie, NORMAL_SESSION_COOKIE);
    const authority = await this.security.resolveBrowserAuthority(token);
    return {
      outcome: 'available',
      authority: authority ?? { kind: 'public' },
    };
  }

  private async resolveService(request: SecurityHttpRequest): Promise<RequestAuthorityResolution> {
    const serviceId = singleHeader(request, SERVICE_ID_HEADER);
    const audience = singleHeader(request, SERVICE_AUDIENCE_HEADER);
    const token = singleHeader(request, SERVICE_TOKEN_HEADER);
    if (!serviceId || audience !== 'admin' || !token) return { outcome: 'invalid-service' };

    const configured = this.services.get(serviceId);
    if (
      !configured ||
      configured.audience !== audience ||
      !boundedCredential(token) ||
      !sameCredential(token, configured.token)
    ) {
      return { outcome: 'invalid-service' };
    }

    const onBehalfOfToken = singleHeader(request, OBO_SESSION_HEADER);
    if (onBehalfOfToken === undefined) {
      return {
        outcome: 'available',
        authority: {
          kind: 'service',
          serviceId: configured.serviceId,
          audience: configured.audience,
          capabilities: configured.capabilities,
        },
      };
    }
    if (!boundedCredential(onBehalfOfToken)) return { outcome: 'invalid-service' };

    const subject = await this.security.resolveBrowserAuthority(onBehalfOfToken);
    if (!subject) return { outcome: 'invalid-service' };
    return {
      outcome: 'available',
      authority: {
        kind: 'service',
        serviceId: configured.serviceId,
        audience: configured.audience,
        capabilities: configured.capabilities,
        onBehalfOf: {
          principalId: subject.principalId,
          memberships: subject.memberships,
        },
      },
    };
  }
}

function hasAnyServiceHeader(request: SecurityHttpRequest): boolean {
  return (
    [SERVICE_ID_HEADER, SERVICE_AUDIENCE_HEADER, SERVICE_TOKEN_HEADER, OBO_SESSION_HEADER] as const
  ).some(name => request.headers[name] !== undefined);
}

function singleHeader(request: SecurityHttpRequest, name: keyof SecurityHttpRequest['headers']) {
  const value = request.headers[name];
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized || undefined;
}

function boundedCredential(value: string): boolean {
  return value.length >= 32 && value.length <= 512;
}

function sameCredential(presented: string, expected: string): boolean {
  const presentedBytes = Buffer.from(presented);
  const expectedBytes = Buffer.from(expected);
  return (
    presentedBytes.byteLength === expectedBytes.byteLength &&
    timingSafeEqual(presentedBytes, expectedBytes)
  );
}
