import type {
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';

export type PromptRunWorkflowContextSource =
  | 'empty'
  | 'prepared';

export interface PromptRunWorkflowContext {
  readonly workflowRefs: readonly string[];
  readonly findings: readonly string[];
  readonly source: PromptRunWorkflowContextSource;
}

export interface PromptRunWorkflowContextPreparationInput {
  readonly content: string;
  readonly workspacePath?: string;
  readonly contextRefKinds?: readonly string[];
  readonly requestRefId: string;
  readonly request: SubmitPromptRequest;
}

export interface PromptRunWorkflowContextProvider {
  prepare(input: PromptRunWorkflowContextPreparationInput): PromptRunWorkflowContext;
}

export const emptyPromptRunWorkflowContext = (): PromptRunWorkflowContext => ({
  workflowRefs: [],
  findings: [],
  source: 'empty',
});

export const emptyPromptRunWorkflowContextProvider: PromptRunWorkflowContextProvider = {
  prepare: emptyPromptRunWorkflowContext,
};
