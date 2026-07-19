import {
  PromptRunContextRefCompaction,
} from '../../../../../domain/prompt-run/index.js';
import type {
  WorkspaceContextLoader,
} from '../../../../ports/outbound/context/workspace-context-loader.js';
import type {
  SessionPersistence,
} from '../../../../ports/outbound/session/session-persistence.js';
import type {
  WorkspaceDocumentReader,
} from '../../../../ports/outbound/workspace/workspace-document-reader.js';
import type {
  WorkspaceEditApplier,
} from '../../../../ports/outbound/workspace/workspace-edit-applier.js';
import {
  hydratePromptRunContextRefs,
} from './prompt-run-context-ref-hydration.js';
import type {
  PromptRunPresenceLookup,
} from '../../../../ports/outbound/run/prompt-run-presence-lookup.js';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunContextHydrationSnapshot {
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly compactedKinds: readonly string[];
}

export class PromptRunContextHydration {
  private constructor(private readonly input: {
    readonly documentReader?: WorkspaceDocumentReader;
    readonly workspaceEditApplier?: WorkspaceEditApplier;
    readonly workspaceContextLoader?: WorkspaceContextLoader;
    readonly hotCache: PromptRunPresenceLookup;
  }) {}

  static from(input: {
    readonly documentReader?: WorkspaceDocumentReader;
    readonly workspaceEditApplier?: WorkspaceEditApplier;
    readonly workspaceContextLoader?: WorkspaceContextLoader;
    readonly hotCache: PromptRunPresenceLookup;
  }): PromptRunContextHydration {
    return new PromptRunContextHydration(input);
  }

  async hydrate(input: {
    readonly refs?: readonly PromptRunContextRef[];
    readonly workspacePath?: string;
    readonly teamId?: string;
    readonly persist?: SessionPersistence;
  }): Promise<PromptRunContextHydrationSnapshot> {
    const hydratedRefs = await hydratePromptRunContextRefs({
      refs: input.refs,
      workspacePath: input.workspacePath,
      store: input.persist?.store,
      teamId: input.teamId,
      documentReader: this.input.documentReader,
      workspaceEditApplier: this.input.workspaceEditApplier,
      workspaceContextLoader: this.input.workspaceContextLoader,
      hotCache: this.input.hotCache,
    });
    const compacted = PromptRunContextRefCompaction.from(hydratedRefs).snapshot();

    return {
      contextRefs: compacted.refs,
      compactedKinds: compacted.compactedKinds,
    };
  }
}
