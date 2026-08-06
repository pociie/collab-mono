import { describe, expect, it } from 'vitest';
import {
  ReportingSecurityConfigurationError,
  resolveReportingSecurityOptions,
} from '../composition/security/reporting-security.options.js';

const identity = JSON.stringify([{
  serviceId: 'report-rsc',
  token: 's'.repeat(48),
  capabilities: ['report:read'],
}]);

describe('Reporting security configuration', () => {
  it('parses exact origins, Admin origin, and bounded identities', () => {
    expect(resolveReportingSecurityOptions({
      COLLAB_TRUSTED_ORIGINS: 'https://collab.example,http://localhost:5173',
      TEAM_SERVICE_URL: 'https://admin.internal',
      COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity,
    })).toEqual({
      trustedOrigins: ['https://collab.example', 'http://localhost:5173'],
      adminOrigin: 'https://admin.internal',
      serviceIdentities: [{
        serviceId: 'report-rsc',
        token: 's'.repeat(48),
        capabilities: ['report:read'],
      }],
    });
  });

  it.each([
    {},
    { COLLAB_TRUSTED_ORIGINS: '*', TEAM_SERVICE_URL: 'https://admin.internal', COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity },
    { COLLAB_TRUSTED_ORIGINS: 'https://*', TEAM_SERVICE_URL: 'https://admin.internal', COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity },
    { COLLAB_TRUSTED_ORIGINS: 'https://*.example.com', TEAM_SERVICE_URL: 'https://admin.internal', COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity },
    { COLLAB_TRUSTED_ORIGINS: 'https://collab.example,https://collab.example/', TEAM_SERVICE_URL: 'https://admin.internal', COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity },
    { COLLAB_TRUSTED_ORIGINS: 'https://collab.example', TEAM_SERVICE_URL: 'https://admin.internal/path', COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity },
    { COLLAB_TRUSTED_ORIGINS: 'https://collab.example', TEAM_SERVICE_URL: 'https://admin.internal', COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: '[]' },
  ])('fails closed for invalid or incomplete configuration', environment => {
    expect(() => resolveReportingSecurityOptions(environment)).toThrow(
      ReportingSecurityConfigurationError,
    );
  });
});
