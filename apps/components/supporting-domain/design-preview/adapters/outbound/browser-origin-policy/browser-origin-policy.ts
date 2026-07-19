import type { PreviewOriginPolicyPort } from '../../../application/ports/outbound/preview-origin-policy-port.js';

export function createBrowserOriginPolicy(allowedOrigins: string[]): PreviewOriginPolicyPort {
  return {
    allows(origin) {
      if (allowedOrigins.includes('*')) return true;
      return allowedOrigins.includes(origin);
    },
  };
}
