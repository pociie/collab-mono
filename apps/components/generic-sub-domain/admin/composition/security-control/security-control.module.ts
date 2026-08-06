import 'reflect-metadata';
import { type DynamicModule, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import { BootstrapController } from '../../adapters/inbound/http/bootstrap.controller.js';
import { AuthController } from '../../adapters/inbound/http/auth.controller.js';
import { InvitationAdministrationController } from '../../adapters/inbound/http/invitation-administration.controller.js';
import { InvitationRedemptionController } from '../../adapters/inbound/http/invitation-redemption.controller.js';
import { MemberAdministrationController } from '../../adapters/inbound/http/member-administration.controller.js';
import { SecurityHttpPolicy } from '../../adapters/inbound/http/security/security-http-policy.js';
import { RequestAuthorityHttpResolver } from '../../adapters/inbound/http/security/request-authority-http-resolver.js';
import { TeamProjectionReader } from '../../adapters/outbound/read-model/team-projection.reader.js';
import { NodeSecurityTokenService } from '../../adapters/outbound/secret-store/node-security-token-service.js';
import { AdminSecurityApplicationService } from '../../application/security-control/admin-security-application.service.js';
import { InvitationAdministrationService } from '../../application/security-control/invitation-administration.service.js';
import { InvitationRedemptionService } from '../../application/security-control/invitation-redemption.service.js';
import { MemberAdministrationService } from '../../application/security-control/member-administration.service.js';
import { BootstrapCoordinationService } from '../../application/security-control/bootstrap-coordination.service.js';
import { BootstrapProviderOrchestrationService } from '../../application/security-control/bootstrap-provider-orchestration.service.js';
import type {
  SecurityTeamRecord,
  TeamSecurityDirectory,
} from '../../application/security-control/ports/team-security-directory.js';
import { SecurityControlService } from '../../application/security-control/security-control.service.js';
import { StorageSecurityControlService } from '../../application/security-control/storage-security-control.service.js';
import { TeamReadModelModule } from '../team-read-model/team-read-model.module.js';
import type { AdminSecurityRuntimeOptions } from '../runtime/admin-security-runtime.options.js';
import {
  createAdminSecurityControlComposition,
  type AdminSecurityControlComposition,
} from './security-control.composition.js';

const ADMIN_SECURITY_COMPOSITION = Symbol('ADMIN_SECURITY_COMPOSITION');

class AdminSecurityCompositionCloser implements OnModuleDestroy {
  constructor(
    @Inject(ADMIN_SECURITY_COMPOSITION)
    private readonly composition: AdminSecurityControlComposition,
  ) {}

  onModuleDestroy(): void {
    this.composition.close();
  }
}

@Module({})
export class SecurityControlModule {
  static forRoot(options: AdminSecurityRuntimeOptions): DynamicModule {
    const providers = [
      {
        provide: ADMIN_SECURITY_COMPOSITION,
        useFactory: (projection: TeamProjectionReader) =>
          createAdminSecurityControlComposition(options, teamSecurityDirectory(projection)),
        inject: [TeamProjectionReader],
      },
      {
        provide: NodeSecurityTokenService,
        useFactory: (composition: AdminSecurityControlComposition) => composition.tokenService,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: SecurityControlService,
        useFactory: (composition: AdminSecurityControlComposition) => composition.securityControl,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: BootstrapCoordinationService,
        useFactory: (composition: AdminSecurityControlComposition) =>
          composition.bootstrapCoordination,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: BootstrapProviderOrchestrationService,
        useFactory: (composition: AdminSecurityControlComposition) =>
          composition.bootstrapProviderOrchestration,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: AdminSecurityApplicationService,
        useFactory: (composition: AdminSecurityControlComposition) => composition.application,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: MemberAdministrationService,
        useFactory: (composition: AdminSecurityControlComposition) =>
          composition.memberAdministration,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: SecurityHttpPolicy,
        useFactory: (composition: AdminSecurityControlComposition) => composition.httpPolicy,
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      {
        provide: RequestAuthorityHttpResolver,
        useFactory: (composition: AdminSecurityControlComposition) =>
          new RequestAuthorityHttpResolver(
            composition.application,
            options.serviceIdentities ?? [],
          ),
        inject: [ADMIN_SECURITY_COMPOSITION],
      },
      ...(options.secretStore
        ? [
            {
              provide: StorageSecurityControlService,
              useFactory: (composition: AdminSecurityControlComposition) => {
                if (!composition.storageSecurityControl) {
                  throw new Error('Admin secret-store composition is unavailable');
                }
                return composition.storageSecurityControl;
              },
              inject: [ADMIN_SECURITY_COMPOSITION],
            },
          ]
        : []),
      ...(options.invitationSecurity
        ? [
            {
              provide: InvitationAdministrationService,
              useFactory: (composition: AdminSecurityControlComposition) => {
                if (!composition.invitationAdministration) {
                  throw new Error('Admin invitation composition is unavailable');
                }
                return composition.invitationAdministration;
              },
              inject: [ADMIN_SECURITY_COMPOSITION],
            },
          ]
        : []),
      ...(options.invitationSecurity && options.secretStore
        ? [
            {
              provide: InvitationRedemptionService,
              useFactory: (composition: AdminSecurityControlComposition) => {
                if (!composition.invitationRedemption) {
                  throw new Error('Admin invitation redemption composition is unavailable');
                }
                return composition.invitationRedemption;
              },
              inject: [ADMIN_SECURITY_COMPOSITION],
            },
          ]
        : []),
      AdminSecurityCompositionCloser,
    ];

    return {
      module: SecurityControlModule,
      imports: [TeamReadModelModule],
      controllers: [
        BootstrapController,
        AuthController,
        MemberAdministrationController,
        ...(options.invitationSecurity ? [InvitationAdministrationController] : []),
        ...(options.invitationSecurity && options.secretStore
          ? [InvitationRedemptionController]
          : []),
      ],
      providers,
      exports: [
        AdminSecurityApplicationService,
        MemberAdministrationService,
        SecurityControlService,
        BootstrapCoordinationService,
        BootstrapProviderOrchestrationService,
        SecurityHttpPolicy,
        RequestAuthorityHttpResolver,
        ...(options.invitationSecurity ? [InvitationAdministrationService] : []),
        ...(options.invitationSecurity && options.secretStore ? [InvitationRedemptionService] : []),
        ...(options.secretStore ? [StorageSecurityControlService] : []),
      ],
    };
  }
}

function teamSecurityDirectory(projection: TeamProjectionReader): TeamSecurityDirectory {
  return {
    async listTeams(): Promise<readonly SecurityTeamRecord[]> {
      await projection.ensureFresh();
      return projection.allTeams().map(team => ({
        teamId: team.id,
        projectIds: team.projects.map(project => project.id),
        memberships: team.members.map(member => ({
          principalId: member.userId,
          displayName: member.displayName,
          role: member.role,
        })),
      }));
    },
  };
}
