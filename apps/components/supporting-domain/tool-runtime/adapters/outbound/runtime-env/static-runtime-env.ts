import type { RuntimeEnvPort } from '../../../application/ports/outbound/runtime-env-port.js';

export type RuntimeEnvRecord = Record<string, string | boolean | undefined>;

export function createStaticRuntimeEnv(values: RuntimeEnvRecord): RuntimeEnvPort {
  return {
    get(name) {
      const value = values[name];
      return typeof value === 'string' ? value : undefined;
    },
  };
}
