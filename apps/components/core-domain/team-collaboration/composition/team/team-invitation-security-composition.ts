import { NodeInvitationCodeSecurityAdapter } from '../../adapters/outbound/crypto/node-invitation-code-security.adapter.js';
import type { TeamInvitationSecurityLifecycle } from '../../application/ports/inbound/team-invitation-security.js';
import type { InvitationCodeSecurity } from '../../application/ports/outbound/invitation-code-security.js';
import type { InvitationSecurityAuditPublisher } from '../../application/ports/outbound/invitation-security-audit.js';
import type { InvitationSecurityRepository } from '../../application/ports/outbound/invitation-security-repository.js';
import { createTeamInvitationSecurityLifecycle } from '../../application/use-cases/invitation-security/index.js';

export type {
  InvitationCodeSecurity,
  IssuedInvitationCode,
  ProtectedInvitationCode,
} from '../../application/ports/outbound/invitation-code-security.js';
export type {
  InvitationSecurityAuditAction,
  InvitationSecurityAuditEvent,
  InvitationSecurityAuditPublisher,
  InvitationVerificationFailureCause,
} from '../../application/ports/outbound/invitation-security-audit.js';
export type {
  InvitationSecurityRecord,
  InvitationSecurityRepository,
} from '../../application/ports/outbound/invitation-security-repository.js';

export interface TeamInvitationSecurityCompositionOptions {
  readonly codes: InvitationCodeSecurity;
  readonly records: InvitationSecurityRepository;
  readonly audit: InvitationSecurityAuditPublisher;
}

export function createTeamInvitationSecurityComposition(
  options: TeamInvitationSecurityCompositionOptions,
): TeamInvitationSecurityLifecycle {
  return createTeamInvitationSecurityLifecycle(options);
}

export interface NodeInvitationCodeSecurityCompositionOptions {
  readonly keyId: string;
  readonly pepper: Uint8Array;
}

export function createNodeInvitationCodeSecurity(
  options: NodeInvitationCodeSecurityCompositionOptions,
): InvitationCodeSecurity {
  return new NodeInvitationCodeSecurityAdapter(options);
}
