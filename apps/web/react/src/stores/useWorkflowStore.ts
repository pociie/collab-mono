import { create } from 'zustand';
import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type { MergedWorkflowStep } from '@collab/team-contracts';
import { applyModification } from '@/application/workflows/workflow-modification';
import type { WorkflowModification } from '@/application/workflows/workflow-modification';
import type { WorkflowValidationResult } from '@/application/workflows/workflow-validator';

export type GenerationStatus = 'idle' | 'generating' | 'retrying' | 'ready' | 'error';
export type GoalStatus = 'planned' | 'executing' | 'waiting_approval' | 'fulfilled' | 'rejected';

export interface PendingAdjustment {
  modification: WorkflowModification;
  previewSteps: MergedWorkflowStep[];
}

interface WorkflowStore {
  // ── Generation state ──────────────────────────────────────────────────────
  generationStatus: GenerationStatus;
  retryAttempt:     number;
  maxRetries:       number;
  generationError:  string | null;

  // ── Plan + steps + validation ─────────────────────────────────────────────
  workflowPlan:     WorkflowPlan | null;
  workflowSteps:    MergedWorkflowStep[];
  validationResult: WorkflowValidationResult | null;

  // ── Goal execution state ──────────────────────────────────────────────────
  goalStatusMap: Record<string, GoalStatus>;
  activeGoalId:  string | undefined;

  // ── Adjustment state ──────────────────────────────────────────────────────
  pendingAdjustment: PendingAdjustment | null;
  adjustmentHistory: WorkflowModification[];

  // ── Generation actions ────────────────────────────────────────────────────
  setGenerationStatus(status: GenerationStatus): void;
  setRetryAttempt(attempt: number): void;
  setGenerationError(message: string | null): void;
  setWorkflowPlan(plan: WorkflowPlan, steps: MergedWorkflowStep[], validation?: WorkflowValidationResult): void;
  retryGeneration(): void;
  reset(): void;

  // ── Goal execution actions ────────────────────────────────────────────────
  setGoalStatus(goalId: string, status: GoalStatus): void;
  setActiveGoal(goalId: string | undefined): void;

  // ── Adjustment actions ────────────────────────────────────────────────────
  proposeAdjustment(modification: WorkflowModification): void;
  confirmAdjustment(): void;
  rejectAdjustment(): void;
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  generationStatus:  'idle',
  retryAttempt:      0,
  maxRetries:        3,
  generationError:   null,
  workflowPlan:      null,
  workflowSteps:     [],
  validationResult:  null,
  goalStatusMap:     {},
  activeGoalId:      undefined,
  pendingAdjustment: null,
  adjustmentHistory: [],

  setGenerationStatus: (status) => set({ generationStatus: status }),

  setRetryAttempt: (attempt) =>
    set({ retryAttempt: attempt, generationStatus: attempt > 1 ? 'retrying' : 'generating' }),

  setGenerationError: (message) =>
    set({ generationError: message, generationStatus: message ? 'error' : 'idle' }),

  setWorkflowPlan: (plan, steps, validation) =>
    set({
      workflowPlan:     plan,
      workflowSteps:    steps,
      validationResult: validation ?? null,
      generationStatus: 'ready',
      generationError:  null,
    }),

  retryGeneration: () =>
    set({ generationStatus: 'idle', retryAttempt: 0, generationError: null }),

  reset: () =>
    set({
      generationStatus:  'idle',
      retryAttempt:      0,
      generationError:   null,
      workflowPlan:      null,
      workflowSteps:     [],
      validationResult:  null,
      goalStatusMap:     {},
      activeGoalId:      undefined,
      pendingAdjustment: null,
      adjustmentHistory: [],
    }),

  setGoalStatus: (goalId, status) =>
    set(s => ({ goalStatusMap: { ...s.goalStatusMap, [goalId]: status } })),

  setActiveGoal: (goalId) => set({ activeGoalId: goalId }),

  proposeAdjustment: (modification) => {
    const { workflowSteps } = get();
    const previewSteps = applyModification(workflowSteps, modification);
    set({ pendingAdjustment: { modification, previewSteps } });
  },

  confirmAdjustment: () => {
    const { pendingAdjustment, adjustmentHistory } = get();
    if (!pendingAdjustment) return;
    set({
      workflowSteps:     pendingAdjustment.previewSteps,
      adjustmentHistory: [...adjustmentHistory, pendingAdjustment.modification],
      pendingAdjustment: null,
    });
  },

  rejectAdjustment: () => set({ pendingAdjustment: null }),
}));
