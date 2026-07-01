import type { BudgetUsageItem, ContextBudgetKind } from './context-budget.js';
import { budgetKindForContextKind, planBudgetCompaction } from './context-budget.js';
import type { LoadedContextItem } from './ports/inbound/inspect-context.js';

const COMPACTION_MARKER = '\n...(컨텍스트 예산 초과로 일부만 포함됨)';

export type ChatRuntimeContextRef =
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

export type ChatRuntimeAgentContext = {
  readonly id: string;
  readonly name?: string;
  readonly instructions?: string;
};

export interface ChatRuntimeContextCompactionResult<TContextRef extends ChatRuntimeContextRef> {
  readonly refs: TContextRef[];
  readonly compactedKinds: readonly ContextBudgetKind[];
}

export function runtimeContextPrimaryContentLength(ref: ChatRuntimeContextRef): number {
  switch (ref.kind) {
    case 'workspace_file': return ref.content?.length ?? 0;
    case 'workspace_directory': return ref.tree?.length ?? 0;
    case 'chat_message': return ref.content?.length ?? 0;
    case 'git_diff': return [
      ref.summary ?? '',
      ...(ref.files ?? []).map(file => file.patch ?? `${file.path} +${file.additions ?? 0} -${file.deletions ?? 0}`),
    ].join('\n').length;
    case 'orchestrator_run': return (ref.finalAnswer ?? ref.userInstruction ?? ref.excerpt)?.length ?? 0;
    case 'sub_agent_run': return (ref.outputContent ?? ref.instruction ?? ref.excerpt)?.length ?? 0;
    case 'mission_doc': return (ref.body ?? ref.excerpt)?.length ?? 0;
  }
}

export function budgetItemsFromRuntimeContext(
  contextRefs: readonly ChatRuntimeContextRef[] | undefined,
  agentInstructions: string | undefined,
): BudgetUsageItem[] {
  const items: BudgetUsageItem[] = [];
  if (agentInstructions) items.push({ kind: 'agentInstructions', chars: agentInstructions.length });
  for (const ref of contextRefs ?? []) {
    const kind = budgetKindForContextKind(ref.kind);
    if (kind) items.push({ kind, chars: runtimeContextPrimaryContentLength(ref) });
  }
  return items;
}

function truncateWithMarker(text: string, keep: number): string {
  return text.length > keep ? `${text.slice(0, Math.max(0, keep))}${COMPACTION_MARKER}` : text;
}

function applyCompaction<TContextRef extends ChatRuntimeContextRef>(
  ref: TContextRef,
  keep: number,
): TContextRef {
  switch (ref.kind) {
    case 'workspace_file':
      return (ref.content && ref.content.length > keep
        ? { ...ref, content: truncateWithMarker(ref.content, keep), truncated: true }
        : ref) as TContextRef;
    case 'workspace_directory':
      return (ref.tree && ref.tree.length > keep
        ? { ...ref, tree: truncateWithMarker(ref.tree, keep) }
        : ref) as TContextRef;
    case 'chat_message':
      return (ref.content.length > keep
        ? { ...ref, content: truncateWithMarker(ref.content, keep) }
        : ref) as TContextRef;
    case 'orchestrator_run':
      if (ref.finalAnswer && ref.finalAnswer.length > keep) return { ...ref, finalAnswer: truncateWithMarker(ref.finalAnswer, keep) } as TContextRef;
      if (!ref.finalAnswer && ref.userInstruction && ref.userInstruction.length > keep) return { ...ref, userInstruction: truncateWithMarker(ref.userInstruction, keep) } as TContextRef;
      return ref;
    case 'sub_agent_run':
      if (ref.outputContent && ref.outputContent.length > keep) return { ...ref, outputContent: truncateWithMarker(ref.outputContent, keep) } as TContextRef;
      if (!ref.outputContent && ref.instruction && ref.instruction.length > keep) return { ...ref, instruction: truncateWithMarker(ref.instruction, keep) } as TContextRef;
      return ref;
    case 'mission_doc':
      if (ref.body && ref.body.length > keep) return { ...ref, body: truncateWithMarker(ref.body, keep) } as TContextRef;
      if (!ref.body && ref.excerpt && ref.excerpt.length > keep) return { ...ref, excerpt: truncateWithMarker(ref.excerpt, keep) } as TContextRef;
      return ref;
    case 'git_diff': {
      const files = ref.files ?? [];
      let remaining = keep - (ref.summary?.length ?? 0);
      if (remaining <= 0) return { ...ref, summary: truncateWithMarker(ref.summary ?? '', keep), files: [] } as TContextRef;
      return {
        ...ref,
        files: files.map(file => {
          if (!file.patch || remaining <= 0) return { ...file, patch: undefined };
          const nextPatch = file.patch.length > remaining
            ? truncateWithMarker(file.patch, remaining)
            : file.patch;
          remaining -= nextPatch.length;
          return { ...file, patch: nextPatch };
        }),
      } as TContextRef;
    }
  }
}

export function compactChatRuntimeContextRefs<TContextRef extends ChatRuntimeContextRef>(
  contextRefs: readonly TContextRef[],
): ChatRuntimeContextCompactionResult<TContextRef> {
  const items = contextRefs.flatMap((ref, index) => {
    const kind = budgetKindForContextKind(ref.kind);
    return kind ? [{ id: String(index), kind, chars: runtimeContextPrimaryContentLength(ref) }] : [];
  });
  const plan = planBudgetCompaction(items);
  if (plan.compactedKinds.length === 0) return { refs: [...contextRefs], compactedKinds: [] };
  const refs = contextRefs.map((ref, index) => {
    const keep = plan.keepCharsById[String(index)];
    return keep === undefined ? ref : applyCompaction(ref, keep);
  });
  return { refs, compactedKinds: [...plan.compactedKinds] };
}

export function loadedContextItemsFromRuntimeContext(input: {
  readonly workspacePath?: string;
  readonly agent?: ChatRuntimeAgentContext;
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
}): LoadedContextItem[] {
  const agent = input.agent;
  return [
    ...(input.workspacePath ? [{
      kind: 'workspace_root',
      label: '연결된 워크스페이스 루트',
      path: input.workspacePath,
    }] : []),
    ...(agent?.instructions ? [{
      kind: 'agent_instruction',
      label: `${agent.name ?? agent.id} 지침`,
      excerpt: agent.instructions.replace(/\s+/g, ' ').trim().slice(0, 160),
    }] : []),
    ...((input.contextRefs ?? []).map(ref => {
      if (ref.kind === 'workspace_file') return { kind: ref.kind, label: ref.name, path: ref.path, excerpt: ref.content?.slice(0, 160) };
      if (ref.kind === 'workspace_directory') return { kind: ref.kind, label: ref.name, path: ref.path, excerpt: ref.tree?.slice(0, 160) };
      if (ref.kind === 'chat_message') return { kind: ref.kind, label: ref.label, excerpt: ref.excerpt };
      if (ref.kind === 'mission_doc') return { kind: ref.kind, label: ref.label, excerpt: ref.excerpt };
      if (ref.kind === 'git_diff') return { kind: ref.kind, label: ref.label, excerpt: (ref.summary ?? ref.excerpt)?.slice(0, 160) };
      if (ref.recalled) {
        const recalledExcerpt = ref.kind === 'orchestrator_run'
          ? (ref.finalAnswer ?? ref.userInstruction)
          : (ref.outputContent ?? ref.instruction);
        return { kind: 'session_recall', label: ref.label, excerpt: (recalledExcerpt ?? ref.excerpt)?.slice(0, 160) };
      }
      return { kind: ref.kind, label: ref.label, excerpt: ref.excerpt };
    })),
  ];
}
