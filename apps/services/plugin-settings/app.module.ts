import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { PluginSettingsController } from './plugin-settings.controller.js';
import { createPluginSettingsEngine } from '@collab/service-plugin-settings/engine';

const engine = createPluginSettingsEngine({
  teamServiceUrl: process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003',
});

@Module({
  controllers: [PluginSettingsController],
  providers: [
    { provide: 'PLUGIN_SETTINGS_GRPC_HANDLER', useValue: engine.grpcHandler },
  ],
})
export class AppModule {}
