import { describe, expect, it, vi } from 'vitest';
import { ReportingReadinessStateService } from '../composition/runtime/reporting-readiness-state.service.js';
import { startReportingApplication } from '../composition/runtime/start-reporting-application.js';

describe('Reporting runtime lifecycle', () => {
  it('changes readiness only across application bootstrap and shutdown', () => {
    const state = new ReportingReadinessStateService();

    expect(state.isAcceptingRequests()).toBe(false);
    state.onApplicationBootstrap();
    expect(state.isAcceptingRequests()).toBe(true);
    state.beforeApplicationShutdown();
    expect(state.isAcceptingRequests()).toBe(false);
  });

  it('initializes Nest before opening gRPC and HTTP listeners', async () => {
    const order: string[] = [];
    const runtime = {
      nodeEnvironment: 'test',
      http: { port: 3004 },
      grpc: { url: '0.0.0.0:5001' },
      persistence: { driver: 'memory' },
      security: {
        trustedOrigins: ['https://collab.example'],
        adminOrigin: 'https://admin.internal',
        serviceIdentities: [],
      },
    } as const;
    const app = {
      get: vi.fn().mockReturnValue(runtime),
      enableShutdownHooks: vi.fn(),
      enableCors: vi.fn(),
      connectMicroservice: vi.fn(),
      init: vi.fn(async () => {
        order.push('init');
      }),
      startAllMicroservices: vi.fn(async () => {
        order.push('grpc-listen');
      }),
      listen: vi.fn(async () => {
        order.push('http-listen');
      }),
      close: vi.fn(),
    };

    await expect(
      startReportingApplication(app as never, { grpcProtoPath: '/runtime/report.proto' }),
    ).resolves.toBe(runtime);

    expect(order).toEqual(['init', 'grpc-listen', 'http-listen']);
    expect(app.enableShutdownHooks).toHaveBeenCalledOnce();
    expect(app.connectMicroservice).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({ protoPath: '/runtime/report.proto' }),
      }),
    );
    expect(app.listen).toHaveBeenCalledWith(3004);
    expect(app.close).not.toHaveBeenCalled();
  });

  it('does not open listeners when application initialization fails', async () => {
    const app = {
      get: vi.fn().mockReturnValue({
        http: { port: 3004 },
        grpc: { url: '0.0.0.0:5001' },
        security: { trustedOrigins: [] },
      }),
      enableShutdownHooks: vi.fn(),
      enableCors: vi.fn(),
      connectMicroservice: vi.fn(),
      init: vi.fn().mockRejectedValue(new Error('initialization failed')),
      startAllMicroservices: vi.fn(),
      listen: vi.fn(),
      close: vi.fn(),
    };

    await expect(
      startReportingApplication(app as never, { grpcProtoPath: '/runtime/report.proto' }),
    ).rejects.toThrow('initialization failed');
    expect(app.startAllMicroservices).not.toHaveBeenCalled();
    expect(app.listen).not.toHaveBeenCalled();
    expect(app.close).toHaveBeenCalledOnce();
  });

  it('closes once and preserves the gRPC startup failure without attempting HTTP', async () => {
    const startupFailure = new Error('gRPC startup failed');
    const app = application({
      startAllMicroservices: vi.fn().mockRejectedValue(startupFailure),
      close: vi.fn().mockRejectedValue(new Error('sensitive cleanup failure')),
    });

    await expect(
      startReportingApplication(app as never, { grpcProtoPath: '/runtime/report.proto' }),
    ).rejects.toBe(startupFailure);
    expect(app.close).toHaveBeenCalledOnce();
    expect(app.listen).not.toHaveBeenCalled();
  });

  it('closes once and preserves the HTTP listen failure after gRPC starts', async () => {
    const startupFailure = new Error('HTTP listen failed');
    const app = application({
      listen: vi.fn().mockRejectedValue(startupFailure),
    });

    await expect(
      startReportingApplication(app as never, { grpcProtoPath: '/runtime/report.proto' }),
    ).rejects.toBe(startupFailure);
    expect(app.startAllMicroservices).toHaveBeenCalledOnce();
    expect(app.close).toHaveBeenCalledOnce();
  });
});

function application(
  overrides: Partial<ReturnType<typeof baseApplication>>,
): ReturnType<typeof baseApplication> {
  return { ...baseApplication(), ...overrides };
}

function baseApplication() {
  return {
    get: vi.fn().mockReturnValue({
      http: { port: 3004 },
      grpc: { url: '0.0.0.0:5001' },
      security: { trustedOrigins: [] },
    }),
    enableShutdownHooks: vi.fn(),
    enableCors: vi.fn(),
    connectMicroservice: vi.fn(),
    init: vi.fn().mockResolvedValue(undefined),
    startAllMicroservices: vi.fn().mockResolvedValue(undefined),
    listen: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
}
