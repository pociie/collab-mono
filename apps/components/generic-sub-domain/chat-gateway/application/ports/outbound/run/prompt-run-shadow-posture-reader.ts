export const PROMPT_RUN_SHADOW_POSTURE_READER = Symbol('PROMPT_RUN_SHADOW_POSTURE_READER');

export type PromptRunShadowEnforcementPosture = 'enforced' | 'development_open';

export interface PromptRunShadowPostureReadInput {
  readonly requestRefId: string;
  readonly candidateWorkspacePath?: string;
}

export interface PromptRunShadowPostureReader {
  read(input: PromptRunShadowPostureReadInput): PromptRunShadowEnforcementPosture;
}
