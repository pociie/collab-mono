import type { INestApplication } from '@nestjs/common';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { REPORTING_RUNTIME_OPTIONS } from './reporting-runtime.config.js';
import type { ReportingRuntimeOptions } from './reporting-runtime.options.js';

export interface ReportingApplicationStartOptions {
  readonly grpcProtoPath: string;
}

export async function startReportingApplication(
  app: INestApplication,
  options: ReportingApplicationStartOptions,
): Promise<ReportingRuntimeOptions> {
  try {
    const runtime = app.get<ReportingRuntimeOptions>(REPORTING_RUNTIME_OPTIONS);
    app.enableShutdownHooks();
    app.enableCors({
      credentials: true,
      origin(origin, callback) {
        callback(null, origin !== undefined && runtime.security.trustedOrigins.includes(origin));
      },
    });

    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.GRPC,
      options: {
        url: runtime.grpc.url,
        package: 'collab.report.v1',
        protoPath: options.grpcProtoPath,
      },
    });

    await app.init();
    await app.startAllMicroservices();
    await app.listen(runtime.http.port);

    return runtime;
  } catch (startupError) {
    try {
      await app.close();
    } catch {
      // Cleanup failure must not replace the original startup failure or expose extra detail.
    }
    throw startupError;
  }
}
