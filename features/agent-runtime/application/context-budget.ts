// Context Budget — context 종류별 char 예산 (상위 문서 §5.4, Phase 7 최소 형태).
//
// budget은 full content가 있는 hydration 시점에 계산하는 것이 정확하다. 여기서는 상수와
// 계산 헬퍼만 제공하고, 누가 계산하는지(gateway/use-case)는 호출부가 정한다.
//
// 설계 문서: resources/plan/context-engineering-context-inspection.md §3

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

// budget 초과 시에도 작업 품질에 직접 영향이 큰 종류(누락/초과가 곧 실패로 이어짐).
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

// loadedContext.kind → ContextBudgetKind. 알 수 없거나 시스템 메타(workspace_root)는 null.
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

// 예산 초과 시 각 ref가 유지할 수 있는 char 수를 비례 배분으로 계산한다(결정론적, LLM 없음).
export interface CompactionItem {
  readonly id: string;
  readonly kind: ContextBudgetKind;
  readonly chars: number;
}

export interface CompactionPlan {
  // id → 유지할 최대 char 수. chars보다 작으면 축약 대상.
  readonly keepCharsById: Readonly<Record<string, number>>;
  readonly compactedKinds: readonly ContextBudgetKind[];
}

// 각 ref가 축약돼도 최소한 유지할 char 수(컨텍스트가 통째로 사라지지 않게).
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
      // 원본 크기에 비례해 예산을 나누되, 각 ref에 최소 보장분을 준다.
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
    kind => (usedByKind[kind] ?? 0) > budget[kind],
  );
  return { usedByKind, exceededKinds };
}
