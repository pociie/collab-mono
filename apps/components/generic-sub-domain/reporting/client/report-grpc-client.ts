import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import type { ReportRecord } from '../application/ports/outbound/report-repository.js';
import {
  REPORT_OBO_SESSION_METADATA,
  REPORT_SERVICE_AUDIENCE,
  REPORT_SERVICE_AUDIENCE_METADATA,
  REPORT_SERVICE_ID_METADATA,
  REPORT_SERVICE_TOKEN_METADATA,
} from '../adapters/inbound/grpc/security/report-grpc-authority.js';

export interface ReportGrpcServiceIdentity {
  readonly serviceId: string;
  readonly token: string;
}

export interface ReportGrpcCallContext {
  readonly onBehalfOfSession: string;
}

export interface ReportInitializeInput {
  reportId: string;
  teamId: string;
  missionId: string;
  title: string;
}

export interface ReportOutlineSection {
  id: string;
  goalId: string;
  title: string;
  summary: string;
  order: number;
}

export interface ReportCaptureOutlineInput {
  reportId: string;
  sections: ReportOutlineSection[];
}

export interface ReportGrpcClient {
  initialize(input: ReportInitializeInput, context: ReportGrpcCallContext): Promise<ReportRecord>;
  captureOutline(input: ReportCaptureOutlineInput, context: ReportGrpcCallContext): Promise<ReportRecord>;
  readReport(reportId: string, context: ReportGrpcCallContext): Promise<ReportRecord | undefined>;
}

interface RawReportRecordResponse {
  recordJson: Buffer;
}

interface RawReportSectionInput {
  id: string;
  goalId: string;
  title: string;
  summary: string;
  order: number;
}

type UnaryCallback = (err: grpc.ServiceError | null, res: RawReportRecordResponse) => void;
type ReportServiceStub = grpc.Client & {
  initialize(
    req: { reportId: string; teamId: string; missionId: string; title: string },
    metadata: grpc.Metadata,
    cb: UnaryCallback,
  ): grpc.ClientUnaryCall;
  captureOutline(
    req: { reportId: string; sections: RawReportSectionInput[] },
    metadata: grpc.Metadata,
    cb: UnaryCallback,
  ): grpc.ClientUnaryCall;
  readReport(
    req: { reportId: string },
    metadata: grpc.Metadata,
    cb: UnaryCallback,
  ): grpc.ClientUnaryCall;
};

function parseRecordResponse(raw: RawReportRecordResponse): ReportRecord {
  const json = Buffer.isBuffer(raw.recordJson)
    ? raw.recordJson.toString('utf8')
    : String(raw.recordJson);
  return JSON.parse(json) as ReportRecord;
}

export function createReportGrpcCallMetadata(
  identity: ReportGrpcServiceIdentity,
  context: ReportGrpcCallContext,
): grpc.Metadata {
  requireIdentity(identity);
  if (!boundedSecret(context.onBehalfOfSession)) {
    throw new TypeError('Reporting gRPC call context is invalid');
  }
  const metadata = new grpc.Metadata();
  metadata.set(REPORT_SERVICE_ID_METADATA, identity.serviceId);
  metadata.set(REPORT_SERVICE_AUDIENCE_METADATA, REPORT_SERVICE_AUDIENCE);
  metadata.set(REPORT_SERVICE_TOKEN_METADATA, identity.token);
  metadata.set(REPORT_OBO_SESSION_METADATA, context.onBehalfOfSession);
  return metadata;
}

export function createReportGrpcClient(options: {
  readonly url: string;
  readonly protoPath: string;
  readonly identity: ReportGrpcServiceIdentity;
}): ReportGrpcClient {
  requireIdentity(options.identity);
  const packageDefinition = protoLoader.loadSync(options.protoPath, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const grpcObject = grpc.loadPackageDefinition(packageDefinition) as unknown as {
    collab: { report: { v1: { ReportService: new (
      address: string,
      credentials: grpc.ChannelCredentials,
    ) => ReportServiceStub } } };
  };
  const stub = new grpcObject.collab.report.v1.ReportService(
    options.url,
    grpc.credentials.createInsecure(),
  );

  return {
    initialize(input, context) {
      return unary((metadata, callback) => stub.initialize(input, metadata, callback), context);
    },
    captureOutline(input, context) {
      return unary(
        (metadata, callback) => stub.captureOutline({
          reportId: input.reportId,
          sections: input.sections,
        }, metadata, callback),
        context,
      );
    },
    readReport(reportId, context) {
      return new Promise((resolve, reject) => {
        stub.readReport(
          { reportId },
          createReportGrpcCallMetadata(options.identity, context),
          (error, response) => {
            if (error) {
              if (error.code === grpc.status.NOT_FOUND) {
                resolve(undefined);
                return;
              }
              reject(error);
              return;
            }
            try {
              resolve(parseRecordResponse(response));
            } catch {
              reject(new Error('Reporting gRPC response is invalid'));
            }
          },
        );
      });
    },
  };

  function unary(
    invoke: (metadata: grpc.Metadata, callback: UnaryCallback) => grpc.ClientUnaryCall,
    context: ReportGrpcCallContext,
  ): Promise<ReportRecord> {
    return new Promise((resolve, reject) => {
      invoke(createReportGrpcCallMetadata(options.identity, context), (error, response) => {
        if (error) {
          reject(error);
          return;
        }
        try {
          resolve(parseRecordResponse(response));
        } catch {
          reject(new Error('Reporting gRPC response is invalid'));
        }
      });
    });
  }
}

function requireIdentity(identity: ReportGrpcServiceIdentity): void {
  if (!safeIdentifier(identity.serviceId) || !boundedSecret(identity.token)) {
    throw new TypeError('Reporting gRPC service identity is invalid');
  }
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
