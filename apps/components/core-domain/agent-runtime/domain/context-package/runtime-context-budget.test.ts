import { describe, expect, it } from 'vitest';
import {
  budgetKindForContextKind,
  computeBudgetReport,
  planBudgetCompaction,
  type ContextBudgetKind,
} from './runtime-context-budget.js';

describe('runtime context budget', () => {
  it('maps every supported runtime context kind and rejects unknown kinds', () => {
    expect(
      [
        'agent_instruction',
        'workspace_file',
        'mission_doc',
        'workspace_directory',
        'git_diff',
        'chat_message',
        'orchestrator_run',
        'sub_agent_run',
        'session_recall',
        'unknown',
      ].map(budgetKindForContextKind),
    ).toEqual([
      'agentInstructions',
      'explicitFileRefs',
      'explicitFileRefs',
      'directoryTree',
      'gitDiff',
      'previousReplies',
      'previousReplies',
      'previousReplies',
      'previousReplies',
      null,
    ]);
  });

  it('allocates a bounded proportional share and keeps within-budget items unchanged', () => {
    const budget: Record<ContextBudgetKind, number> = {
      agentInstructions: 100,
      explicitFileRefs: 1_000,
      directoryTree: 1_000,
      toolResults: 1_000,
      gitDiff: 1_000,
      previousReplies: 1_000,
      memoryRecall: 1_000,
    };
    expect(
      planBudgetCompaction(
        [
          { id: 'negative', kind: 'agentInstructions', chars: -20 },
          { id: 'small', kind: 'explicitFileRefs', chars: 20 },
          { id: 'large-a', kind: 'previousReplies', chars: 2_000 },
          { id: 'large-b', kind: 'previousReplies', chars: 1_000 },
        ],
        budget,
      ),
    ).toEqual({
      keepCharsById: {
        negative: -20,
        small: 20,
        'large-a': 666,
        'large-b': 400,
      },
      compactedKinds: ['previousReplies'],
    });
  });

  it('reports accumulated, clamped usage and exceeded kinds', () => {
    const budget = {
      agentInstructions: 5,
      explicitFileRefs: 5,
      directoryTree: 5,
      toolResults: 5,
      gitDiff: 5,
      previousReplies: 5,
      memoryRecall: 5,
    } satisfies Record<ContextBudgetKind, number>;
    expect(
      computeBudgetReport(
        [
          { kind: 'agentInstructions', chars: -1 },
          { kind: 'agentInstructions', chars: 6 },
          { kind: 'gitDiff', chars: 5 },
        ],
        budget,
      ),
    ).toEqual({
      usedByKind: { agentInstructions: 6, gitDiff: 5 },
      exceededKinds: ['agentInstructions'],
    });
  });

  it('handles a zero-sized item against an explicitly negative limit', () => {
    const budget = {
      agentInstructions: -1,
      explicitFileRefs: 0,
      directoryTree: 0,
      toolResults: 0,
      gitDiff: 0,
      previousReplies: 0,
      memoryRecall: 0,
    } satisfies Record<ContextBudgetKind, number>;
    expect(
      planBudgetCompaction([{ id: 'zero', kind: 'agentInstructions', chars: 0 }], budget),
    ).toEqual({ keepCharsById: { zero: 0 }, compactedKinds: ['agentInstructions'] });
  });
});
