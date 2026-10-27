import {
  createNodeInvitationCodeSecurity,
  createTeamNotionInvitationMembershipFromCredential,
  createTeamNotionMemberAdministrationFromCredential,
  createTeamInvitationSecurityComposition,
  TEAM_NOTION_SCHEMA_CONTRACT_VERSION,
} from '@collab/feature-team-collaboration/composition';
import type {
  EnsureClaimedTeamInvitationMembership,
  TeamMemberAdministration,
  TeamInvitationSecurityLifecycle,
} from '@collab/feature-team-collaboration/inbound';
import { BootstrapCoordinationService } from '../../application/security-control/bootstrap-coordination.service.js';
import { BootstrapProviderOrchestrationService } from '../../application/security-control/bootstrap-provider-orchestration.service.js';
import type { BootstrapProviderOperations } from '../../application/security-control/ports/bootstrap-provider-operations.js';
import { AdminSecurityApplicationService } from '../../application/security-control/admin-security-application.service.js';
import { InvitationAdministrationService } from '../../application/security-control/invitation-administration.service.js';
import { FixedWindowInvitationRedemptionRateLimiter } from '../../application/security-control/invitation-redemption-rate-limiter.js';
import { InvitationRedemptionService } from '../../application/security-control/invitation-redemption.service.js';
import { InvitationSessionHandoffService } from '../../application/security-control/invitation-session-handoff.service.js';
import {
  MemberAdministrationService,
  type TeamMemberMutationLease,
} from '../../application/security-control/member-administration.service.js';
import type { TeamSecurityDirectory } from '../../application/security-control/ports/team-security-directory.js';
import { SecurityControlService } from '../../application/security-control/security-control.service.js';
import { StorageSecurityControlService } from '../../application/security-control/storage-security-control.service.js';
import { SqliteControlStore } from '../../adapters/outbound/control-store/sqlite-control-store.js';
import { ControlStoreInvitationSecurityAuditPublisher } from '../../adapters/outbound/control-store/control-store-invitation-security-audit.publisher.js';
import { SqliteInvitationSecurityRepository } from '../../adapters/outbound/control-store/sqlite-invitation-security-repository.js';
import { ServerBootstrapProviderOperations } from '../../adapters/outbound/bootstrap-provider/server-bootstrap-provider-operations.js';
import { EncryptedLocalSecretStore } from '../../adapters/outbound/secret-store/encrypted-local-secret-store.js';
import { NodeSecurityTokenService } from '../../adapters/outbound/secret-store/node-security-token-service.js';
import { SecurityHttpPolicy } from '../../adapters/inbound/http/security/security-http-policy.js';
import type { AdminSecurityRuntimeOptions } from '../runtime/admin-security-runtime.options.js';

export interface AdminSecurityControlComposition {
  readonly controlStore: SqliteControlStore;
  readonly tokenService: NodeSecurityTokenService;
  readonly securityControl: SecurityControlService;
  readonly bootstrapCoordination: BootstrapCoordinationService;
  readonly bootstrapProviderOrchestration: BootstrapProviderOrchestrationService;
  readonly storageSecurityControl?: StorageSecurityControlService;
  readonly invitationSecurity?: TeamInvitationSecurityLifecycle;
  readonly invitationAdministration?: InvitationAdministrationService;
  readonly invitationRedemption?: InvitationRedemptionService;
  readonly memberAdministration: MemberAdministrationService;
  readonly application: AdminSecurityApplicationService;
  readonly httpPolicy: SecurityHttpPolicy;
  close(): void;
}

export function createAdminSecurityControlComposition(
  options: AdminSecurityRuntimeOptions,
  teams: TeamSecurityDirectory,
  providers?: BootstrapProviderOperations,
): AdminSecurityControlComposition {
  const controlStore = new SqliteControlStore({ databasePath: options.databasePath });
  const tokenService = new NodeSecurityTokenService();
  const securityControl = new SecurityControlService(controlStore, tokenService, options.now);
  let secretStore: EncryptedLocalSecretStore | undefined;
  let invitationRepository: SqliteInvitationSecurityRepository | undefined;

  try {
    if (options.bootstrapToken) {
      securityControl.initializeBootstrapToken(options.bootstrapToken);
    }

    secretStore = options.secretStore
      ? EncryptedLocalSecretStore.fromEnvironment({
          databasePath: options.databasePath,
          activeKeyVersion: options.secretStore.activeKeyVersion,
          readableKeyVersions:
            options.secretStore.readableKeyVersions.length > 0
              ? options.secretStore.readableKeyVersions
              : [options.secretStore.activeKeyVersion],
          environment: options.secretStore.environment,
          ...(options.now ? { now: options.now } : {}),
        })
      : undefined;
    const bootstrapCoordination = new BootstrapCoordinationService(
      controlStore,
      tokenService,
      options.now,
      secretStore,
    );
    const storageSecurityControl = secretStore
      ? new StorageSecurityControlService(controlStore, secretStore, tokenService, options.now)
      : undefined;
    const bootstrapProviders =
      providers ??
      (storageSecurityControl
        ? new ServerBootstrapProviderOperations({
            controlStore,
            resolveCredential: secretId => storageSecurityControl.resolveCredential(secretId),
            issueIdentifier: prefix => tokenService.issueIdentifier(prefix),
            workspaceServiceUrl: options.workspaceServiceUrl ?? 'http://localhost:3002',
            ...(options.internalServiceToken
              ? { internalServiceToken: options.internalServiceToken }
              : {}),
            ...(options.now ? { now: options.now } : {}),
          })
        : unavailableBootstrapProviders);
    const bootstrapProviderOrchestration = new BootstrapProviderOrchestrationService(
      securityControl,
      bootstrapCoordination,
      bootstrapProviders,
    );
    const application = new AdminSecurityApplicationService(
      securityControl,
      bootstrapCoordination,
      controlStore,
      teams,
      options.setupSessionTtlMs,
      options.normalSessionTtlMs,
      options.authMode === 'dev-picker' ? 'dev-picker' : 'invitation',
      bootstrapProviderOrchestration,
      storageSecurityControl,
    );
    const httpPolicy = new SecurityHttpPolicy({
      authMode: options.authMode,
      trustedOrigins: options.trustedOrigins,
      secureCookies: options.secureCookies,
      directDashboardStorageAccess: options.directDashboardStorageAccess,
    });
    const invitationSecurity = options.invitationSecurity
      ? (() => {
          invitationRepository = new SqliteInvitationSecurityRepository({
            databasePath: options.databasePath,
          });
          return createTeamInvitationSecurityComposition({
            codes: createNodeInvitationCodeSecurity(options.invitationSecurity),
            records: invitationRepository,
            audit: new ControlStoreInvitationSecurityAuditPublisher({
              store: controlStore,
              issueEventId: () => tokenService.issueIdentifier('invitation-audit'),
            }),
          });
        })()
      : undefined;
    const membershipPresence =
      invitationSecurity && storageSecurityControl
        ? invitationMembershipPresence(controlStore, storageSecurityControl)
        : undefined;
    const invitationAdministration = invitationSecurity
      ? new InvitationAdministrationService(
          application,
          invitationSecurity,
          tokenService,
          options.now,
          membershipPresence,
        )
      : undefined;
    const invitationRedemption =
      invitationSecurity && membershipPresence && secretStore
        ? new InvitationRedemptionService(
            invitationSecurity,
            membershipPresence,
            application,
            new InvitationSessionHandoffService(
              controlStore,
              secretStore,
              tokenService,
              options.normalSessionTtlMs,
              options.now,
            ),
            new FixedWindowInvitationRedemptionRateLimiter({
              maximumAttempts: 10,
              windowMs: 60_000,
              maximumClients: 10_000,
            }),
            options.now,
          )
        : undefined;
    const memberAdministration = new MemberAdministrationService(
      application,
      securityControl,
      storageSecurityControl
        ? notionMemberAdministration(controlStore, storageSecurityControl)
        : unavailableMemberAdministration,
      teamMemberMutationLease(controlStore, tokenService, options.now),
    );

    return {
      controlStore,
      tokenService,
      securityControl,
      bootstrapCoordination,
      bootstrapProviderOrchestration,
      ...(storageSecurityControl ? { storageSecurityControl } : {}),
      ...(invitationSecurity ? { invitationSecurity } : {}),
      ...(invitationAdministration ? { invitationAdministration } : {}),
      ...(invitationRedemption ? { invitationRedemption } : {}),
      memberAdministration,
      application,
      httpPolicy,
      close() {
        invitationRepository?.close();
        secretStore?.close();
        controlStore.close();
      },
    };
  } catch (error) {
    invitationRepository?.close();
    secretStore?.close();
    controlStore.close();
    throw error;
  }
}

function teamMemberMutationLease(
  store: SqliteControlStore,
  tokens: NodeSecurityTokenService,
  now: (() => Date) | undefined,
): TeamMemberMutationLease {
  return {
    acquire(teamId) {
      const acquiredAt = (now?.() ?? new Date()).toISOString();
      const holderId = tokens.issueIdentifier('team-member-mutation');
      const expiresAt = new Date(Date.parse(acquiredAt) + 5 * 60_000).toISOString();
      const acquired = store.transaction(transaction =>
        transaction.claimTeamMemberMutationLease({
          teamId,
          holderId,
          acquiredAt,
          expiresAt,
        }),
      );
      if (!acquired) return undefined;
      return {
        release() {
          store.transaction(transaction =>
            transaction.releaseTeamMemberMutationLease(teamId, holderId),
          );
        },
      };
    },
  };
}

function notionMemberAdministration(
  store: SqliteControlStore,
  storage: StorageSecurityControlService,
): TeamMemberAdministration {
  const delegate = async <T>(
    operation: (administration: TeamMemberAdministration) => Promise<T>,
  ): Promise<T> => {
    const configuration = store.transaction(transaction => transaction.readStorageConfiguration());
    if (!configuration || configuration.provider !== 'notion') {
      throw new Error('Member administration provider is unavailable');
    }
    const bindings = store.transaction(transaction =>
      transaction.listBootstrapStorageBindings(configuration.revision),
    );
    if (
      bindings.length === 0 ||
      bindings.some(
        binding =>
          binding.provider !== 'notion' ||
          binding.schemaContractVersion !== TEAM_NOTION_SCHEMA_CONTRACT_VERSION,
      )
    ) {
      throw new Error('Member administration bindings are unavailable');
    }
    const credential = storage.resolveCredential(configuration.secretReference.secretId);
    if (!credential) throw new Error('Member administration credential is unavailable');
    const administration = createTeamNotionMemberAdministrationFromCredential({
      credential,
      loadResourceBindings: async () =>
        bindings.map(binding => ({
          operationId: binding.operationId,
          configurationRevision: binding.configurationRevision,
          provider: 'notion' as const,
          parentId: binding.parentId,
          binding: {
            resource: binding.resource,
            containerId: binding.containerId,
            collectionId: binding.collectionId,
          },
          schemaContractVersion: TEAM_NOTION_SCHEMA_CONTRACT_VERSION,
        })),
    });
    return operation(administration);
  };

  return {
    async list(input) {
      try {
        return await delegate(administration => administration.list(input));
      } catch {
        return { ok: false, failureCode: 'unavailable' };
      }
    },
    async changeRole(input) {
      try {
        return await delegate(administration => administration.changeRole(input));
      } catch {
        return { ok: false, failureCode: 'unavailable' };
      }
    },
    async remove(input) {
      try {
        return await delegate(administration => administration.remove(input));
      } catch {
        return { ok: false, failureCode: 'unavailable' };
      }
    },
  };
}

const unavailableMemberAdministration: TeamMemberAdministration = {
  async list() {
    return { ok: false, failureCode: 'unavailable' };
  },
  async changeRole() {
    return { ok: false, failureCode: 'unavailable' };
  },
  async remove() {
    return { ok: false, failureCode: 'unavailable' };
  },
};

const unavailableBootstrapProviders: BootstrapProviderOperations = {
  async testStorage() {
    return {
      ok: false,
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: false,
    };
  },
  async execute() {
    return {
      ok: false,
      failureCode: 'unavailable',
      retryable: true,
      reconciliationRequired: false,
    };
  },
};

function invitationMembershipPresence(
  store: SqliteControlStore,
  storage: StorageSecurityControlService,
): EnsureClaimedTeamInvitationMembership {
  return {
    async conduct(input) {
      const configuration = store.transaction(transaction =>
        transaction.readStorageConfiguration(),
      );
      if (!configuration || configuration.provider !== 'notion') {
        return unavailableMembership();
      }
      const bindings = store.transaction(transaction =>
        transaction.listBootstrapStorageBindings(configuration.revision),
      );
      if (
        bindings.length === 0 ||
        bindings.some(
          binding =>
            binding.provider !== 'notion' ||
            binding.schemaContractVersion !== TEAM_NOTION_SCHEMA_CONTRACT_VERSION,
        )
      ) {
        return {
          ok: false,
          failureCode: 'invalid-binding',
          retryable: false,
          reconciliationRequired: false,
        };
      }
      const credential = storage.resolveCredential(configuration.secretReference.secretId);
      if (!credential) return unavailableMembership();

      try {
        return await createTeamNotionInvitationMembershipFromCredential({
          credential,
          loadResourceBindings: async () =>
            bindings.map(binding => ({
              operationId: binding.operationId,
              configurationRevision: binding.configurationRevision,
              provider: 'notion' as const,
              parentId: binding.parentId,
              binding: {
                resource: binding.resource,
                containerId: binding.containerId,
                collectionId: binding.collectionId,
              },
              schemaContractVersion: TEAM_NOTION_SCHEMA_CONTRACT_VERSION,
            })),
        }).conduct(input);
      } catch {
        return unavailableMembership();
      }
    },
  };
}

function unavailableMembership() {
  return {
    ok: false as const,
    failureCode: 'unavailable' as const,
    retryable: true,
    reconciliationRequired: false,
  };
}
