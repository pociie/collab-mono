import type { BudgetReport, BudgetUsageItem, ContextBudgetKind } from './runtime-context-budget.js';
import {
  budgetKindForContextKind,
  computeBudgetReport,
  planBudgetCompaction,
} from './runtime-context-budget.js';

const COMPACTION_MARKER = '\n...(컨텍스트 예산 초과로 일부만 포함됨)';

export type ChatRuntimeKnownContextRef =
  | {
      readonly kind: 'chat_message';
      readonly id: string;
      readonly label: string;
      readonly excerpt: string;
      readonly content: string;
    }
  | {
      readonly kind: 'workspace_file';
      readonly path: string;
      readonly name: string;
      readonly content?: string;
      readonly truncated?: boolean;
    }
  | {
      readonly kind: 'workspace_directory';
      readonly path: string;
      readonly name: string;
      readonly tree?: string;
      readonly fileCount?: number;
    }
  | {
      readonly kind: 'mission_doc';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly body?: string;
    }
  | {
      readonly kind: 'git_diff';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly summary?: string;
      readonly files?: readonly {
        readonly path: string;
        readonly additions?: number;
        readonly deletions?: number;
        readonly binary?: boolean;
        readonly status?: string;
        readonly patch?: string;
      }[];
    }
  | {
      readonly kind: 'orchestrator_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly userInstruction?: string;
      readonly finalAnswer?: string;
      readonly recalled?: boolean;
    }
  | {
      readonly kind: 'sub_agent_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly instruction?: string;
      readonly outputContent?: string;
      readonly recalled?: boolean;
    };

export type ChatRuntimeGenericContextRef = {
  readonly kind: string;
  readonly id?: string;
  readonly label?: string;
  readonly path?: string;
  readonly excerpt?: string;
  readonly content?: string;
};

export type ChatRuntimeContextRef = ChatRuntimeKnownContextRef | ChatRuntimeGenericContextRef;

export type ChatRuntimeAgentContext = {
  readonly id: string;
  readonly name?: string;
  readonly instructions?: string;
};

export interface RuntimeLoadedContextItem {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
}

export interface ChatRuntimeContextCompactionResult<TContextRef extends ChatRuntimeContextRef> {
  readonly refs: TContextRef[];
  readonly compactedKinds: readonly ContextBudgetKind[];
}

export function runtimeContextPrimaryContentLength(ref: ChatRuntimeContextRef): number {
  return chatRuntimeContextRefOf(ref).primaryContentLength();
}

export function budgetItemsFromRuntimeContext(
  contextRefs: readonly ChatRuntimeContextRef[] | undefined,
  agentInstructions: string | undefined,
): BudgetUsageItem[] {
  return RuntimeContextBudgetMaterial.fromRuntimeContext({
    contextRefs,
    agentInstructions,
  }).budgetItems();
}

export class RuntimeContextBudgetMaterial {
  private constructor(private readonly itemValues: readonly BudgetUsageItem[]) {}

  static fromRuntimeContext(input: {
    readonly contextRefs?: readonly ChatRuntimeContextRef[];
    readonly agentInstructions?: string;
  }): RuntimeContextBudgetMaterial {
    const items: BudgetUsageItem[] = [];

    if (input.agentInstructions) {
      items.push({
        kind: 'agentInstructions',
        chars: input.agentInstructions.length,
      });
    }

    for (const ref of input.contextRefs ?? []) {
      const item = RuntimeContextBudgetMaterial.budgetItemFor(ref);

      if (item) {
        items.push(item);
      }
    }

    return new RuntimeContextBudgetMaterial(items);
  }

  budgetItems(): BudgetUsageItem[] {
    return this.itemValues.map(item => ({ ...item }));
  }

  budgetReport(): BudgetReport {
    return computeBudgetReport(this.itemValues);
  }

  private static budgetItemFor(ref: ChatRuntimeContextRef): BudgetUsageItem | undefined {
    const kind = budgetKindForContextKind(ref.kind);

    if (!kind) {
      return undefined;
    }

    return {
      kind,
      chars: runtimeContextPrimaryContentLength(ref),
    };
  }
}

function truncateWithMarker(text: string, keep: number): string {
  return text.length > keep ? `${text.slice(0, Math.max(0, keep))}${COMPACTION_MARKER}` : text;
}

export abstract class ChatRuntimeContextRefModel<
  TContextRef extends ChatRuntimeContextRef = ChatRuntimeContextRef,
> {
  protected constructor(protected readonly ref: TContextRef) {}

  abstract primaryContentLength(): number;

  compact(_keep: number): TContextRef {
    return this.ref;
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return {
      kind: this.ref.kind,
      label: 'label' in this.ref && this.ref.label ? this.ref.label : this.ref.kind,
    };
  }

  snapshot(): TContextRef {
    return this.ref;
  }
}

class WorkspaceFileContextRefModel extends ChatRuntimeContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_file' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_file' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return this.ref.content?.length ?? 0;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_file' }> {
    return this.ref.content && this.ref.content.length > keep
      ? { ...this.ref, content: truncateWithMarker(this.ref.content, keep), truncated: true }
      : this.ref;
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return {
      kind: this.ref.kind,
      label: this.ref.name,
      path: this.ref.path,
      excerpt: this.ref.content?.slice(0, 160),
    };
  }
}

class WorkspaceDirectoryContextRefModel extends ChatRuntimeContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_directory' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_directory' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return this.ref.tree?.length ?? 0;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_directory' }> {
    return this.ref.tree && this.ref.tree.length > keep
      ? { ...this.ref, tree: truncateWithMarker(this.ref.tree, keep) }
      : this.ref;
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return {
      kind: this.ref.kind,
      label: this.ref.name,
      path: this.ref.path,
      excerpt: this.ref.tree?.slice(0, 160),
    };
  }
}

class ChatMessageContextRefModel extends ChatRuntimeContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'chat_message' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'chat_message' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return this.ref.content.length;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'chat_message' }> {
    return this.ref.content.length > keep
      ? { ...this.ref, content: truncateWithMarker(this.ref.content, keep) }
      : this.ref;
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return { kind: this.ref.kind, label: this.ref.label, excerpt: this.ref.excerpt };
  }
}

class MissionDocContextRefModel extends ChatRuntimeContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'mission_doc' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'mission_doc' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return (this.ref.body ?? this.ref.excerpt)?.length ?? 0;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'mission_doc' }> {
    if (this.ref.body && this.ref.body.length > keep)
      return { ...this.ref, body: truncateWithMarker(this.ref.body, keep) };
    if (!this.ref.body && this.ref.excerpt && this.ref.excerpt.length > keep) {
      return { ...this.ref, excerpt: truncateWithMarker(this.ref.excerpt, keep) };
    }
    return this.ref;
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return { kind: this.ref.kind, label: this.ref.label, excerpt: this.ref.excerpt };
  }
}

class GitDiffContextRefModel extends ChatRuntimeContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'git_diff' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'git_diff' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return [
      this.ref.summary ?? '',
      ...(this.ref.files ?? []).map(
        file => file.patch ?? `${file.path} +${file.additions ?? 0} -${file.deletions ?? 0}`,
      ),
    ].join('\n').length;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'git_diff' }> {
    const files = this.ref.files ?? [];
    let remaining = keep - (this.ref.summary?.length ?? 0);
    if (remaining <= 0)
      return { ...this.ref, summary: truncateWithMarker(this.ref.summary ?? '', keep), files: [] };
    return {
      ...this.ref,
      files: files.map(file => {
        if (!file.patch || remaining <= 0) return { ...file, patch: undefined };
        const nextPatch =
          file.patch.length > remaining ? truncateWithMarker(file.patch, remaining) : file.patch;
        remaining -= nextPatch.length;
        return { ...file, patch: nextPatch };
      }),
    };
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return {
      kind: this.ref.kind,
      label: this.ref.label,
      excerpt: (this.ref.summary ?? this.ref.excerpt)?.slice(0, 160),
    };
  }
}

abstract class RuntimeRunContextRefModel<
  TContextRef extends Extract<
    ChatRuntimeContextRef,
    { readonly kind: 'orchestrator_run' | 'sub_agent_run' }
  >,
> extends ChatRuntimeContextRefModel<TContextRef> {
  toLoadedContextItem(): RuntimeLoadedContextItem {
    if (this.ref.recalled) {
      return {
        kind: 'session_recall',
        label: this.ref.label,
        excerpt: this.recallExcerpt()?.slice(0, 160),
      };
    }
    return { kind: this.ref.kind, label: this.ref.label, excerpt: this.ref.excerpt };
  }

  protected abstract recallExcerpt(): string | undefined;
}

class OrchestratorRunContextRefModel extends RuntimeRunContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'orchestrator_run' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'orchestrator_run' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return (this.ref.finalAnswer ?? this.ref.userInstruction ?? this.ref.excerpt)?.length ?? 0;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'orchestrator_run' }> {
    if (this.ref.finalAnswer && this.ref.finalAnswer.length > keep)
      return { ...this.ref, finalAnswer: truncateWithMarker(this.ref.finalAnswer, keep) };
    if (
      !this.ref.finalAnswer &&
      this.ref.userInstruction &&
      this.ref.userInstruction.length > keep
    ) {
      return { ...this.ref, userInstruction: truncateWithMarker(this.ref.userInstruction, keep) };
    }
    return this.ref;
  }

  protected recallExcerpt(): string | undefined {
    return this.ref.finalAnswer ?? this.ref.userInstruction ?? this.ref.excerpt;
  }
}

class SubAgentRunContextRefModel extends RuntimeRunContextRefModel<
  Extract<ChatRuntimeContextRef, { readonly kind: 'sub_agent_run' }>
> {
  constructor(ref: Extract<ChatRuntimeContextRef, { readonly kind: 'sub_agent_run' }>) {
    super(ref);
  }

  primaryContentLength(): number {
    return (this.ref.outputContent ?? this.ref.instruction ?? this.ref.excerpt)?.length ?? 0;
  }

  compact(keep: number): Extract<ChatRuntimeContextRef, { readonly kind: 'sub_agent_run' }> {
    if (this.ref.outputContent && this.ref.outputContent.length > keep)
      return { ...this.ref, outputContent: truncateWithMarker(this.ref.outputContent, keep) };
    if (!this.ref.outputContent && this.ref.instruction && this.ref.instruction.length > keep) {
      return { ...this.ref, instruction: truncateWithMarker(this.ref.instruction, keep) };
    }
    return this.ref;
  }

  protected recallExcerpt(): string | undefined {
    return this.ref.outputContent ?? this.ref.instruction ?? this.ref.excerpt;
  }
}

class GenericContextRefModel extends ChatRuntimeContextRefModel<ChatRuntimeGenericContextRef> {
  constructor(ref: ChatRuntimeGenericContextRef) {
    super(ref);
  }

  primaryContentLength(): number {
    return (this.ref.content ?? this.ref.excerpt ?? '').length;
  }

  compact(keep: number): ChatRuntimeGenericContextRef {
    if (this.ref.content && this.ref.content.length > keep) {
      return { ...this.ref, content: truncateWithMarker(this.ref.content, keep) };
    }
    if (!this.ref.content && this.ref.excerpt && this.ref.excerpt.length > keep) {
      return { ...this.ref, excerpt: truncateWithMarker(this.ref.excerpt, keep) };
    }
    return this.ref;
  }

  toLoadedContextItem(): RuntimeLoadedContextItem {
    return {
      kind: this.ref.kind,
      label: this.ref.label ?? this.ref.path ?? this.ref.id ?? this.ref.kind,
      path: this.ref.path,
      excerpt: (this.ref.excerpt ?? this.ref.content)?.slice(0, 160),
    };
  }
}

export function chatRuntimeContextRefOf<TContextRef extends ChatRuntimeContextRef>(
  ref: TContextRef,
): ChatRuntimeContextRefModel<TContextRef> {
  switch (ref.kind) {
    case 'workspace_file':
      return new WorkspaceFileContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_file' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    case 'workspace_directory':
      return new WorkspaceDirectoryContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'workspace_directory' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    case 'chat_message':
      return new ChatMessageContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'chat_message' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    case 'mission_doc':
      return new MissionDocContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'mission_doc' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    case 'git_diff':
      return new GitDiffContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'git_diff' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    case 'orchestrator_run':
      return new OrchestratorRunContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'orchestrator_run' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    case 'sub_agent_run':
      return new SubAgentRunContextRefModel(
        ref as Extract<ChatRuntimeContextRef, { readonly kind: 'sub_agent_run' }>,
      ) as unknown as ChatRuntimeContextRefModel<TContextRef>;
    default:
      return new GenericContextRefModel(ref) as unknown as ChatRuntimeContextRefModel<TContextRef>;
  }
}

export function compactChatRuntimeContextRefs<TContextRef extends ChatRuntimeContextRef>(
  contextRefs: readonly TContextRef[],
): ChatRuntimeContextCompactionResult<TContextRef> {
  const items = contextRefs.flatMap((ref, index) => {
    const kind = budgetKindForContextKind(ref.kind);
    return kind
      ? [{ id: String(index), kind, chars: runtimeContextPrimaryContentLength(ref) }]
      : [];
  });
  const plan = planBudgetCompaction(items);
  if (plan.compactedKinds.length === 0) return { refs: [...contextRefs], compactedKinds: [] };
  const refs = contextRefs.map((ref, index) => {
    const keep = plan.keepCharsById[String(index)];
    return keep === undefined ? ref : chatRuntimeContextRefOf(ref).compact(keep);
  });
  return { refs, compactedKinds: [...plan.compactedKinds] };
}

export function loadedContextItemsFromRuntimeContext(input: {
  readonly workspacePath?: string;
  readonly agent?: ChatRuntimeAgentContext;
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
}): RuntimeLoadedContextItem[] {
  const agent = input.agent;
  return [
    ...(input.workspacePath
      ? [
          {
            kind: 'workspace_root',
            label: '연결된 워크스페이스 루트',
            path: input.workspacePath,
          },
        ]
      : []),
    ...(agent?.instructions
      ? [
          {
            kind: 'agent_instruction',
            label: `${agent.name ?? agent.id} 지침`,
            excerpt: agent.instructions.replace(/\s+/g, ' ').trim().slice(0, 160),
          },
        ]
      : []),
    ...(input.contextRefs ?? []).map(ref => chatRuntimeContextRefOf(ref).toLoadedContextItem()),
  ];
}
