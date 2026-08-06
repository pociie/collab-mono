import type { MergedWorkflowStep } from '@collab/app-admin';

export type WorkflowModification =
  | { kind: 'reorder'; goalId: string; newIndex: number }
  | { kind: 'set_parallel'; goalId1: string; goalId2: string }
  | { kind: 'unset_parallel'; goalId: string }
  | { kind: 'toggle_approval'; goalId: string; requiresApproval: boolean }
  | { kind: 'change_agent'; goalId: string; newAgentId: string }
  | { kind: 'append_instruction'; goalId: string; text: string }
  | { kind: 'change_model'; goalId: string; model: string; provider?: string }
  | { kind: 'remove_step'; goalId: string };

export function applyModification(
  steps: MergedWorkflowStep[],
  mod: WorkflowModification,
): MergedWorkflowStep[] {
  switch (mod.kind) {
    case 'reorder': {
      const idx = steps.findIndex(s => s.goalId === mod.goalId);
      if (idx < 0) return steps;
      const next = [...steps];
      const [item] = next.splice(idx, 1);
      next.splice(mod.newIndex, 0, item!);
      return next;
    }
    case 'set_parallel':
      return steps.map(s =>
        s.goalId === mod.goalId1
          ? { ...s, parallelWith: [...s.parallelWith, mod.goalId2] }
          : s.goalId === mod.goalId2
            ? { ...s, parallelWith: [...s.parallelWith, mod.goalId1] }
            : s,
      );
    case 'unset_parallel':
      return steps.map(s =>
        s.goalId === mod.goalId
          ? { ...s, parallelWith: [] }
          : { ...s, parallelWith: s.parallelWith.filter(id => id !== mod.goalId) },
      );
    case 'toggle_approval':
      return steps.map(s =>
        s.goalId === mod.goalId
          ? {
              ...s,
              requiresApproval: mod.requiresApproval,
              validationStatus: mod.requiresApproval ? 'approval_required' : 'approved',
            }
          : s,
      );
    case 'change_agent':
      return steps.map(s => (s.goalId === mod.goalId ? { ...s, agentId: mod.newAgentId } : s));
    case 'append_instruction':
      return steps.map(s =>
        s.goalId === mod.goalId ? { ...s, systemPrompt: s.systemPrompt + '\n' + mod.text } : s,
      );
    case 'change_model':
      return steps.map(s =>
        s.goalId === mod.goalId
          ? {
              ...s,
              model: mod.model,
              provider: mod.provider ?? s.provider,
              isModelOverridden: true,
              policySource: 'personal',
            }
          : s,
      );
    case 'remove_step':
      return steps.filter(s => s.goalId !== mod.goalId);
  }
}
