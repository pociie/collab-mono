import type {
  PromptRunHydratedWorkspaceContextRef,
  PromptRunWorkspaceContextRef,
  PromptRunWorkspaceDirectoryContextSnapshot,
} from './prompt-run-context-hydration-types.js';
import type {
  PromptRunWorkspaceDirectoryContextRef,
  PromptRunWorkspaceFileContextRef,
} from './prompt-run-context-evidence-materialization.js';

export class PromptRunWorkspaceContextHydration {
  private constructor(private readonly ref: PromptRunWorkspaceContextRef) {}

  static from(ref: PromptRunWorkspaceContextRef): PromptRunWorkspaceContextHydration {
    return new PromptRunWorkspaceContextHydration(ref);
  }

  state(): WorkspaceContextHydrationState {
    return WorkspaceContextHydrationState.fromRef(this.ref);
  }

  knownFileContent(): PromptRunHydratedWorkspaceContextRef | undefined {
    if (this.ref.kind !== 'workspace_file' || !this.ref.content) return undefined;
    return { ...this.ref, content: this.ref.content, truncated: false };
  }

  withFileContent(raw: string, maxChars: number): PromptRunHydratedWorkspaceContextRef | undefined {
    if (this.ref.kind !== 'workspace_file') return undefined;
    return {
      ...this.ref,
      content: raw.slice(0, maxChars),
      truncated: raw.length > maxChars,
    };
  }

  withDirectoryContext(
    snapshot: PromptRunWorkspaceDirectoryContextSnapshot,
  ): PromptRunHydratedWorkspaceContextRef | undefined {
    if (this.ref.kind !== 'workspace_directory') return undefined;
    return {
      ...this.ref,
      tree: snapshot.tree,
      fileCount: snapshot.fileCount,
      ...(snapshot.contextFiles && snapshot.contextFiles.length > 0
        ? { contextFiles: snapshot.contextFiles }
        : {}),
    };
  }
}

export class WorkspaceContextHydrationState {
  private constructor(private readonly ref: PromptRunWorkspaceContextRef) {}

  static fromRef(ref: PromptRunWorkspaceContextRef): WorkspaceContextHydrationState {
    return new WorkspaceContextHydrationState(ref);
  }

  hydrationStep(): WorkspaceContextHydrationStep {
    if (this.ref.kind === 'workspace_file' && !this.ref.content) {
      return {
        kind: 'load_file_content',
        ref: this.ref,
      };
    }
    if (this.ref.kind === 'workspace_directory') {
      return {
        kind: 'load_directory_context',
        ref: this.ref,
      };
    }
    return { kind: 'skip' };
  }
}

export type WorkspaceContextHydrationStep =
  | {
      readonly kind: 'load_file_content';
      readonly ref: PromptRunWorkspaceFileContextRef;
    }
  | {
      readonly kind: 'load_directory_context';
      readonly ref: PromptRunWorkspaceDirectoryContextRef;
    }
  | {
      readonly kind: 'skip';
    };
