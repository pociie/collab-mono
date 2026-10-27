import 'reflect-metadata';
import { type DynamicModule, Module } from '@nestjs/common';
import { AdminSessionAuthorityReader } from '../../adapters/outbound/http-client/admin-session-authority.reader.js';
import { WorkspaceAuthorizationScopeProjection } from '../../adapters/outbound/read-model/workspace-authorization-scope.reader.js';
import { BoardAuthorizationService } from '../../adapters/inbound/http/security/board-authorization.service.js';
import {
  BoardHttpAuthorityResolver,
  BoardServiceIdentityVerifier,
} from '../../adapters/inbound/http/security/board-http-authority.js';
import { BoardTrustedOriginPolicy } from '../../adapters/inbound/http/security/trusted-origin.js';
import { WORKSPACE_AUTHORIZATION_SCOPE_READER } from '../../application/ports/outbound/workspace-authorization-scope-reader.js';
import { WorkspaceStorageModule } from '../workspace-storage/workspace-storage.module.js';
import type { BoardSecurityRuntimeOptions } from './board-security.options.js';

@Module({})
export class BoardSecurityModule {
  static forRoot(options: BoardSecurityRuntimeOptions): DynamicModule {
    return {
      module: BoardSecurityModule,
      imports: [WorkspaceStorageModule],
      providers: [
        {
          provide: BoardTrustedOriginPolicy,
          useFactory: () =>
            new BoardTrustedOriginPolicy(
              options.trustedOrigins,
              options.directDashboardStorageAccess,
            ),
        },
        {
          provide: AdminSessionAuthorityReader,
          useFactory: () => new AdminSessionAuthorityReader({ baseUrl: options.adminServiceUrl }),
        },
        {
          provide: BoardServiceIdentityVerifier,
          useFactory: () => new BoardServiceIdentityVerifier(options.serviceIdentities),
        },
        {
          provide: BoardHttpAuthorityResolver,
          useFactory: (
            sessions: AdminSessionAuthorityReader,
            services: BoardServiceIdentityVerifier,
          ) => new BoardHttpAuthorityResolver(sessions, services),
          inject: [AdminSessionAuthorityReader, BoardServiceIdentityVerifier],
        },
        WorkspaceAuthorizationScopeProjection,
        {
          provide: WORKSPACE_AUTHORIZATION_SCOPE_READER,
          useExisting: WorkspaceAuthorizationScopeProjection,
        },
        BoardAuthorizationService,
      ],
      exports: [BoardAuthorizationService, BoardHttpAuthorityResolver, BoardTrustedOriginPolicy],
    };
  }
}
