import type { ReportGrpcServiceIdentity } from '../../../client/report-grpc-client.js';

export interface ReportRscClientOptions {
  readonly url: string;
  readonly identity: ReportGrpcServiceIdentity;
}

export class ReportRscConfigurationError extends Error {
  constructor() {
    super('Reporting RSC security configuration is invalid');
    this.name = 'ReportRscConfigurationError';
  }
}

export function resolveReportRscClientOptions(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): ReportRscClientOptions {
  const url = environment['REPORT_GRPC_URL'];
  const serviceId = environment['COLLAB_REPORTING_RSC_SERVICE_ID'];
  const token = environment['COLLAB_REPORTING_RSC_SERVICE_TOKEN'];
  if (!boundedGrpcAddress(url) || !safeIdentifier(serviceId) || !boundedSecret(token)) {
    throw new ReportRscConfigurationError();
  }
  return { url, identity: { serviceId, token } };
}

export function readRscNormalSession(request: Request): string | undefined {
  const header = request.headers.get('cookie');
  if (!header) return undefined;
  let result: string | undefined;
  for (const segment of header.split(';')) {
    const separator = segment.indexOf('=');
    if (separator < 0 || segment.slice(0, separator).trim() !== 'collab_session') continue;
    if (result !== undefined) return undefined;
    try {
      const decoded = decodeURIComponent(segment.slice(separator + 1).trim());
      if (!boundedSecret(decoded)) return undefined;
      result = decoded;
    } catch {
      return undefined;
    }
  }
  return result;
}

function boundedGrpcAddress(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 2 &&
    value.length <= 300 &&
    /^[A-Za-z0-9.[\]:_-]+$/.test(value) &&
    !value.includes('://')
  );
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
