export type ReportMembershipRole = 'owner' | 'member' | 'observer';

export type ReportMembership = {
  readonly teamId: string;
  readonly role: ReportMembershipRole;
};

export type ReportSubject = {
  readonly principalId: string;
  readonly memberships: readonly ReportMembership[];
};

export type ReportAuthorizationAction = 'read' | 'write';

export type ReportAuthorizationDecision =
  | {
      readonly allowed: true;
      readonly principalId: string;
      readonly membership: ReportMembership;
    }
  | { readonly allowed: false; readonly reason: 'forbidden' | 'not-found' };

export function authorizeReportResource(
  subject: ReportSubject,
  teamId: string,
  action: ReportAuthorizationAction,
): ReportAuthorizationDecision {
  if (!safeIdentifier(teamId)) return { allowed: false, reason: 'not-found' };
  const membership = subject.memberships.find(candidate => candidate.teamId === teamId);
  if (!membership) return { allowed: false, reason: 'not-found' };
  if (action === 'write' && membership.role === 'observer') {
    return { allowed: false, reason: 'forbidden' };
  }
  return { allowed: true, principalId: subject.principalId, membership };
}

function safeIdentifier(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 200 &&
    ![...value].some(character => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    })
  );
}
