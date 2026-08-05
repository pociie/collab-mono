import type { Provider } from '@nestjs/common';
import { InMemoryPromptRunShadowModeObservationRecorder } from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-observation-recorder.js';
import {
  DECIDE_CONVERSATION_PURPOSE,
  type DecideConversationPurpose,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  type DeriveRuntimeExecutionProfile,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import {
  PROMPT_RUN_SHADOW_CAPABILITY_READER,
  type PromptRunShadowCapabilityReader,
} from '../application/ports/outbound/run/prompt-run-shadow-capability-reader.js';
import {
  PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
  type PromptRunShadowModeObservationRecorder,
} from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import {
  PROMPT_RUN_SHADOW_WORKSTREAM_READER,
  type PromptRunShadowWorkstreamReader,
} from '../application/ports/outbound/run/prompt-run-shadow-workstream-reader.js';
import {
  PROMPT_RUN_SHADOW_POSTURE_READER,
  type PromptRunShadowPostureReadInput,
  type PromptRunShadowPostureReader,
} from '../application/ports/outbound/run/prompt-run-shadow-posture-reader.js';
import {
  PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
  type PromptRunTrustedShadowModeReader,
} from '../application/ports/outbound/run/prompt-run-trusted-shadow-mode-reader.js';
import { PromptRunShadowModeReadiness } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';
import type { PromptRunShadowModeObserver } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.js';
import {
  GATE_ENFORCEMENT_POSTURE_MAPPER,
  type GatewayGatePostureMapper,
} from './gate-enforcement.providers.js';
import { PROMPT_RUN_SHADOW_MODE_OBSERVER } from './chat-gateway.tokens.js';

export const PROMPT_RUN_SHADOW_MODE_ENVIRONMENT = Symbol('PROMPT_RUN_SHADOW_MODE_ENVIRONMENT');
export const PROMPT_RUN_SHADOW_MODE_SETTING = 'COLLAB_PROMPT_RUN_SHADOW_MODE';

export type PromptRunShadowModeEnvironment = Readonly<Record<string, string | undefined>>;

const DISABLED_PROMPT_RUN_SHADOW_MODE_OBSERVER: PromptRunShadowModeObserver = Object.freeze({
  observe: () => undefined,
});

export function selectPromptRunShadowModeObserver(
  readiness: PromptRunShadowModeReadiness,
  environment: PromptRunShadowModeEnvironment,
): PromptRunShadowModeObserver {
  const setting = environment[PROMPT_RUN_SHADOW_MODE_SETTING];
  return setting === undefined || setting === 'enabled'
    ? readiness
    : DISABLED_PROMPT_RUN_SHADOW_MODE_OBSERVER;
}

export const PROMPT_RUN_SHADOW_PROVIDERS: Provider[] = [
  {
    provide: PROMPT_RUN_SHADOW_MODE_ENVIRONMENT,
    useFactory: (): PromptRunShadowModeEnvironment => process.env,
  },
  {
    provide: PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
    useFactory: (): PromptRunTrustedShadowModeReader => Object.freeze({ read: () => undefined }),
  },
  {
    provide: PROMPT_RUN_SHADOW_WORKSTREAM_READER,
    useFactory: (): PromptRunShadowWorkstreamReader =>
      Object.freeze({ read: () => Object.freeze([]) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_CAPABILITY_READER,
    useFactory: (): PromptRunShadowCapabilityReader =>
      Object.freeze({ read: () => Object.freeze([]) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_POSTURE_READER,
    inject: [GATE_ENFORCEMENT_POSTURE_MAPPER],
    useFactory: (postureMapper: GatewayGatePostureMapper): PromptRunShadowPostureReader =>
      Object.freeze({
        read(input: PromptRunShadowPostureReadInput) {
          return postureMapper.map({
            ownerModule: 'agent-runtime',
            requestRefId: input.requestRefId,
            ...(input.candidateWorkspacePath === undefined
              ? {}
              : { workspaceRoot: input.candidateWorkspacePath }),
          }).runtimePosture.mode;
        },
      }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
    useFactory: (): PromptRunShadowModeObservationRecorder =>
      new InMemoryPromptRunShadowModeObservationRecorder(),
  },
  {
    provide: PromptRunShadowModeReadiness,
    inject: [
      DECIDE_CONVERSATION_PURPOSE,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
      PROMPT_RUN_SHADOW_WORKSTREAM_READER,
      PROMPT_RUN_SHADOW_CAPABILITY_READER,
      PROMPT_RUN_SHADOW_POSTURE_READER,
      PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
    ],
    useFactory: (
      decideConversationPurpose: DecideConversationPurpose,
      deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile,
      trustedModeReader: PromptRunTrustedShadowModeReader,
      workstreamReader: PromptRunShadowWorkstreamReader,
      capabilityReader: PromptRunShadowCapabilityReader,
      postureReader: PromptRunShadowPostureReader,
      recorder: PromptRunShadowModeObservationRecorder,
    ): PromptRunShadowModeReadiness =>
      new PromptRunShadowModeReadiness({
        decideConversationPurpose,
        deriveRuntimeExecutionProfile,
        trustedModeReader,
        workstreamReader,
        capabilityReader,
        postureReader,
        recorder,
      }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_OBSERVER,
    inject: [PromptRunShadowModeReadiness, PROMPT_RUN_SHADOW_MODE_ENVIRONMENT],
    useFactory: selectPromptRunShadowModeObserver,
  },
];
