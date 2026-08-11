import type { Provider } from '@nestjs/common';
import { runtimeContextDiscoveryUseCases } from '@collab/feature-agent-runtime/composition';
import {
  AgentRuntimeContextDisclosureShadowObserver,
  type RuntimeContextDisclosurePlannerFactory,
} from '../adapters/outbound/runtime/agent-runtime-context-disclosure-shadow-observer.js';
import type { RuntimeContextDisclosureShadowObserver } from '../application/ports/outbound/runtime/runtime-context-disclosure-shadow-observer.js';
import type { RuntimeContextDisclosureStructuredOutput } from '../application/ports/outbound/runtime/runtime-context-disclosure-shadow-observer.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import { RUNTIME_CONTEXT_DISCLOSURE_SHADOW_OBSERVER } from './chat-gateway.tokens.js';

export function runtimeContextDisclosureShadowEnabled(
  env: Readonly<Record<string, string | undefined>>,
): boolean {
  const value = env.COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW?.trim().toLowerCase();
  return value === '1' || value === 'true';
}

const plannerFactory: RuntimeContextDisclosurePlannerFactory = {
  create(generateStructuredOutput: RuntimeContextDisclosureStructuredOutput) {
    return runtimeContextDiscoveryUseCases({
      structuredModelClient: {
        generateStructured: input => generateStructuredOutput.conduct(input),
      },
    }).planRuntimeContextDisclosure;
  },
};

export const RUNTIME_CONTEXT_DISCLOSURE_SHADOW_PROVIDERS: Provider[] = [
  {
    provide: RUNTIME_CONTEXT_DISCLOSURE_SHADOW_OBSERVER,
    useFactory: (runs: RunRegistryService): RuntimeContextDisclosureShadowObserver =>
      new AgentRuntimeContextDisclosureShadowObserver({
        enabled: runtimeContextDisclosureShadowEnabled(process.env),
        runs,
        plannerFactory,
      }),
    inject: [RunRegistryService],
  },
];
