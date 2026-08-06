import 'reflect-metadata';
import { Body, Controller, Headers, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import type { WorkspaceStorageProvisionResult } from '@collab/feature-workspace-model/inbound';
import {
  INTERNAL_WORKSPACE_PROVISIONING,
  type ProvisionInternalWorkspaceStorage,
} from '../../../application/ports/inbound/internal-workspace-provisioning.js';
import {
  INTERNAL_SERVICE_TOKEN_HEADER,
  InternalServiceIdentityVerifier,
} from './security/internal-service-identity.js';
import { safeBoardHttpException } from './security/safe-http-error.js';

@Controller('internal/workspace-storage')
export class InternalWorkspaceProvisioningController {
  constructor(
    @Inject(InternalServiceIdentityVerifier)
    private readonly identity: InternalServiceIdentityVerifier,
    @Inject(INTERNAL_WORKSPACE_PROVISIONING)
    private readonly provisioning: ProvisionInternalWorkspaceStorage,
  ) {}

  @Post('provision')
  @HttpCode(200)
  provision(
    @Headers(INTERNAL_SERVICE_TOKEN_HEADER)
    serviceToken: string | readonly string[] | undefined,
    @Body() body: unknown,
  ): Promise<WorkspaceStorageProvisionResult> {
    if (!this.identity.matches(serviceToken)) {
      throw safeBoardHttpException(HttpStatus.UNAUTHORIZED, 'internal-service.unauthorized');
    }
    return this.provisioning.provision(body);
  }
}
