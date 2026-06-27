import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { PluginCatalogController } from './plugin-catalog.controller.js';
import { createPluginCatalogEngine } from '@collab/service-plugin-catalog/engine';

const engine = createPluginCatalogEngine({
  teamServiceUrl: process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003',
});

@Module({
  controllers: [PluginCatalogController],
  providers: [
    { provide: 'PLUGIN_CATALOG_GRPC_HANDLER', useValue: engine.grpcHandler },
  ],
})
export class AppModule {}
