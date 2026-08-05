import type {
  EnsureClaimedTeamInvitationMembership,
  TeamInvitationMembershipPresenceFailure,
} from '../../ports/inbound/team-invitation-redemption-membership.js';
import type {
  TeamInvitationMembershipReceiptDigester,
  TeamInvitationMembershipWriter,
  TeamInvitationMembershipWriteResult,
} from '../../ports/outbound/team-invitation-membership-writer.js';

const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const RECEIPT_DIGEST_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
const MAX_DISPLAY_NAME_LENGTH = 256;
const MAX_TITLE_LENGTH = 256;

export interface EnsureClaimedTeamInvitationMembershipDependencies {
  readonly writer: TeamInvitationMembershipWriter;
  readonly receiptDigester: TeamInvitationMembershipReceiptDigester;
}

export function createEnsureClaimedTeamInvitationMembershipUseCase(
  dependencies: EnsureClaimedTeamInvitationMembershipDependencies,
): EnsureClaimedTeamInvitationMembership {
  return {
    async conduct(input) {
      const claim = input?.claim;
      if (!isValidClaim(claim)) return invalidInput();

      let outcome: TeamInvitationMembershipWriteResult;
      try {
        outcome = await dependencies.writer.ensurePresent({
          teamId: claim.teamId,
          prospectiveUserId: claim.prospectiveUserId,
          displayName: claim.displayName,
          role: claim.role,
          ...(claim.title === undefined ? {} : { title: claim.title }),
          enrolledAt: claim.claimedAt,
        });
      } catch {
        return internalFailure();
      }

      if (!isValidOutcome(outcome)) return internalFailure();
      if (!outcome.ok) {
        return {
          ok: false,
          failureCode: outcome.failureCode,
          retryable: outcome.retryable,
          reconciliationRequired: outcome.reconciliationRequired,
        };
      }

      let digest: string;
      try {
        digest = await dependencies.receiptDigester.digest(
          JSON.stringify([
            1,
            claim.inviteId,
            claim.redemptionId,
            claim.teamId,
            claim.prospectiveUserId,
            claim.displayName,
            claim.role,
            claim.title ?? null,
            claim.claimedAt,
          ]),
        );
      } catch {
        return internalFailure(true);
      }
      if (!RECEIPT_DIGEST_PATTERN.test(digest)) return internalFailure(true);

      return {
        ok: true,
        receipt: {
          version: 1,
          receiptId: `team-invitation-membership-v1-${digest}`,
          disposition: 'present',
          user: outcome.user,
          membership: outcome.membership,
        },
      };
    },
  };
}

function isValidClaim(
  claim: unknown,
): claim is NonNullable<Parameters<EnsureClaimedTeamInvitationMembership['conduct']>[0]['claim']> {
  if (!claim || typeof claim !== 'object') return false;
  const candidate = claim as Record<string, unknown>;
  if (
    !isIdentifier(candidate.redemptionId) ||
    !isIdentifier(candidate.inviteId) ||
    !isIdentifier(candidate.teamId) ||
    !isIdentifier(candidate.prospectiveUserId) ||
    typeof candidate.displayName !== 'string' ||
    candidate.displayName.trim() !== candidate.displayName ||
    candidate.displayName.length === 0 ||
    candidate.displayName.length > MAX_DISPLAY_NAME_LENGTH ||
    (candidate.role !== 'member' && candidate.role !== 'observer') ||
    typeof candidate.claimedAt !== 'string' ||
    !isExactIsoInstant(candidate.claimedAt)
  ) {
    return false;
  }
  return (
    candidate.title === undefined ||
    (typeof candidate.title === 'string' &&
      candidate.title.trim() === candidate.title &&
      candidate.title.length > 0 &&
      candidate.title.length <= MAX_TITLE_LENGTH)
  );
}

function isIdentifier(value: unknown): value is string {
  return typeof value === 'string' && IDENTIFIER_PATTERN.test(value);
}

function isExactIsoInstant(value: string): boolean {
  const parsed = new Date(value);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString() === value;
}

function isValidOutcome(outcome: unknown): outcome is TeamInvitationMembershipWriteResult {
  if (!outcome || typeof outcome !== 'object') return false;
  const candidate = outcome as Record<string, unknown>;
  if (candidate.ok === true) {
    return isPresenceOutcome(candidate.user) && isPresenceOutcome(candidate.membership);
  }
  if (candidate.ok !== false) return false;
  return (
    (candidate.failureCode === 'invalid-binding' ||
      candidate.failureCode === 'conflict' ||
      candidate.failureCode === 'unavailable' ||
      candidate.failureCode === 'unknown-create-outcome') &&
    typeof candidate.retryable === 'boolean' &&
    typeof candidate.reconciliationRequired === 'boolean'
  );
}

function isPresenceOutcome(value: unknown): boolean {
  return value === 'created' || value === 'matched' || value === 'reconciled';
}

function invalidInput(): TeamInvitationMembershipPresenceFailure {
  return {
    ok: false,
    failureCode: 'invalid-input',
    retryable: false,
    reconciliationRequired: false,
  };
}

function internalFailure(reconciliationRequired = false): TeamInvitationMembershipPresenceFailure {
  return {
    ok: false,
    failureCode: 'internal',
    retryable: false,
    reconciliationRequired,
  };
}
