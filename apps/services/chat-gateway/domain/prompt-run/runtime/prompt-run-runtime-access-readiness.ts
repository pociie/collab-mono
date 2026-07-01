import type {
  WorkflowAIToolPolicy,
} from './prompt-run-runtime-snapshots.js';
import type {
  PromptRunModelAuthRef,
} from './prompt-run-runtime-collaboration.js';
import {
  PromptRunRuntimeAccessPolicy,
} from './prompt-run-runtime-collaboration.js';
import type {
  PromptRunPromptFileAttachment,
} from '../support/prompt-run-prompt-material.js';

export interface PromptRunRuntimeAttachment extends PromptRunPromptFileAttachment {}

export interface PromptRunRuntimeAccessReadinessSnapshot {
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly effectiveAttachments?: readonly PromptRunRuntimeAttachment[];
}

export class PromptRunRuntimeAccessReadiness {
  static prepare(input: {
    readonly providerId?: string;
    readonly modelAuth: readonly PromptRunModelAuthRef[];
    readonly workspacePath?: string;
    readonly attachments?: readonly PromptRunRuntimeAttachment[];
  }): PromptRunRuntimeAccessReadinessSnapshot {
    const runtimeAccess = PromptRunRuntimeAccessPolicy.from({
      providerId: input.providerId,
      modelAuth: input.modelAuth,
      workspacePath: input.workspacePath,
      attachments: input.attachments,
    });
    const attachmentStep = runtimeAccess.effectiveAttachmentStep();
    return {
      toolPolicy: runtimeAccess.toolPolicy(),
      effectiveAttachments: attachmentStep.kind === 'not_provided'
        ? undefined
        : attachmentStep.attachments,
    };
  }
}
