import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

// ── 공개 클라이언트 인터페이스 ────────────────────────────────────────────────

export interface PluginSettingsGrpcClient {
  getPluginSettings(req: {
    userId:    string;
    serviceId: string;
  }): Promise<{ slotPluginMap: Record<string, string[]> }>;
}

// ── 내부 gRPC 응답 타입 (proto 구조 반영) ────────────────────────────────────

interface RawSlotEntry {
  slotId:    string;
  pluginIds: string[];
}

interface RawGetPluginSettingsResponse {
  userId:    string;
  serviceId: string;
  slots:     RawSlotEntry[];
}

type PluginSettingsServiceClient = grpc.Client & {
  getPluginSettings(
    req: { userId: string; serviceId: string },
    cb: (err: grpc.ServiceError | null, res: RawGetPluginSettingsResponse) => void,
  ): grpc.ClientUnaryCall;
};

// ── 팩토리 ────────────────────────────────────────────────────────────────────

export function createPluginSettingsGrpcClient(options: {
  url:       string;
  protoPath: string;
}): PluginSettingsGrpcClient {
  const packageDefinition = protoLoader.loadSync(options.protoPath, {
    keepCase:  false,
    longs:     String,
    enums:     String,
    defaults:  true,
    oneofs:    true,
  });

  const grpcObject = grpc.loadPackageDefinition(packageDefinition) as unknown as {
    collab: {
      plugin_settings: {
        v1: {
          PluginSettingsService: new (
            address: string,
            credentials: grpc.ChannelCredentials,
          ) => PluginSettingsServiceClient;
        };
      };
    };
  };

  const client = new grpcObject.collab.plugin_settings.v1.PluginSettingsService(
    options.url,
    grpc.credentials.createInsecure(),
  );

  return {
    getPluginSettings({ userId, serviceId }) {
      return new Promise((resolve, reject) => {
        client.getPluginSettings({ userId, serviceId }, (err, response) => {
          if (err) { reject(err); return; }

          const slotPluginMap: Record<string, string[]> = {};
          for (const slot of response.slots ?? []) {
            slotPluginMap[slot.slotId] = slot.pluginIds ?? [];
          }
          resolve({ slotPluginMap });
        });
      });
    },
  };
}
