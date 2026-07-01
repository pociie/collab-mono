export interface WorkflowModificationStepContext {
  readonly goalId: string;
  readonly goalTitle: string;
  readonly agentId: string;
  readonly agentRole: string;
  readonly index: number;
}

export type WorkflowModification =
  | { readonly kind: 'reorder'; readonly goalId: string; readonly newIndex: number }
  | { readonly kind: 'set_parallel'; readonly goalId1: string; readonly goalId2: string }
  | { readonly kind: 'unset_parallel'; readonly goalId: string }
  | { readonly kind: 'toggle_approval'; readonly goalId: string; readonly requiresApproval: boolean }
  | { readonly kind: 'change_agent'; readonly goalId: string; readonly newAgentId: string }
  | { readonly kind: 'append_instruction'; readonly goalId: string; readonly text: string }
  | { readonly kind: 'change_model'; readonly goalId: string; readonly model: string; readonly provider?: string }
  | { readonly kind: 'remove_step'; readonly goalId: string };
