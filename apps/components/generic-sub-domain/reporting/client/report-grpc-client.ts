import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import type { ReportRecord } from '../application/ports/outbound/report-repository.js';

// ── 공개 클라이언트 인터페이스 ────────────────────────────────────────────────

export interface ReportInitializeInput {
  reportId:  string;
  missionId: string;
  title:     string;
  userId:    string;
}

export interface ReportOutlineSection {
  id:      string;
  goalId:  string;
  title:   string;
  summary: string;
  order:   number;
}

export interface ReportCaptureOutlineInput {
  reportId:  string;
  sections:  ReportOutlineSection[];
  userId:    string;
}

export interface ReportGrpcClient {
  initialize(input: ReportInitializeInput): Promise<ReportRecord>;
  captureOutline(input: ReportCaptureOutlineInput): Promise<ReportRecord>;
  readReport(reportId: string): Promise<ReportRecord | undefined>;
}

// ── 내부 gRPC 타입 ────────────────────────────────────────────────────────────

interface RawReportRecordResponse {
  recordJson: Buffer;
}

interface RawReportSectionInput {
  id:      string;
  goalId:  string;
  title:   string;
  summary: string;
  order:   number;
}

type ReportServiceStub = grpc.Client & {
  initialize(
    req: { reportId: string; missionId: string; title: string; actor: { id: string; kind: string } },
    cb: (err: grpc.ServiceError | null, res: RawReportRecordResponse) => void,
  ): grpc.ClientUnaryCall;
  captureOutline(
    req: { reportId: string; sections: RawReportSectionInput[]; actor: { id: string; kind: string } },
    cb: (err: grpc.ServiceError | null, res: RawReportRecordResponse) => void,
  ): grpc.ClientUnaryCall;
  readReport(
    req: { reportId: string },
    cb: (err: grpc.ServiceError | null, res: RawReportRecordResponse) => void,
  ): grpc.ClientUnaryCall;
};

// ── 팩토리 ────────────────────────────────────────────────────────────────────

function parseRecordResponse(raw: RawReportRecordResponse): ReportRecord {
  const json = Buffer.isBuffer(raw.recordJson)
    ? raw.recordJson.toString('utf8')
    : String(raw.recordJson);
  return JSON.parse(json) as ReportRecord;
}

export function createReportGrpcClient(options: {
  url:       string;
  protoPath: string;
}): ReportGrpcClient {
  const packageDefinition = protoLoader.loadSync(options.protoPath, {
    keepCase: false,
    longs:    String,
    enums:    String,
    defaults: true,
    oneofs:   true,
  });

  const grpcObject = grpc.loadPackageDefinition(packageDefinition) as unknown as {
    collab: {
      report: {
        v1: {
          ReportService: new (
            address: string,
            credentials: grpc.ChannelCredentials,
          ) => ReportServiceStub;
        };
      };
    };
  };

  const stub = new grpcObject.collab.report.v1.ReportService(
    options.url,
    grpc.credentials.createInsecure(),
  );

  return {
    initialize({ reportId, missionId, title, userId }) {
      return new Promise((resolve, reject) => {
        stub.initialize(
          { reportId, missionId, title, actor: { id: userId, kind: 'user' } },
          (err, res) => {
            if (err) { reject(err); return; }
            resolve(parseRecordResponse(res));
          },
        );
      });
    },

    captureOutline({ reportId, sections, userId }) {
      return new Promise((resolve, reject) => {
        stub.captureOutline(
          {
            reportId,
            sections: sections.map(s => ({
              id:      s.id,
              goalId:  s.goalId,
              title:   s.title,
              summary: s.summary,
              order:   s.order,
            })),
            actor: { id: userId, kind: 'user' },
          },
          (err, res) => {
            if (err) { reject(err); return; }
            resolve(parseRecordResponse(res));
          },
        );
      });
    },

    readReport(reportId) {
      return new Promise((resolve, reject) => {
        stub.readReport({ reportId }, (err, res) => {
          if (err) {
            if ((err as grpc.ServiceError).code === grpc.status.NOT_FOUND) {
              resolve(undefined);
              return;
            }
            reject(err);
            return;
          }
          try {
            resolve(parseRecordResponse(res));
          } catch {
            resolve(undefined);
          }
        });
      });
    },
  };
}
