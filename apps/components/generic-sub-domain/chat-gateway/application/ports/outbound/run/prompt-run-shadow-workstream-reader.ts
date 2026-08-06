import type { PromptRunShadowWorkstream } from '../../../../domain/prompt-run/index.js';

export const PROMPT_RUN_SHADOW_WORKSTREAM_READER = Symbol('PROMPT_RUN_SHADOW_WORKSTREAM_READER');

export interface PromptRunShadowWorkstreamEvidence {
  readonly workstream: PromptRunShadowWorkstream;
  readonly evidenceRefs: readonly string[];
}

export interface PromptRunShadowWorkstreamReader {
  read(input: { readonly requestRefId: string }): readonly PromptRunShadowWorkstreamEvidence[];
}
