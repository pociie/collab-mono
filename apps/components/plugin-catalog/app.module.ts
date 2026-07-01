import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { PluginCatalogController } from './plugin-catalog.controller.js';
import { createPluginCatalogEngine } from '@collab/service-plugin-catalog/engine';
import { createDaprServiceInvocationUrl } from '@collab/app-infra/dapr/invocation';

const engine = createPluginCatalogEngine({
  teamServiceUrl: createDaprServiceInvocationUrl({
    appId: process.env['TEAM_APP_ID'] ?? 'team-api',
  }),
});

@Module({
  controllers: [PluginCatalogController],
  providers: [
    { provide: 'PLUGIN_CATALOG_GRPC_HANDLER', useValue: engine.grpcHandler },
  ],
})
export class AppModule {}
