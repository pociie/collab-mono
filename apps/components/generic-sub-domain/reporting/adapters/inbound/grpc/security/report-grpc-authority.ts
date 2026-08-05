import { createHash, timingSafeEqual } from 'node:crypto';
import { status, type Metadata } from '@grpc/grpc-js';
import type { ReportSessionAuthorityReader } from '../../../../application/ports/outbound/report-session-authority-reader.js';
import type { ReportSubject } from '../../../../domain/report/report-authorization.js';
import type {
  ReportingServiceCapability,
  ReportingServiceIdentity,
} from '../../../../composition/security/reporting-security.options.js';

export const REPORT_SERVICE_ID_METADATA = 'x-collab-service-id';
export const REPORT_SERVICE_AUDIENCE_METADATA = 'x-collab-service-audience';
export const REPORT_SERVICE_TOKEN_METADATA = 'x-collab-service-token';
export const REPORT_OBO_SESSION_METADATA = 'x-collab-on-behalf-of-session';
export const REPORT_SERVICE_AUDIENCE = 'reporting';

export interface ReportGrpcAuthority {
  readonly serviceId: string;
  readonly subject: ReportSubject;
}

export class ReportGrpcSafeError extends Error {
  constructor(
    readonly code: status,
    readonly details:
      | 'auth.unauthenticated'
      | 'auth.forbidden'
      | 'request.invalid'
      | 'resource.not-found'
      | 'service.unavailable',
  ) {
    super(details);
    this.name = 'ReportGrpcSafeError';
  }
}

export class ReportGrpcAuthorityResolver {
  private readonly identities: readonly {
    readonly serviceId: string;
    readonly tokenDigest: Buffer;
    readonly capabilities: readonly ReportingServiceCapability[];
  }[];

  constructor(
    private readonly sessions: ReportSessionAuthorityReader,
    identities: readonly ReportingServiceIdentity[],
  ) {
    this.identities = identities.map(identity => ({
      serviceId: identity.serviceId,
      tokenDigest: digest(identity.token),
      capabilities: identity.capabilities,
    }));
  }

  async resolve(
    metadata: Pick<Metadata, 'get'>,
    requiredCapability: ReportingServiceCapability,
  ): Promise<ReportGrpcAuthority> {
    const serviceId = exactText(metadata, REPORT_SERVICE_ID_METADATA);
    const audience = exactText(metadata, REPORT_SERVICE_AUDIENCE_METADATA);
    const token = exactText(metadata, REPORT_SERVICE_TOKEN_METADATA);
    const opaqueSession = exactText(metadata, REPORT_OBO_SESSION_METADATA);
    if (
      !safeIdentifier(serviceId) ||
      audience !== REPORT_SERVICE_AUDIENCE ||
      !boundedSecret(token) ||
      !boundedSecret(opaqueSession)
    ) {
      throw unauthenticated();
    }
    const tokenDigest = digest(token);
    const identity = this.identities.find(candidate =>
      candidate.serviceId === serviceId && timingSafeEqual(candidate.tokenDigest, tokenDigest),
    );
    if (!identity) throw unauthenticated();
    if (!identity.capabilities.includes(requiredCapability)) {
      throw new ReportGrpcSafeError(status.PERMISSION_DENIED, 'auth.forbidden');
    }
    const subject = await this.sessions.read(opaqueSession);
    if (!subject) throw unauthenticated();
    return { serviceId: identity.serviceId, subject };
  }
}

function exactText(metadata: Pick<Metadata, 'get'>, name: string): string | undefined {
  const values = metadata.get(name);
  if (values.length !== 1 || typeof values[0] !== 'string') return undefined;
  return values[0];
}

function safeIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 200 &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)
  );
}

function boundedSecret(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 32 && value.length <= 512 && !/[\s,]/.test(value);
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function unauthenticated(): ReportGrpcSafeError {
  return new ReportGrpcSafeError(status.UNAUTHENTICATED, 'auth.unauthenticated');
}
