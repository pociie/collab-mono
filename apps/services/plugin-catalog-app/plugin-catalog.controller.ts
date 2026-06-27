import 'reflect-metadata';
import { Controller, Inject } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import type { PluginCatalogGrpcHandler } from '@collab/service-plugin-catalog/grpc';

@Controller()
export class PluginCatalogController {
  private readonly handler: PluginCatalogGrpcHandler;

  constructor(
    @Inject('PLUGIN_CATALOG_GRPC_HANDLER') handler: PluginCatalogGrpcHandler,
  ) {
    this.handler = handler;
  }

  @GrpcMethod('PluginCatalogService', 'GetSlotPluginMap')
  getSlotPluginMap(
    req: Parameters<PluginCatalogGrpcHandler['getSlotPluginMap']>[0],
  ) {
    return this.handler.getSlotPluginMap(req);
  }

  @GrpcMethod('PluginCatalogService', 'TransformDocumentOverview')
  transformDocumentOverview(
    req: Parameters<PluginCatalogGrpcHandler['transformDocumentOverview']>[0],
  ) {
    return this.handler.transformDocumentOverview(req);
  }

  @GrpcMethod('PluginCatalogService', 'GetPluginCatalog')
  getPluginCatalog(
    req: Parameters<PluginCatalogGrpcHandler['getPluginCatalog']>[0],
  ) {
    return this.handler.getPluginCatalog(req);
  }
}
