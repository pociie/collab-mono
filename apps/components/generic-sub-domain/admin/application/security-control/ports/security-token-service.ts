export interface IssuedSecurityToken {
  readonly token: string;
  readonly digest: string;
}

export interface SecurityTokenService {
  issueOpaqueToken(): IssuedSecurityToken;
  digest(token: string): string;
  issueIdentifier(prefix: string): string;
}
