import type { PromptRunShadowMode } from '../../../../domain/prompt-run/index.js';

export const PROMPT_RUN_TRUSTED_SHADOW_MODE_READER = Symbol(
  'PROMPT_RUN_TRUSTED_SHADOW_MODE_READER',
);

export type PromptRunTrustedShadowModeSource = 'trusted_request' | 'trusted_session_default';

export interface PromptRunTrustedShadowModeMaterial {
  readonly mode: PromptRunShadowMode;
  readonly source: PromptRunTrustedShadowModeSource;
  readonly evidenceRefs: readonly string[];
}

export interface PromptRunTrustedShadowModeReader {
  read(input: { readonly requestRefId: string }): PromptRunTrustedShadowModeMaterial | undefined;
}
