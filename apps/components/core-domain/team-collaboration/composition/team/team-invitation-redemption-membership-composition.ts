import { createHash } from 'node:crypto';
import { Client } from '@notionhq/client';
import { TeamNotionInvitationMembershipWriter } from '../../adapters/outbound/notion/team-notion-invitation-membership.adapter.js';
import { TEAM_NOTION_API_VERSION } from '../../adapters/outbound/notion/notion-data-source.js';
import type { TeamNotionPersistedResourceBinding } from '../../adapters/outbound/notion/team-notion-directory-provisioner.adapter.js';
export { TEAM_NOTION_SCHEMA_CONTRACT_VERSION } from '../../adapters/outbound/notion/team-notion-directory-provisioner.adapter.js';
import type { EnsureClaimedTeamInvitationMembership } from '../../application/ports/inbound/team-invitation-redemption-membership.js';
import type { TeamMemberAdministration } from '../../application/ports/inbound/team-member-administration.js';
import type {
  TeamInvitationMembershipReceiptDigester,
  TeamInvitationMembershipWriter,
} from '../../application/ports/outbound/team-invitation-membership-writer.js';
import { createEnsureClaimedTeamInvitationMembershipUseCase } from '../../application/use-cases/invitation-redemption-membership/index.js';
import { createTeamMemberAdministrationUseCase } from '../../application/use-cases/team-membership/administer-team-members-use-case.js';

export type {
  ClaimedTeamInvitationMembershipIntent,
  TeamInvitationMembershipReceiptDigester,
  TeamInvitationMembershipWriteFailure,
  TeamInvitationMembershipWriteFailureCode,
  TeamInvitationMembershipWriteOutcome,
  TeamInvitationMembershipWriteResult,
  TeamInvitationMembershipWriteSuccess,
  TeamInvitationMembershipWriter,
} from '../../application/ports/outbound/team-invitation-membership-writer.js';

export interface TeamInvitationRedemptionMembershipCompositionOptions {
  readonly writer: TeamInvitationMembershipWriter;
  readonly receiptDigester: TeamInvitationMembershipReceiptDigester;
}

export function createTeamInvitationRedemptionMembershipComposition(
  options: TeamInvitationRedemptionMembershipCompositionOptions,
): EnsureClaimedTeamInvitationMembership {
  return createEnsureClaimedTeamInvitationMembershipUseCase(options);
}

export interface TeamNotionInvitationMembershipCompositionOptions {
  readonly notion: Client;
  loadResourceBindings(): Promise<readonly TeamNotionPersistedResourceBinding[]>;
  readonly receiptDigester?: TeamInvitationMembershipReceiptDigester;
}

/**
 * Wires a caller-owned Notion client and durable binding reader. Credential
 * resolution, HTTP orchestration, security completion, and sessions stay out.
 */
export function createTeamNotionInvitationMembershipComposition(
  options: TeamNotionInvitationMembershipCompositionOptions,
): EnsureClaimedTeamInvitationMembership {
  const writer = new TeamNotionInvitationMembershipWriter({
    notion: options.notion,
    loadResourceBindings: options.loadResourceBindings,
  });
  return createEnsureClaimedTeamInvitationMembershipUseCase({
    writer,
    receiptDigester: options.receiptDigester ?? nodeReceiptDigester,
  });
}

export interface TeamNotionInvitationMembershipCredentialCompositionOptions {
  readonly credential: string;
  loadResourceBindings(): Promise<readonly TeamNotionPersistedResourceBinding[]>;
  createClient?(credential: string): Client;
  readonly receiptDigester?: TeamInvitationMembershipReceiptDigester;
}

/**
 * Credential-lifetime boundary for Admin composition. The resolved credential
 * is used only to construct the version-pinned client and is never retained by
 * the returned use case or included in receipts and failures.
 */
export function createTeamNotionInvitationMembershipFromCredential(
  options: TeamNotionInvitationMembershipCredentialCompositionOptions,
): EnsureClaimedTeamInvitationMembership {
  if (!options.credential || options.credential.length > 2048) {
    throw new Error('Notion invitation membership credential is invalid');
  }
  const notion =
    options.createClient?.(options.credential) ??
    new Client({
      auth: options.credential,
      notionVersion: TEAM_NOTION_API_VERSION,
    });
  return createTeamNotionInvitationMembershipComposition({
    notion,
    loadResourceBindings: options.loadResourceBindings,
    ...(options.receiptDigester ? { receiptDigester: options.receiptDigester } : {}),
  });
}

export function createTeamNotionMemberAdministrationFromCredential(
  options: TeamNotionInvitationMembershipCredentialCompositionOptions,
): TeamMemberAdministration {
  if (!options.credential || options.credential.length > 2048) {
    throw new Error('Notion member administration credential is invalid');
  }
  const notion =
    options.createClient?.(options.credential) ??
    new Client({
      auth: options.credential,
      notionVersion: TEAM_NOTION_API_VERSION,
    });
  return createTeamMemberAdministrationUseCase(
    new TeamNotionInvitationMembershipWriter({
      notion,
      loadResourceBindings: options.loadResourceBindings,
    }),
  );
}

const nodeReceiptDigester: TeamInvitationMembershipReceiptDigester = {
  async digest(canonicalReceipt) {
    return createHash('sha256').update(canonicalReceipt, 'utf8').digest('base64url');
  },
};
