import type { PromptRunShadowCapabilityRequest } from '../../../../domain/prompt-run/index.js';

export const PROMPT_RUN_SHADOW_CAPABILITY_READER = Symbol('PROMPT_RUN_SHADOW_CAPABILITY_READER');

export interface PromptRunShadowCapabilityReader {
  read(input: { readonly requestRefId: string }): readonly PromptRunShadowCapabilityRequest[];
}
