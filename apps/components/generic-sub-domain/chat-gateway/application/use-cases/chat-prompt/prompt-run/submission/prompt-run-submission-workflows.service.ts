import type {
  ContinuablePromptRequests,
} from '../context/context-evidence-continuation.js';
import {
  PromptRunSubmissionWorkflowFactory,
} from './prompt-run-submission-workflow-factory.js';
import type {
  PromptRunSubmissionWorkflow,
} from './prompt-run-submission-workflow.js';
import type {
  PromptRunSubmissionCollaborations,
} from './prompt-run-submission-collaborators.js';

export class PromptRunSubmissionWorkflows {
  constructor(
    private readonly collaborations: PromptRunSubmissionCollaborations,
  ) {}

  create(continuableRequests: ContinuablePromptRequests): PromptRunSubmissionWorkflow {
    return PromptRunSubmissionWorkflowFactory.from({
      collaborations: this.collaborations,
      continuableRequests,
    });
  }
}
