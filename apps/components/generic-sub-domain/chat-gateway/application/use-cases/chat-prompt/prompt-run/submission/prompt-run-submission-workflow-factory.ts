import type {
  PromptRunSubmissionCollaborations,
} from './prompt-run-submission-collaborators.js';
import type {
  ContinuablePromptRequests,
} from '../context/context-evidence-continuation.js';
import {
  PromptRunSubmissionWorkflow,
} from './prompt-run-submission-workflow.js';

export interface PromptRunSubmissionWorkflowFactoryInput {
  readonly collaborations: PromptRunSubmissionCollaborations;
  readonly continuableRequests: ContinuablePromptRequests;
}

export class PromptRunSubmissionWorkflowFactory {
  static from(input: PromptRunSubmissionWorkflowFactoryInput): PromptRunSubmissionWorkflow {
    return PromptRunSubmissionWorkflow.compose(
      input.collaborations.collaborators(input.continuableRequests),
    );
  }
}
