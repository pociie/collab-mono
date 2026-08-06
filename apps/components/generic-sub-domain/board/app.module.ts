import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { WorkspaceController } from './adapters/inbound/http/workspace.controller.js';
import { AdminController } from './adapters/inbound/http/admin.controller.js';
import { InternalWorkspaceProvisioningController } from './adapters/inbound/http/internal-workspace-provisioning.controller.js';
import {
  INTERNAL_SERVICE_TOKEN_ENVIRONMENT_KEY,
  InternalServiceIdentityVerifier,
} from './adapters/inbound/http/security/internal-service-identity.js';
import { INTERNAL_WORKSPACE_PROVISIONING } from './application/ports/inbound/internal-workspace-provisioning.js';
import { WorkspaceRuntimeModule } from './composition/runtime/workspace-runtime.module.js';
import { InternalWorkspaceProvisioningService } from './composition/workspace-storage/internal-workspace-provisioning.service.js';
import { BoardSafeHttpExceptionFilter } from './adapters/inbound/http/security/safe-http-error.js';
import { BoardSecurityModule } from './composition/security/board-security.module.js';
import { resolveBoardSecurityRuntimeOptions } from './composition/security/board-security.options.js';

@Module({
  imports: [
    WorkspaceRuntimeModule.forRoot(),
    BoardSecurityModule.forRoot(resolveBoardSecurityRuntimeOptions()),
  ],
  controllers: [WorkspaceController, AdminController, InternalWorkspaceProvisioningController],
  providers: [
    {
      provide: InternalServiceIdentityVerifier,
      useFactory: () =>
        new InternalServiceIdentityVerifier(process.env[INTERNAL_SERVICE_TOKEN_ENVIRONMENT_KEY]),
    },
    {
      provide: INTERNAL_WORKSPACE_PROVISIONING,
      useFactory: () => new InternalWorkspaceProvisioningService(),
    },
    { provide: APP_FILTER, useClass: BoardSafeHttpExceptionFilter },
  ],
})
export class AppModule {}
