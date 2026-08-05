import type { Provider } from '@nestjs/common';
import { isAbsolute, relative, resolve } from 'node:path';
import { InMemoryPromptRunGateEvaluationRecorderService } from '../adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.js';
import {
  PROMPT_RUN_GATE_EVALUATION_RECORDER,
  type PromptRunGateScopeEvidence,
} from '../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';
import type { RuntimeExecutionPreparationInput } from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import {
  GatewayGateEnforcementConfigurationAdapter,
  type GatewayGateClock,
  type GatewayGateConfigurationEnvironment,
  type ValidatedGatewayGateConfiguration,
} from './gate-enforcement-configuration.js';

export const GATE_CONFIGURATION_ENVIRONMENT = Symbol('GATE_CONFIGURATION_ENVIRONMENT');
export const GATE_CONFIGURATION_CLOCK = Symbol('GATE_CONFIGURATION_CLOCK');
export const GATE_ENFORCEMENT_CONFIGURATION = Symbol('GATE_ENFORCEMENT_CONFIGURATION');
export const GATE_ENFORCEMENT_POSTURE_MAPPER = Symbol('GATE_ENFORCEMENT_POSTURE_MAPPER');

type RuntimePosture = NonNullable<
  NonNullable<RuntimeExecutionPreparationInput['runtimeAccess']>['posture']
>;

export interface GatewayGatePostureMapping {
  readonly scope: PromptRunGateScopeEvidence;
  readonly conversationPosture: { readonly mode: 'enforced' | 'development_open' };
  readonly runtimePosture: RuntimePosture;
}

export interface GatewayGatePostureMapper {
  map(input: {
    readonly ownerModule: 'conversation' | 'agent-runtime';
    readonly requestRefId: string;
    readonly workspaceRoot?: string;
  }): GatewayGatePostureMapping;
}

export function createGatewayGatePostureMapper(
  configuration: ValidatedGatewayGateConfiguration,
  clock: GatewayGateClock,
): GatewayGatePostureMapper {
  return Object.freeze({
    map(input: {
      readonly ownerModule: 'conversation' | 'agent-runtime';
      readonly requestRefId: string;
      readonly workspaceRoot?: string;
    }) {
      const observedAt = clock().getTime();
      if (!Number.isFinite(observedAt)) throw new Error('gateway gate clock invalid');
      const mapping = requestMapping(configuration, input, observedAt);
      const conversationPosture = Object.freeze({ mode: mapping.effectiveMode });
      const runtimePosture: RuntimePosture =
        mapping.effectiveMode === 'development_open' &&
        configuration.requestedMode === 'development_open'
          ? Object.freeze({
              mode: 'development_open',
              environment: configuration.environment,
              activation: Object.freeze({
                campaignId: configuration.campaign.campaignId,
                actor: configuration.campaign.owner,
                reason: configuration.campaign.reason,
                scopeRefs: Object.freeze([...mapping.matchedScopeRefs]),
                approvedWorkspaceRoots: Object.freeze([mapping.workspaceRoot]),
                activatedAt: configuration.resolvedAt,
                expiresAt: configuration.expiresAt,
                rollbackRef: configuration.campaign.rollbackPath,
              }),
            })
          : Object.freeze({
              mode: 'enforced',
              environment: configuration.environment,
            });
      return Object.freeze({
        scope: mapping.scope,
        conversationPosture,
        runtimePosture,
      });
    },
  });
}

export const GATE_ENFORCEMENT_PROVIDERS: Provider[] = [
  {
    provide: GATE_CONFIGURATION_ENVIRONMENT,
    useFactory: (): GatewayGateConfigurationEnvironment => process.env,
  },
  {
    provide: GATE_CONFIGURATION_CLOCK,
    useFactory: (): GatewayGateClock => () => new Date(),
  },
  {
    provide: GATE_ENFORCEMENT_CONFIGURATION,
    useFactory: (
      environment: GatewayGateConfigurationEnvironment,
      clock: GatewayGateClock,
    ): ValidatedGatewayGateConfiguration =>
      new GatewayGateEnforcementConfigurationAdapter(environment, clock).resolve(),
    inject: [GATE_CONFIGURATION_ENVIRONMENT, GATE_CONFIGURATION_CLOCK],
  },
  {
    provide: GATE_ENFORCEMENT_POSTURE_MAPPER,
    useFactory: (
      configuration: ValidatedGatewayGateConfiguration,
      clock: GatewayGateClock,
    ): GatewayGatePostureMapper => createGatewayGatePostureMapper(configuration, clock),
    inject: [GATE_ENFORCEMENT_CONFIGURATION, GATE_CONFIGURATION_CLOCK],
  },
  {
    provide: PROMPT_RUN_GATE_EVALUATION_RECORDER,
    useFactory: (): InMemoryPromptRunGateEvaluationRecorderService =>
      new InMemoryPromptRunGateEvaluationRecorderService(),
  },
];

function requestMapping(
  configuration: ValidatedGatewayGateConfiguration,
  input: {
    readonly ownerModule: 'conversation' | 'agent-runtime';
    readonly requestRefId: string;
    readonly workspaceRoot?: string;
  },
  observedAt: number,
): {
  readonly effectiveMode: 'enforced' | 'development_open';
  readonly matchedScopeRefs: readonly string[];
  readonly workspaceRoot: string;
  readonly scope: PromptRunGateScopeEvidence;
} {
  if (configuration.requestedMode === 'enforced') {
    return enforcedMapping(input, observedAt, 'not_configured', ['gate_posture_enforced']);
  }

  const campaign = configuration.campaign;
  if (observedAt >= configuration.expiresAt) {
    return enforcedMapping(
      input,
      observedAt,
      'expired',
      ['gate_campaign_expired'],
      campaign.campaignId,
    );
  }
  if (!campaign.allowedModules.includes(input.ownerModule)) {
    return enforcedMapping(
      input,
      observedAt,
      'missed',
      ['gate_module_scope_miss'],
      campaign.campaignId,
    );
  }
  if (
    !campaign.allowedCapabilities.includes('route-runtime-posture') ||
    campaign.deniedCapabilities.includes('route-runtime-posture')
  ) {
    return enforcedMapping(
      input,
      observedAt,
      'missed',
      ['gate_capability_scope_miss'],
      campaign.campaignId,
    );
  }
  if (!input.workspaceRoot) {
    return enforcedMapping(
      input,
      observedAt,
      'missed',
      ['gate_workspace_root_missing'],
      campaign.campaignId,
    );
  }

  const workspaceRoot = resolve(input.workspaceRoot);
  if (!campaign.allowedPathPrefixes.some(prefix => isInside(prefix, workspaceRoot))) {
    return enforcedMapping(
      input,
      observedAt,
      'missed',
      ['gate_workspace_path_miss'],
      campaign.campaignId,
    );
  }
  const requestScope = `request:${input.requestRefId}`;
  const workspaceScope = `workspace:${workspaceRoot}`;
  const matchedScopeRefs = campaign.activationScopes.filter(
    scope => scope === requestScope || scope === workspaceScope,
  );
  if (matchedScopeRefs.length === 0) {
    return enforcedMapping(
      input,
      observedAt,
      'missed',
      ['gate_activation_scope_miss'],
      campaign.campaignId,
    );
  }

  return {
    effectiveMode: 'development_open',
    matchedScopeRefs: Object.freeze([...matchedScopeRefs]),
    workspaceRoot,
    scope: Object.freeze({
      requestRefId: input.requestRefId,
      requestedMode: 'development_open',
      effectiveMode: 'development_open',
      campaignId: campaign.campaignId,
      scopeStatus: 'matched',
      reasons: Object.freeze(['gate_campaign_scope_matched']),
      observedAt,
    }),
  };
}

function enforcedMapping(
  input: { readonly requestRefId: string },
  observedAt: number,
  scopeStatus: PromptRunGateScopeEvidence['scopeStatus'],
  reasons: readonly string[],
  campaignId?: string,
): {
  readonly effectiveMode: 'enforced';
  readonly matchedScopeRefs: readonly string[];
  readonly workspaceRoot: string;
  readonly scope: PromptRunGateScopeEvidence;
} {
  return {
    effectiveMode: 'enforced',
    matchedScopeRefs: Object.freeze([]),
    workspaceRoot: '',
    scope: Object.freeze({
      requestRefId: input.requestRefId,
      requestedMode: campaignId === undefined ? 'enforced' : 'development_open',
      effectiveMode: 'enforced',
      ...(campaignId === undefined ? {} : { campaignId }),
      scopeStatus,
      reasons: Object.freeze([...reasons]),
      observedAt,
    }),
  };
}

function isInside(prefix: string, target: string): boolean {
  const remainder = relative(prefix, target);
  return remainder === '' || (!remainder.startsWith('..') && !isAbsolute(remainder));
}
