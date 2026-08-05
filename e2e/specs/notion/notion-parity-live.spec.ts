import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { Client } from '@notionhq/client';
import {
  authorizeTeamScope,
  canManageStorage,
  type RequestAuthority,
} from '../../../apps/components/generic-sub-domain/admin/application/security-control/request-authority.js';
import type {
  ProvisionTeamDirectoryInput,
  TeamDirectoryProvisioningResource,
  TeamDirectoryProvisioningResourceBinding,
} from '../../../apps/components/core-domain/team-collaboration/application/ports/inbound/team-directory-provisioning.js';
import type { TeamInvitationRedemptionClaim } from '../../../apps/components/core-domain/team-collaboration/application/ports/inbound/team-invitation-security.js';
import type { TeamNotionPersistedResourceBinding } from '../../../apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-directory-provisioner.adapter.js';
import {
  createTeamDirectoryProvisioningComposition,
  createTeamNotionDirectoryProvisioner,
} from '../../../apps/components/core-domain/team-collaboration/composition/team/team-directory-provisioning-composition.js';
import { createTeamNotionInvitationMembershipFromCredential } from '../../../apps/components/core-domain/team-collaboration/composition/team/team-invitation-redemption-membership-composition.js';
import type { ProvisionWorkspaceStorageInput } from '../../../apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.js';
import { createProvisionWorkspaceStorageUseCase } from '../../../apps/components/core-domain/workspace/application/use-cases/provision-workspace-storage-use-case.js';
import { WorkspaceNotionStorageProvisioner } from '../../../apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion-provisioner.adapter.js';
import {
  assertNotionLiveEvidenceIsRedacted,
  createNotionLiveScenarioIdentity,
  NOTION_LIVE_PROFILE_ENV,
  notionLiveProfileEnabled,
  withConfirmedNotionLiveProfile,
  type ConfirmedNotionLiveProfile,
  type NotionLiveScenarioIdentity,
} from '../../lib/notion/notion-live-profile.js';

const resources: readonly TeamDirectoryProvisioningResource[] = [
  'teams',
  'users',
  'memberships',
  'projects',
  'work-areas',
];
const describeLive = notionLiveProfileEnabled(process.env) ? describe.sequential : describe.skip;

describeLive(
  `Notion Phase 8 serial parity profile (set ${NOTION_LIVE_PROFILE_ENV.optIn}=1 with every confirmation gate)`,
  () => {
    it('[P0] runs bootstrap, invitation, restart, and provider-neutral authorization below one confirmed parent', async () => {
      await withConfirmedNotionLiveProfile(process.env, async profile => {
        await runLiveParityScenarios(profile);
      });
    }, 600_000);
  },
);

async function runLiveParityScenarios(profile: ConfirmedNotionLiveProfile): Promise<void> {
  const identity = createNotionLiveScenarioIdentity(profile.runId);
  const persisted = new Map<
    TeamDirectoryProvisioningResource,
    TeamNotionPersistedResourceBinding
  >();
  const teamInput = createTeamInput(profile, identity);
  const workspaceInput = createWorkspaceInput(identity);

  // Bootstrap: storage resources first, Workspace second, directory rows last.
  const initialTeam = createTeamProvisioning(profile, identity, persisted);
  const teamStorageCreated = await initialTeam.conduct(teamInput);
  requireSuccess(teamStorageCreated, 'bootstrap-team-storage');
  expect(teamStorageCreated.receipt.scope).toBe('storage');
  expect(teamStorageCreated.receipt.entities).toEqual([]);
  expect(persisted.size).toBe(5);

  const initialWorkspace = createWorkspaceProvisioning(profile, identity);
  const workspaceCreated = await initialWorkspace.conduct(workspaceInput);
  requireSuccess(workspaceCreated, 'bootstrap-workspace');

  const teamDirectoryCreated = await initialTeam.conduct(
    createTeamInput(profile, identity, 'directory', exactBindings(persisted)),
  );
  requireSuccess(teamDirectoryCreated, 'bootstrap-team-directory');
  expect(teamDirectoryCreated.receipt.entities).toHaveLength(6);

  // Invitation: immutable claim intent creates or exact-matches one user and membership.
  const claim = createInvitationClaim(identity);
  const initialInvitation = createInvitationMembership(profile, persisted);
  const invitationCreated = await initialInvitation.conduct({ claim });
  requireSuccess(invitationCreated, 'invitation-membership');

  // Restart: fresh instances reuse the exact persisted Team bindings and parent.
  const restartedTeam = createTeamProvisioning(profile, identity, persisted);
  const teamStorageRestart = await restartedTeam.conduct(teamInput);
  const teamDirectoryRestart = await restartedTeam.conduct(
    createTeamInput(profile, identity, 'directory', exactBindings(persisted)),
  );
  const restartedWorkspace = createWorkspaceProvisioning(profile, identity);
  const workspaceRestart = await restartedWorkspace.conduct(workspaceInput);
  const restartedInvitation = createInvitationMembership(profile, persisted);
  const invitationRestart = await restartedInvitation.conduct({ claim });

  requireSuccess(teamStorageRestart, 'restart-team-storage');
  requireSuccess(teamDirectoryRestart, 'restart-team-directory');
  requireSuccess(workspaceRestart, 'restart-workspace');
  requireSuccess(invitationRestart, 'restart-invitation');
  expect(teamStorageRestart.receipt.disposition).toBe('matched');
  expect(teamDirectoryRestart.receipt.disposition).toBe('matched');
  expect(workspaceRestart.receipt.disposition).toBe('matched');
  expect(invitationRestart.receipt).toMatchObject({ user: 'matched', membership: 'matched' });
  expect(teamStorageRestart.receipt.receiptId).toBe(teamStorageCreated.receipt.receiptId);
  expect(teamDirectoryRestart.receipt.receiptId).toBe(teamDirectoryCreated.receipt.receiptId);
  expect(workspaceRestart.receipt.resourceFingerprint).toBe(
    workspaceCreated.receipt.resourceFingerprint,
  );
  expect(workspaceRestart.receipt.schemaRevision).toBe(workspaceCreated.receipt.schemaRevision);
  expect(workspaceRestart.receipt.projectionRevision).toBe(
    workspaceCreated.receipt.projectionRevision,
  );
  expect(invitationRestart.receipt.receiptId).toBe(invitationCreated.receipt.receiptId);

  // Authorization: provider IDs and credentials are inert context, never authority.
  const storageAdministrator = browserAuthority(identity, ['storage:manage'], profile.parentId);
  const ownerWithoutStoragePermission = browserAuthority(identity, [], profile.parentId);
  const outsideMember = browserAuthority(
    { ...identity, teamId: `outside-${profile.runId}` },
    [],
    profile.parentId,
  );
  expect(canManageStorage(storageAdministrator)).toBe(true);
  expect(canManageStorage(ownerWithoutStoragePermission)).toBe(false);
  expect(
    authorizeTeamScope(ownerWithoutStoragePermission, identity.teamId, 'owner', 'team:write'),
  ).toMatchObject({ allowed: true, principalId: identity.ownerUserId });
  expect(authorizeTeamScope(outsideMember, identity.teamId, 'read', 'team:read')).toEqual({
    allowed: false,
    reason: 'not-found',
  });

  assertNotionLiveEvidenceIsRedacted(
    {
      teamStorageCreated,
      workspaceCreated,
      teamDirectoryCreated,
      invitationCreated,
      teamStorageRestart,
      teamDirectoryRestart,
      workspaceRestart,
      invitationRestart,
    },
    profile,
  );
}

function createTeamProvisioning(
  profile: ConfirmedNotionLiveProfile,
  identity: NotionLiveScenarioIdentity,
  persisted: Map<TeamDirectoryProvisioningResource, TeamNotionPersistedResourceBinding>,
) {
  return createTeamDirectoryProvisioningComposition({
    provisioner: createTeamNotionDirectoryProvisioner({
      async resolveCredential(credentialHandleId) {
        return credentialHandleId === identity.credentialHandleId ? profile.token : undefined;
      },
      async persistResourceBinding(binding) {
        if (binding.parentId !== profile.parentId) {
          throw new Error('Notion live binding escaped the confirmed parent');
        }
        persisted.set(binding.binding.resource, binding);
      },
    }),
    receiptDigester: {
      digest(value) {
        return createHash('sha256').update(value, 'utf8').digest('base64url');
      },
    },
  });
}

function createWorkspaceProvisioning(
  profile: ConfirmedNotionLiveProfile,
  identity: NotionLiveScenarioIdentity,
) {
  return createProvisionWorkspaceStorageUseCase({
    provisioner: new WorkspaceNotionStorageProvisioner({
      async resolveCredential(credentialHandleId) {
        return credentialHandleId === identity.credentialHandleId ? profile.token : undefined;
      },
      readConfiguredResourceId() {
        return profile.parentId;
      },
    }),
    receiptDigester: {
      digest(value) {
        return createHash('sha256').update(value, 'utf8').digest('base64url');
      },
    },
  });
}

function createInvitationMembership(
  profile: ConfirmedNotionLiveProfile,
  persisted: Map<TeamDirectoryProvisioningResource, TeamNotionPersistedResourceBinding>,
) {
  return createTeamNotionInvitationMembershipFromCredential({
    credential: profile.token,
    loadResourceBindings: async () => [...persisted.values()],
    createClient: credential => new Client({ auth: credential, notionVersion: '2025-09-03' }),
  });
}

function createTeamInput(
  profile: ConfirmedNotionLiveProfile,
  identity: NotionLiveScenarioIdentity,
  scope: 'storage' | 'directory' = 'storage',
  bindings?: readonly TeamDirectoryProvisioningResourceBinding[],
): ProvisionTeamDirectoryInput {
  return {
    operationId: identity.operationId,
    configurationRevision: 1,
    provider: 'notion',
    scope,
    credentialHandleId: identity.credentialHandleId,
    selection:
      scope === 'storage'
        ? { parentId: profile.parentId, mode: 'provision-new' }
        : { parentId: profile.parentId, mode: 'use-existing', bindings },
    user: { userId: identity.ownerUserId, displayName: `Phase 8 Owner ${profile.runId}` },
    team: {
      teamId: identity.teamId,
      name: `Phase 8 Team ${profile.runId}`,
      handle: `P8-${profile.runId}`,
      color: '#2563EB',
      language: 'English',
      status: 'active',
    },
    membership: {
      teamId: identity.teamId,
      userId: identity.ownerUserId,
      role: 'owner',
      enrolledAt: new Date('2026-08-05T00:00:00.000Z'),
    },
    project: {
      projectId: identity.projectId,
      teamId: identity.teamId,
      name: `Phase 8 Project ${profile.runId}`,
      description: 'Disposable Notion parity run',
      color: '#7C3AED',
      status: 'active',
      activeWorkAreaIds: identity.workAreaIds,
    },
    workAreas: [
      { workAreaId: 'engineering', label: 'Engineering', color: '#2563EB', order: 1 },
      { workAreaId: 'review', label: 'Review', color: '#7C3AED', order: 2 },
    ],
  };
}

function createWorkspaceInput(
  identity: NotionLiveScenarioIdentity,
): ProvisionWorkspaceStorageInput {
  return {
    operationId: identity.operationId,
    configurationRevision: 1,
    provider: 'notion',
    teamId: identity.teamId,
    projectId: identity.projectId,
    workAreaIds: identity.workAreaIds,
    credentialHandleId: identity.credentialHandleId,
  };
}

function createInvitationClaim(
  identity: NotionLiveScenarioIdentity,
): TeamInvitationRedemptionClaim {
  return {
    redemptionId: identity.redemptionId,
    inviteId: identity.invitationId,
    teamId: identity.teamId,
    prospectiveUserId: identity.invitedUserId,
    displayName: `Phase 8 Invitee ${identity.invitedUserId}`,
    role: 'member',
    title: 'Phase 8 member',
    claimedAt: '2026-08-05T00:05:00.000Z',
  };
}

function exactBindings(
  persisted: Map<TeamDirectoryProvisioningResource, TeamNotionPersistedResourceBinding>,
): TeamDirectoryProvisioningResourceBinding[] {
  return resources.map(resource => {
    const persistedBinding = persisted.get(resource);
    if (!persistedBinding) throw new Error('Notion live binding set is incomplete');
    return { ...persistedBinding.binding };
  });
}

function browserAuthority(
  identity: NotionLiveScenarioIdentity,
  systemPermissions: readonly 'storage:manage'[],
  inertNotionParentId: string,
): RequestAuthority {
  return {
    kind: 'browser',
    principalId: identity.ownerUserId,
    memberships: [
      {
        teamId: identity.teamId,
        role: 'owner',
        projectIds: [identity.projectId],
      },
    ],
    systemPermissions,
    inertNotionParentId,
  } as unknown as RequestAuthority;
}

function requireSuccess<T extends { readonly ok: boolean }>(
  result: T,
  stage: string,
): asserts result is T & { readonly ok: true; readonly receipt: Record<string, unknown> } {
  if (!result.ok) throw new Error(`Notion live scenario failed: ${stage}`);
}
