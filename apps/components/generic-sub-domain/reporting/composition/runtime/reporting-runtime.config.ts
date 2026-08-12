import type { Provider } from '@nestjs/common';
import { ConfigModule, registerAs, type ConfigType } from '@nestjs/config';
import {
  resolveReportingRuntimeOptions,
  type ReportingRuntimeOptions,
} from './reporting-runtime.options.js';

export const REPORTING_RUNTIME_OPTIONS = Symbol('REPORTING_RUNTIME_OPTIONS');

export function validateReportingRuntimeEnvironment(
  environment: Record<string, unknown>,
): Record<string, unknown> {
  resolveReportingRuntimeOptions(environment);
  return environment;
}

export const reportingRuntimeConfiguration = registerAs('reportingRuntime', () =>
  resolveReportingRuntimeOptions(),
);

export type ReportingRuntimeConfiguration = ConfigType<typeof reportingRuntimeConfiguration>;

export function createReportingRuntimeConfigModule() {
  return ConfigModule.forRoot({
    cache: true,
    isGlobal: false,
    load: [reportingRuntimeConfiguration],
    validate: validateReportingRuntimeEnvironment,
  });
}

export const reportingRuntimeOptionsProvider = {
  provide: REPORTING_RUNTIME_OPTIONS,
  inject: [reportingRuntimeConfiguration.KEY],
  useFactory: (options: ReportingRuntimeConfiguration): ReportingRuntimeOptions => options,
} satisfies Provider;
