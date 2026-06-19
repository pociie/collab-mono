import 'reflect-metadata';
import { Controller, Inject } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import type { PluginSettingsGrpcHandler } from '@collab/service-plugin-settings/grpc';

@Controller()
export class PluginSettingsController {
  private readonly handler: PluginSettingsGrpcHandler;

  constructor(
    @Inject('PLUGIN_SETTINGS_GRPC_HANDLER') handler: PluginSettingsGrpcHandler,
  ) {
    this.handler = handler;
  }

  @GrpcMethod('PluginSettingsService', 'GetPluginSettings')
  getPluginSettings(
    req: Parameters<PluginSettingsGrpcHandler['getPluginSettings']>[0],
  ) {
    return this.handler.getPluginSettings(req);
  }

  @GrpcMethod('PluginSettingsService', 'TransformDocumentOverview')
  transformDocumentOverview(
    req: Parameters<PluginSettingsGrpcHandler['transformDocumentOverview']>[0],
  ) {
    return this.handler.transformDocumentOverview(req);
  }

  @GrpcMethod('PluginSettingsService', 'GetPluginCatalog')
  getPluginCatalog(
    req: Parameters<PluginSettingsGrpcHandler['getPluginCatalog']>[0],
  ) {
    return this.handler.getPluginCatalog(req);
  }
}
