import { createHash, timingSafeEqual } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import type { RequestAuthority, ServiceCapability } from '@collab/app-admin/inbound';
import type { BrowserSessionAuthorityReader } from '../../../../application/ports/outbound/browser-session-authority-reader.js';
import { safeBoardHttpException } from './safe-http-error.js';

export const BOARD_SERVICE_ID_HEADER = 'x-collab-service-id';
export const BOARD_SERVICE_AUDIENCE_HEADER = 'x-collab-service-audience';
export const BOARD_SERVICE_TOKEN_HEADER = 'x-collab-service-token';
export const BOARD_OBO_SESSION_HEADER = 'x-collab-on-behalf-of-session';
export const NORMAL_SESSION_COOKIE = 'collab_session';

export interface BoardSecurityHttpRequest {
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
}

export interface BoardServiceIdentity {
  readonly serviceId: string;
  readonly token: string;
  readonly capabilities: readonly ServiceCapability[];
}

export class BoardServiceIdentityVerifier {
  private readonly identities: readonly {
    readonly serviceId: string;
    readonly digest: Buffer;
    readonly capabilities: readonly ServiceCapability[];
  }[];

  constructor(identities: readonly BoardServiceIdentity[]) {
    this.identities = identities.map(identity => ({
      serviceId: identity.serviceId,
      digest: digest(identity.token),
      capabilities: identity.capabilities,
    }));
  }

  verify(
    serviceId: string | undefined,
    audience: string | undefined,
    token: string | undefined,
  ): Omit<BoardServiceIdentity, 'token'> | undefined {
    if (!serviceId || audience !== 'board') return undefined;
    if (!boundedSecret(token)) return undefined;
    const presented = digest(token);
    return this.identities.find(
      identity => identity.serviceId === serviceId && timingSafeEqual(identity.digest, presented),
    );
  }
}

export class BoardHttpAuthorityResolver {
  constructor(
    private readonly sessions: BrowserSessionAuthorityReader,
    private readonly services: BoardServiceIdentityVerifier,
  ) {}

  async resolve(request: BoardSecurityHttpRequest): Promise<RequestAuthority> {
    if (hasAnyServiceHeader(request)) {
      const service = this.services.verify(
        singleHeader(request, BOARD_SERVICE_ID_HEADER),
        singleHeader(request, BOARD_SERVICE_AUDIENCE_HEADER),
        singleHeader(request, BOARD_SERVICE_TOKEN_HEADER),
      );
      if (!service) this.throwInvalidService();
      const onBehalfOfSession = singleHeader(request, BOARD_OBO_SESSION_HEADER);
      if (onBehalfOfSession !== undefined && !boundedSecret(onBehalfOfSession)) {
        this.throwInvalidService();
      }
      const browser = onBehalfOfSession ? await this.sessions.read(onBehalfOfSession) : undefined;
      if (onBehalfOfSession && !browser) this.throwInvalidService();
      return {
        kind: 'service',
        serviceId: service.serviceId,
        audience: 'board',
        capabilities: service.capabilities,
        ...(browser
          ? {
              onBehalfOf: {
                principalId: browser.principalId,
                memberships: browser.memberships,
              },
            }
          : {}),
      };
    }
    const sessionId = readCookie(request.headers.cookie, NORMAL_SESSION_COOKIE);
    if (!sessionId) return { kind: 'public' };
    return (await this.sessions.read(sessionId)) ?? { kind: 'public' };
  }

  private throwInvalidService(): never {
    throw safeBoardHttpException(HttpStatus.UNAUTHORIZED, 'internal-service.unauthorized');
  }
}

function hasAnyServiceHeader(request: BoardSecurityHttpRequest): boolean {
  return [
    BOARD_SERVICE_ID_HEADER,
    BOARD_SERVICE_AUDIENCE_HEADER,
    BOARD_SERVICE_TOKEN_HEADER,
    BOARD_OBO_SESSION_HEADER,
  ].some(name => request.headers[name] !== undefined);
}

function singleHeader(request: BoardSecurityHttpRequest, name: string): string | undefined {
  const value = request.headers[name];
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized || undefined;
}

export function readCookie(
  header: string | readonly string[] | undefined,
  name: string,
): string | undefined {
  if (typeof header !== 'string') return undefined;
  for (const segment of header.split(';')) {
    const separator = segment.indexOf('=');
    if (separator < 0 || segment.slice(0, separator).trim() !== name) continue;
    const value = segment.slice(separator + 1).trim();
    if (!value || value.length > 2048) return undefined;
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function boundedSecret(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 32 && value.length <= 512;
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}
