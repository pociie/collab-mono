export interface ProtectedInvitationCode {
  readonly codePrefix: string;
  readonly digest: string;
  readonly digestAlgorithm: 'hmac-sha256';
  readonly keyId: string;
}

export interface IssuedInvitationCode {
  readonly code: string;
  readonly protectedCode: ProtectedInvitationCode;
}

/**
 * Provider-neutral cryptographic collaboration. Implementations must issue at
 * least 256 bits of secret randomness and perform digest comparison in
 * constant time.
 */
export interface InvitationCodeSecurity {
  issueCode(): Promise<IssuedInvitationCode>;
  issueRedemptionId(): Promise<string>;
  readCodePrefix(candidate: string): string | undefined;
  matches(candidate: string, protectedCode: ProtectedInvitationCode | undefined): Promise<boolean>;
}
