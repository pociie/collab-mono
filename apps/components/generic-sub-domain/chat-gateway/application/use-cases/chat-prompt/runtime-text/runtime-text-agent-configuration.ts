import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';
import type { CollabAgentEntry, TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { ChatRuntimeAgentClaim } from '../../../ports/outbound/runtime/index.js';
import type { ScopedAgentConfigurationChain } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

const MODEL_CAPABILITIES = Object.freeze(['model.generate']);
const MODEL_EFFECTS = Object.freeze(['model.read-only']);

export interface RuntimeTextAgentConfigurationInput {
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly teamSettings: TeamModelSettings;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly requestedModel?: string;
  readonly maxTurns: number;
}

/**
 * Projects application-owned framework/team/individual policy into the
 * framework-neutral Agent Runtime contract. Prompt bodies and identities are
 * deliberately excluded; only stable references and bounded policy remain.
 */
export function projectRuntimeTextAgentConfiguration(
  input: RuntimeTextAgentConfigurationInput,
): ScopedAgentConfigurationChain {
  const allowedModelIds = Object.freeze([selectedModelId(input)]);
  const selectedAgentRef = input.runtimeClaim.agent?.agent.id;
  const teamInstructionRefs = selectedAgentRef
    ? Object.freeze([`instruction:team-agent:${safeReferenceSegment(selectedAgentRef)}`])
    : Object.freeze([] as string[]);
  const teamInstructionAppend =
    input.runtimeClaim.agent?.policy.allowInstructionAppend === true
      ? ('allow' as const)
      : ('deny' as const);

  return Object.freeze({
    framework: Object.freeze({
      scope: 'framework' as const,
      ref: input.executionScope.frameworkRef,
      allowedModelIds: Object.freeze(['*']),
      allowedCapabilityIds: MODEL_CAPABILITIES,
      allowedEffectIds: MODEL_EFFECTS,
      maxTurns: 3,
      retention: 'turn' as const,
      instructionRefs: Object.freeze(['instruction:bounded-model-loop']),
      instructionAppend: 'allow' as const,
    }),
    team: Object.freeze({
      scope: 'team' as const,
      ref: input.executionScope.teamRef,
      parentRef: input.executionScope.frameworkRef,
      allowedModelIds,
      allowedCapabilityIds: MODEL_CAPABILITIES,
      allowedEffectIds: MODEL_EFFECTS,
      maxTurns: 3,
      retention: 'turn' as const,
      instructionRefs: teamInstructionRefs,
      instructionAppend: teamInstructionAppend,
    }),
    personalTemplate: Object.freeze({
      scope: 'personal_template' as const,
      ref: input.executionScope.personalTemplateRef,
      parentRef: input.executionScope.teamRef,
      allowedModelIds,
      allowedCapabilityIds: MODEL_CAPABILITIES,
      allowedEffectIds: MODEL_EFFECTS,
      maxTurns: 3,
      retention: 'turn' as const,
      instructionRefs: Object.freeze([]),
      instructionAppend: 'deny' as const,
      identityBoundary: 'identity_free' as const,
    }),
    runtimeAssignment: Object.freeze({
      scope: 'runtime_assignment' as const,
      ref: input.executionScope.runtimeAssignmentRef,
      parentRef: input.executionScope.personalTemplateRef,
      allowedModelIds,
      allowedCapabilityIds: MODEL_CAPABILITIES,
      allowedEffectIds: MODEL_EFFECTS,
      maxTurns: input.maxTurns,
      retention: 'none' as const,
      instructionRefs: Object.freeze([]),
      instructionAppend: 'deny' as const,
      identityBoundary: 'private_runtime' as const,
    }),
  });
}

function selectedModelId(input: RuntimeTextAgentConfigurationInput): string {
  return (
    firstNonBlank(
      input.requestedModel,
      input.runtimeClaim.agent?.policy.preferredModel,
      input.teamSettings.defaultModel,
    ) ?? '*'
  );
}

function firstNonBlank(...values: Array<string | undefined>): string | undefined {
  return values.map(value => value?.trim()).find((value): value is string => Boolean(value));
}

function safeReferenceSegment(value: string): string {
  const normalized = value.replace(/[^A-Za-z0-9._:@+/-]/g, '_').slice(0, 96);
  return normalized || 'unknown-agent';
}
