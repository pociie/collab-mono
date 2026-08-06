import { normalizeTrustedOrigins } from './trusted-origin.js';

export type AdminAuthMode = 'session' | 'dev-picker';

export interface SecurityHttpPolicyInput {
  readonly authMode: AdminAuthMode;
  readonly trustedOrigins: readonly string[];
  readonly secureCookies: boolean;
}

export class SecurityHttpPolicy {
  readonly authMode: AdminAuthMode;
  readonly trustedOrigins: readonly string[];
  readonly secureCookies: boolean;

  constructor(input: SecurityHttpPolicyInput) {
    this.authMode = input.authMode;
    this.trustedOrigins = normalizeTrustedOrigins(input.trustedOrigins);
    this.secureCookies = input.secureCookies;
  }
}
