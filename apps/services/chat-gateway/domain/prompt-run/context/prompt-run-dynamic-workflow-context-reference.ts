import type {
  PromptRunDynamicWorkflowCompanionTurnContext,
  PromptRunDynamicWorkflowContextRef,
  PromptRunDynamicWorkflowContextSeed,
} from '../dynamic-workflow/prompt-run-dynamic-workflow-companion-types.js';

function contextRefLabel(ref: PromptRunDynamicWorkflowContextRef): string {
  if ('label' in ref) return ref.label;
  if ('name' in ref) return ref.name;
  return 'context';
}

function contextRefPath(ref: PromptRunDynamicWorkflowContextRef): string | undefined {
  return 'path' in ref ? ref.path : undefined;
}

function contextRefContent(ref: PromptRunDynamicWorkflowContextRef): string | undefined {
  if ('content' in ref && typeof ref.content === 'string') return ref.content;
  if ('body' in ref && typeof ref.body === 'string') return ref.body;
  if ('outputContent' in ref && typeof ref.outputContent === 'string') return ref.outputContent;
  return undefined;
}

export class PromptRunDynamicWorkflowContextReference {
  private constructor(private readonly ref: PromptRunDynamicWorkflowContextRef) {}

  static from(ref: PromptRunDynamicWorkflowContextRef): PromptRunDynamicWorkflowContextReference {
    return new PromptRunDynamicWorkflowContextReference(ref);
  }

  contextSeed(): PromptRunDynamicWorkflowContextSeed {
    return {
      kind: this.ref.kind,
      label: contextRefLabel(this.ref),
      path: contextRefPath(this.ref),
      excerpt: 'excerpt' in this.ref ? this.ref.excerpt : undefined,
      content: contextRefContent(this.ref),
      required: false,
    };
  }

  companionTurnContext(): PromptRunDynamicWorkflowCompanionTurnContext {
    return {
      kind: this.ref.kind,
      label: contextRefLabel(this.ref),
      path: contextRefPath(this.ref),
      excerpt: 'excerpt' in this.ref ? this.ref.excerpt : undefined,
      content: contextRefContent(this.ref),
    };
  }
}
