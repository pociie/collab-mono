import { z } from 'zod';
import {
  resolveReportingSecurityOptions,
  type ReportingSecurityOptions,
} from '../security/reporting-security.options.js';

const DEFAULT_HTTP_PORT = 3004;
const DEFAULT_GRPC_URL = '0.0.0.0:5001';
const DEFAULT_CONNECTION_TIMEOUT_MS = 5_000;
const DEFAULT_IDLE_TIMEOUT_MS = 10_000;

const runtimeEnvironmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  REPORT_HTTP_PORT: boundedInteger(1, 65_535, DEFAULT_HTTP_PORT),
  REPORT_GRPC_URL: z
    .string()
    .trim()
    .min(3)
    .max(300)
    .refine(isGrpcAddress)
    .default(DEFAULT_GRPC_URL),
  REPORTING_PERSISTENCE_DRIVER: z.enum(['memory', 'postgresql']),
  DATABASE_URL: z.string().trim().min(1).max(2_048).refine(isPostgresqlUrl).optional(),
  REPORTING_DATABASE_POOL_MAX: optionalBoundedInteger(1, 100),
  REPORTING_DATABASE_CONNECTION_TIMEOUT_MS: boundedInteger(
    100,
    60_000,
    DEFAULT_CONNECTION_TIMEOUT_MS,
  ),
  REPORTING_DATABASE_IDLE_TIMEOUT_MS: boundedInteger(1_000, 300_000, DEFAULT_IDLE_TIMEOUT_MS),
});

export type ReportingPersistenceOptions =
  | { readonly driver: 'memory' }
  | {
      readonly driver: 'postgresql';
      readonly database: {
        readonly url: string;
        readonly poolMax: number;
        readonly connectionTimeoutMillis: number;
        readonly idleTimeoutMillis: number;
      };
    };

export interface ReportingRuntimeOptions {
  readonly nodeEnvironment: 'development' | 'test' | 'production';
  readonly http: { readonly port: number };
  readonly grpc: { readonly url: string };
  readonly persistence: ReportingPersistenceOptions;
  readonly security: ReportingSecurityOptions;
}

export class ReportingRuntimeConfigurationError extends Error {
  constructor() {
    super('Reporting runtime configuration is invalid');
    this.name = 'ReportingRuntimeConfigurationError';
  }
}

export function resolveReportingRuntimeOptions(
  environment: Readonly<Record<string, unknown>> = process.env,
): ReportingRuntimeOptions {
  try {
    const parsed = runtimeEnvironmentSchema.parse(environment);
    const security = resolveReportingSecurityOptions(asStringEnvironment(environment));

    if (parsed.NODE_ENV === 'production' && parsed.REPORTING_PERSISTENCE_DRIVER === 'memory') {
      throw new ReportingRuntimeConfigurationError();
    }

    const persistence: ReportingPersistenceOptions =
      parsed.REPORTING_PERSISTENCE_DRIVER === 'memory'
        ? { driver: 'memory' }
        : {
            driver: 'postgresql',
            database: {
              url: requireValue(parsed.DATABASE_URL),
              poolMax: requireValue(parsed.REPORTING_DATABASE_POOL_MAX),
              connectionTimeoutMillis: parsed.REPORTING_DATABASE_CONNECTION_TIMEOUT_MS,
              idleTimeoutMillis: parsed.REPORTING_DATABASE_IDLE_TIMEOUT_MS,
            },
          };

    return {
      nodeEnvironment: parsed.NODE_ENV,
      http: { port: parsed.REPORT_HTTP_PORT },
      grpc: { url: parsed.REPORT_GRPC_URL },
      persistence,
      security,
    };
  } catch {
    throw new ReportingRuntimeConfigurationError();
  }
}

function boundedInteger(minimum: number, maximum: number, defaultValue: number) {
  return z.preprocess(
    value => (value === undefined ? defaultValue : value),
    z.coerce.number().int().min(minimum).max(maximum),
  );
}

function optionalBoundedInteger(minimum: number, maximum: number) {
  return z.preprocess(
    value => (value === undefined ? undefined : value),
    z.coerce.number().int().min(minimum).max(maximum).optional(),
  );
}

function isGrpcAddress(value: string): boolean {
  const match =
    /^(?:\[[0-9A-Fa-f:.]+\]|[A-Za-z0-9](?:[A-Za-z0-9._-]{0,252}[A-Za-z0-9])?):(\d{1,5})$/.exec(
      value,
    );
  if (!match) return false;
  const port = Number(match[1]);
  return Number.isInteger(port) && port >= 1 && port <= 65_535;
}

function isPostgresqlUrl(value: string): boolean {
  if (/\s/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return (
      parsed.hostname.length > 0 &&
      (parsed.protocol === 'postgresql:' || parsed.protocol === 'postgres:')
    );
  } catch {
    return false;
  }
}

function asStringEnvironment(
  environment: Readonly<Record<string, unknown>>,
): Readonly<Record<string, string | undefined>> {
  return Object.fromEntries(
    Object.entries(environment).map(([key, value]) => [
      key,
      typeof value === 'string' ? value : undefined,
    ]),
  );
}

function requireValue<T>(value: T | undefined): T {
  if (value === undefined) throw new ReportingRuntimeConfigurationError();
  return value;
}
