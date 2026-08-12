import { describe, expect, it } from 'vitest';
import {
  ReportingRuntimeConfigurationError,
  resolveReportingRuntimeOptions,
} from '../composition/runtime/reporting-runtime.options.js';

const identity = JSON.stringify([
  {
    serviceId: 'report-rsc',
    token: 's'.repeat(48),
    capabilities: ['report:read'],
  },
]);

const baseEnvironment = {
  NODE_ENV: 'test',
  COLLAB_TRUSTED_ORIGINS: 'https://collab.example',
  TEAM_SERVICE_URL: 'https://admin.internal',
  COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: identity,
} as const;

describe('Reporting runtime configuration', () => {
  it('normalizes HTTP, gRPC, security, and explicit memory configuration', () => {
    expect(
      resolveReportingRuntimeOptions({
        ...baseEnvironment,
        REPORTING_PERSISTENCE_DRIVER: 'memory',
      }),
    ).toEqual({
      nodeEnvironment: 'test',
      http: { port: 3004 },
      grpc: { url: '0.0.0.0:5001' },
      persistence: { driver: 'memory' },
      security: {
        trustedOrigins: ['https://collab.example'],
        adminOrigin: 'https://admin.internal',
        serviceIdentities: [
          {
            serviceId: 'report-rsc',
            token: 's'.repeat(48),
            capabilities: ['report:read'],
          },
        ],
      },
    });
  });

  it('requires and normalizes bounded PostgreSQL pool configuration', () => {
    expect(
      resolveReportingRuntimeOptions({
        ...baseEnvironment,
        REPORT_HTTP_PORT: '43004',
        REPORT_GRPC_URL: '[::1]:45001',
        REPORTING_PERSISTENCE_DRIVER: 'postgresql',
        DATABASE_URL: 'postgresql://reporting:secret@localhost:5432/reporting',
        REPORTING_DATABASE_POOL_MAX: '5',
        REPORTING_DATABASE_CONNECTION_TIMEOUT_MS: '2500',
        REPORTING_DATABASE_IDLE_TIMEOUT_MS: '30000',
      }),
    ).toMatchObject({
      http: { port: 43004 },
      grpc: { url: '[::1]:45001' },
      persistence: {
        driver: 'postgresql',
        database: {
          url: 'postgresql://reporting:secret@localhost:5432/reporting',
          poolMax: 5,
          connectionTimeoutMillis: 2500,
          idleTimeoutMillis: 30000,
        },
      },
    });
  });

  it.each([
    {},
    { REPORTING_PERSISTENCE_DRIVER: 'postgresql' },
    {
      REPORTING_PERSISTENCE_DRIVER: 'postgresql',
      DATABASE_URL: 'https://localhost/reporting',
      REPORTING_DATABASE_POOL_MAX: '5',
    },
    {
      REPORTING_PERSISTENCE_DRIVER: 'postgresql',
      DATABASE_URL: 'postgresql://localhost/reporting',
    },
    { REPORTING_PERSISTENCE_DRIVER: 'memory', NODE_ENV: 'production' },
    { REPORTING_PERSISTENCE_DRIVER: 'memory', REPORT_HTTP_PORT: '0' },
    { REPORTING_PERSISTENCE_DRIVER: 'memory', REPORT_GRPC_URL: 'http://localhost:5001' },
    {
      REPORTING_PERSISTENCE_DRIVER: 'postgresql',
      DATABASE_URL: 'postgresql://localhost/reporting',
      REPORTING_DATABASE_POOL_MAX: '101',
    },
    {
      REPORTING_PERSISTENCE_DRIVER: 'postgresql',
      DATABASE_URL: 'postgresql://localhost/reporting',
      REPORTING_DATABASE_POOL_MAX: '5',
      REPORTING_DATABASE_CONNECTION_TIMEOUT_MS: '99',
    },
    {
      REPORTING_PERSISTENCE_DRIVER: 'postgresql',
      DATABASE_URL: 'postgresql://localhost/reporting',
      REPORTING_DATABASE_POOL_MAX: '5',
      REPORTING_DATABASE_IDLE_TIMEOUT_MS: '300001',
    },
  ])('fails closed with a generic error for invalid runtime input', override => {
    expect(() => resolveReportingRuntimeOptions({ ...baseEnvironment, ...override })).toThrowError(
      new ReportingRuntimeConfigurationError(),
    );
  });

  it('does not include secret configuration values in validation errors', () => {
    const secret = 'postgresql://reporting:do-not-leak@localhost:5432/reporting';

    try {
      resolveReportingRuntimeOptions({
        ...baseEnvironment,
        REPORTING_PERSISTENCE_DRIVER: 'postgresql',
        DATABASE_URL: secret,
        REPORTING_DATABASE_POOL_MAX: 'not-an-integer',
      });
      throw new Error('Expected invalid configuration to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(ReportingRuntimeConfigurationError);
      expect(String(error)).not.toContain(secret);
      expect(String(error)).not.toContain('do-not-leak');
    }
  });
});
