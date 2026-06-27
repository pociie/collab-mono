import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

// ── 공개 클라이언트 인터페이스 ────────────────────────────────────────────────

export interface PluginCatalogGrpcClient {
  getSlotPluginMap(req: {
    userId:    string;
    serviceId: string;
  }): Promise<{ slotPluginMap: Record<string, string[]> }>;
}

// ── 내부 gRPC 응답 타입 (proto 구조 반영) ────────────────────────────────────

interface RawSlotEntry {
  slotId:    string;
  pluginIds: string[];
}

interface RawGetSlotPluginMapResponse {
  userId:    string;
  serviceId: string;
  slots:     RawSlotEntry[];
}

type PluginCatalogServiceClient = grpc.Client & {
  getSlotPluginMap(
    req: { userId: string; serviceId: string },
    cb: (err: grpc.ServiceError | null, res: RawGetSlotPluginMapResponse) => void,
  ): grpc.ClientUnaryCall;
};

// ── 팩토리 ────────────────────────────────────────────────────────────────────

export function createPluginCatalogGrpcClient(options: {
  url:       string;
  protoPath: string;
}): PluginCatalogGrpcClient {
  const packageDefinition = protoLoader.loadSync(options.protoPath, {
    keepCase:  false,
    longs:     String,
    enums:     String,
    defaults:  true,
    oneofs:    true,
  });

  const grpcObject = grpc.loadPackageDefinition(packageDefinition) as unknown as {
    collab: {
      plugin_catalog: {
        v1: {
          PluginCatalogService: new (
            address: string,
            credentials: grpc.ChannelCredentials,
          ) => PluginCatalogServiceClient;
        };
      };
    };
  };

  const client = new grpcObject.collab.plugin_catalog.v1.PluginCatalogService(
    options.url,
    grpc.credentials.createInsecure(),
  );

  return {
    getSlotPluginMap({ userId, serviceId }) {
      return new Promise((resolve, reject) => {
        client.getSlotPluginMap({ userId, serviceId }, (err, response) => {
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
