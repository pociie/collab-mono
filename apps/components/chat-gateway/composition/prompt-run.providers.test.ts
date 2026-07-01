import { describe, expect, it } from 'vitest';
import {
  PromptRunSubmissionWorkflows,
} from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflows.service.js';
import {
  createPromptRunSubmissionWorkflows,
} from './prompt-run.providers.js';
import {
  PROMPT_RUN_SUBMISSION_PROVIDERS,
} from './prompt-run-submission.providers.js';

describe('prompt run providers', () => {
  it('creates the prompt run submission workflow collection from composition dependencies', () => {
    const dependency = {} as never;

    const workflows = createPromptRunSubmissionWorkflows(
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
      dependency,
    );

    expect(workflows).toBeInstanceOf(PromptRunSubmissionWorkflows);
  });

  it('keeps the prompt run submission provider inject list aligned with the composition factory', () => {
    const provider = PROMPT_RUN_SUBMISSION_PROVIDERS.find(entry => (
      typeof entry === 'object' &&
      'provide' in entry &&
      entry.provide === PromptRunSubmissionWorkflows
    ));

    expect(provider).toBeDefined();
    expect(provider).toMatchObject({
      useFactory: createPromptRunSubmissionWorkflows,
    });
    expect('inject' in provider! ? provider.inject : []).toHaveLength(createPromptRunSubmissionWorkflows.length);
  });
});
