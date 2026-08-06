import type { Provider } from '@nestjs/common';
import { PROMPT_RUN_REGISTRY_PROVIDERS } from './prompt-run-registry.providers.js';
import {
  PROMPT_RUN_SUBMISSION_PROVIDERS,
  createPromptRunSubmissionWorkflows,
} from './prompt-run-submission.providers.js';
import { PROMPT_RUN_WORKFLOW_PROVIDERS } from './prompt-run-workflow.providers.js';
import { PROMPT_RUN_SHADOW_PROVIDERS } from './prompt-run-shadow.providers.js';

export { createPromptRunSubmissionWorkflows };

export const PROMPT_RUN_PROVIDERS: Provider[] = [
  ...PROMPT_RUN_REGISTRY_PROVIDERS,
  ...PROMPT_RUN_SUBMISSION_PROVIDERS,
  ...PROMPT_RUN_WORKFLOW_PROVIDERS,
  ...PROMPT_RUN_SHADOW_PROVIDERS,
];
