export type ContextBudgetKind =
  | 'agentInstructions'
  | 'explicitFileRefs'
  | 'directoryTree'
  | 'toolResults'
  | 'gitDiff'
  | 'previousReplies'
  | 'memoryRecall';

export const DEFAULT_CONTEXT_BUDGET: Record<ContextBudgetKind, number> = {
  agentInstructions: 8_000,
  explicitFileRefs: 40_000,
  directoryTree: 12_000,
  toolResults: 24_000,
  gitDiff: 16_000,
  previousReplies: 16_000,
  memoryRecall: 8_000,
};

export const CRITICAL_BUDGET_KINDS: readonly ContextBudgetKind[] = [
  'explicitFileRefs',
  'toolResults',
];

export interface BudgetReport {
  readonly usedByKind: Readonly<Partial<Record<ContextBudgetKind, number>>>;
  readonly exceededKinds: readonly ContextBudgetKind[];
}

export interface BudgetUsageItem {
  readonly kind: ContextBudgetKind;
  readonly chars: number;
}

export function budgetKindForContextKind(contextKind: string): ContextBudgetKind | null {
  switch (contextKind) {
    case 'agent_instruction':
      return 'agentInstructions';
    case 'workspace_file':
    case 'mission_doc':
      return 'explicitFileRefs';
    case 'workspace_directory':
      return 'directoryTree';
    case 'git_diff':
      return 'gitDiff';
    case 'chat_message':
    case 'orchestrator_run':
    case 'sub_agent_run':
    case 'session_recall':
      return 'previousReplies';
    default:
      return null;
  }
}

export interface CompactionItem {
  readonly id: string;
  readonly kind: ContextBudgetKind;
  readonly chars: number;
}

export interface CompactionPlan {
  readonly keepCharsById: Readonly<Record<string, number>>;
  readonly compactedKinds: readonly ContextBudgetKind[];
}

const MIN_KEEP_CHARS = 400;

export function planBudgetCompaction(
  items: readonly CompactionItem[],
  budget: Record<ContextBudgetKind, number> = DEFAULT_CONTEXT_BUDGET,
): CompactionPlan {
  const byKind = new Map<ContextBudgetKind, CompactionItem[]>();
  for (const item of items) {
    const list = byKind.get(item.kind) ?? [];
    list.push(item);
    byKind.set(item.kind, list);
  }

  const keepCharsById: Record<string, number> = {};
  const compactedKinds: ContextBudgetKind[] = [];

  for (const [kind, list] of byKind) {
    const total = list.reduce((sum, item) => sum + Math.max(0, item.chars), 0);
    const limit = budget[kind];
    if (total <= limit) {
      for (const item of list) keepCharsById[item.id] = item.chars;
      continue;
    }
    compactedKinds.push(kind);
    for (const item of list) {
      const share = total > 0 ? item.chars / total : 0;
      const allocated = Math.floor(limit * share);
      keepCharsById[item.id] = Math.min(item.chars, Math.max(MIN_KEEP_CHARS, allocated));
    }
  }

  return { keepCharsById, compactedKinds };
}

export function computeBudgetReport(
  items: readonly BudgetUsageItem[],
  budget: Record<ContextBudgetKind, number> = DEFAULT_CONTEXT_BUDGET,
): BudgetReport {
  const usedByKind: Partial<Record<ContextBudgetKind, number>> = {};
  for (const item of items) {
    usedByKind[item.kind] = (usedByKind[item.kind] ?? 0) + Math.max(0, item.chars);
  }
  const exceededKinds = (Object.keys(usedByKind) as ContextBudgetKind[]).filter(
    kind => (usedByKind[kind] as number) > budget[kind],
  );
  return { usedByKind, exceededKinds };
}
