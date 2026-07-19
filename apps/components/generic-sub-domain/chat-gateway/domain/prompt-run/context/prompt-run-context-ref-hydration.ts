import type {
  PromptRunGitDiffSummarySnapshot,
  PromptRunOrchestratorRecallSnapshot,
  PromptRunRecallRequest,
  PromptRunRecallSnapshot,
  PromptRunSubAgentRecallSnapshot,
  PromptRunWorkspaceContextRef,
} from './prompt-run-context-hydration-types.js';
import type {
  PromptRunMaterializedContextRef,
} from './prompt-run-context-evidence-materialization.js';

export class PromptRunContextRefHydration {
  private constructor(private readonly ref: PromptRunMaterializedContextRef) {}

  static from(ref: PromptRunMaterializedContextRef): PromptRunContextRefHydration {
    return new PromptRunContextRefHydration(ref);
  }

  state(): ContextRefHydrationState {
    return ContextRefHydrationState.fromRef(this.ref);
  }

  runRecallStep(input: {
    readonly recallStoreAvailable: boolean;
    readonly orchestratorRunLoaded: (runId: string) => boolean;
    readonly subAgentRunLoaded: (runId: string) => boolean;
  }): ContextRefRunRecallStep {
    if (!input.recallStoreAvailable) return { kind: 'skip' };
    if (this.ref.kind === 'orchestrator_run') {
      return input.orchestratorRunLoaded(this.ref.runId)
        ? { kind: 'skip' }
        : {
            kind: 'request',
            request: { kind: 'orchestrator_run', runId: this.ref.runId },
          };
    }
    if (this.ref.kind === 'sub_agent_run') {
      return input.subAgentRunLoaded(this.ref.runId)
        ? { kind: 'skip' }
        : {
            kind: 'request',
            request: { kind: 'sub_agent_run', runId: this.ref.runId },
          };
    }
    return { kind: 'skip' };
  }

  runRecallRequest(input: {
    readonly recallStoreAvailable: boolean;
    readonly orchestratorRunLoaded: (runId: string) => boolean;
    readonly subAgentRunLoaded: (runId: string) => boolean;
  }): PromptRunRecallRequest | undefined {
    const step = this.runRecallStep(input);
    return step.kind === 'request' ? step.request : undefined;
  }

  withRunRecall(snapshot: PromptRunRecallSnapshot | undefined): PromptRunMaterializedContextRef {
    if (this.ref.kind === 'orchestrator_run') return this.withOrchestratorRecall(snapshot);
    if (this.ref.kind === 'sub_agent_run') return this.withSubAgentRecall(snapshot);
    return this.ref;
  }

  withOrchestratorRecall(snapshot: PromptRunOrchestratorRecallSnapshot | undefined): PromptRunMaterializedContextRef {
    if (this.ref.kind !== 'orchestrator_run' || !snapshot) return this.ref;
    return {
      ...this.ref,
      userInstruction: snapshot.userInstruction,
      finalAnswer: snapshot.finalAnswer,
      recalled: true,
    };
  }

  withSubAgentRecall(snapshot: PromptRunSubAgentRecallSnapshot | undefined): PromptRunMaterializedContextRef {
    if (this.ref.kind !== 'sub_agent_run' || !snapshot) return this.ref;
    return {
      ...this.ref,
      instruction: snapshot.instruction,
      outputContent: snapshot.outputContent ?? snapshot.outputSummary,
      recalled: true,
    };
  }

  missionDocumentStep(input: {
    readonly teamAvailable: boolean;
    readonly documentReaderAvailable: boolean;
  }): ContextRefMissionDocumentHydrationStep {
    if (this.ref.kind !== 'mission_doc') return { kind: 'skip' };
    if (!input.teamAvailable || !input.documentReaderAvailable) return { kind: 'skip' };
    return {
      kind: 'read',
      documentId: this.ref.id,
    };
  }

  missionDocumentId(input: {
    readonly teamAvailable: boolean;
    readonly documentReaderAvailable: boolean;
  }): string | undefined {
    const step = this.missionDocumentStep(input);
    return step.kind === 'read' ? step.documentId : undefined;
  }

  withMissionDocumentBody(body: string | undefined): PromptRunMaterializedContextRef {
    if (this.ref.kind !== 'mission_doc' || !body) return this.ref;
    return { ...this.ref, body };
  }

  withGitDiffSummary(diff: PromptRunGitDiffSummarySnapshot | undefined): PromptRunMaterializedContextRef {
    if (this.ref.kind !== 'git_diff' || !diff) return this.ref;
    return {
      ...this.ref,
      summary: diff.summary,
      files: diff.files,
      excerpt: diff.summary,
    };
  }
}

export class ContextRefHydrationState {
  private constructor(private readonly ref: PromptRunMaterializedContextRef) {}

  static fromRef(ref: PromptRunMaterializedContextRef): ContextRefHydrationState {
    return new ContextRefHydrationState(ref);
  }

  gitDiffStep(input: { readonly workspaceAvailable: boolean }): ContextRefGitDiffHydrationStep {
    if (this.ref.kind !== 'git_diff' || !input.workspaceAvailable) return { kind: 'skip' };
    return {
      kind: 'read',
      ref: this.ref,
    };
  }

  requiresGitDiffHydration(input: { readonly workspaceAvailable: boolean }): boolean {
    return this.gitDiffStep(input).kind === 'read';
  }

  workspaceHydrationStep(): ContextRefWorkspaceHydrationStep {
    if (this.ref.kind === 'workspace_file' && !this.ref.content) {
      return {
        kind: 'hydrate',
        ref: this.ref,
      };
    }
    if (this.ref.kind === 'workspace_directory') {
      return {
        kind: 'hydrate',
        ref: this.ref,
      };
    }
    return { kind: 'skip' };
  }

  workspaceMatchStep(): ContextRefWorkspaceMatchStep {
    if (this.ref.kind === 'workspace_file' || this.ref.kind === 'workspace_directory') {
      return {
        kind: 'match',
        path: this.ref.path,
      };
    }
    return { kind: 'skip' };
  }
}

export type ContextRefGitDiffHydrationStep =
  | {
      readonly kind: 'read';
      readonly ref: Extract<PromptRunMaterializedContextRef, { readonly kind: 'git_diff' }>;
    }
  | {
      readonly kind: 'skip';
    };

export type ContextRefRunRecallStep =
  | {
      readonly kind: 'request';
      readonly request: PromptRunRecallRequest;
    }
  | {
      readonly kind: 'skip';
    };

export type ContextRefMissionDocumentHydrationStep =
  | {
      readonly kind: 'read';
      readonly documentId: string;
    }
  | {
      readonly kind: 'skip';
    };

export type ContextRefWorkspaceHydrationStep =
  | {
      readonly kind: 'hydrate';
      readonly ref: PromptRunWorkspaceContextRef;
    }
  | {
      readonly kind: 'skip';
    };

export type ContextRefWorkspaceMatchStep =
  | {
      readonly kind: 'match';
      readonly path: string;
    }
  | {
      readonly kind: 'skip';
    };
