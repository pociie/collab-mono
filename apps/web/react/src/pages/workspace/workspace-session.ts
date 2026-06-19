import { create } from 'zustand';

interface WorkspaceSessionStore {
  sideView: 'workflow-agent' | 'active-agents';
  selectedGoalId: string | undefined;
  selectedWorkflowId: string | undefined;
  selectedStepId: string | undefined;
  selectedOutputId: string | undefined;
  docDrawerOpen: boolean;
  submitModalOpen: boolean;
  chatDraft: string;
  isWorkflowRunning: boolean;
  workflowError: string | undefined;

  setSideView(v: 'workflow-agent' | 'active-agents'): void;
  selectGoal(id: string | undefined): void;
  selectWorkflow(id: string | undefined): void;
  selectStep(id: string | undefined): void;
  selectOutput(id: string | undefined): void;
  openDocDrawer(): void;
  closeDocDrawer(): void;
  openSubmitModal(): void;
  closeSubmitModal(): void;
  setChatDraft(text: string): void;
  setWorkflowRunning(running: boolean): void;
  setWorkflowError(error: string | undefined): void;
}

export const useWorkspaceSessionStore = create<WorkspaceSessionStore>()((set) => ({
  sideView: 'workflow-agent',
  selectedGoalId: undefined,
  selectedWorkflowId: undefined,
  selectedStepId: undefined,
  selectedOutputId: undefined,
  docDrawerOpen: false,
  submitModalOpen: false,
  chatDraft: '',
  isWorkflowRunning: false,
  workflowError: undefined,

  setSideView: (v) => set({ sideView: v }),
  selectGoal: (id) => set({ selectedGoalId: id }),
  selectWorkflow: (id) => set({ selectedWorkflowId: id }),
  selectStep: (id) => set({ selectedStepId: id }),
  selectOutput: (id) => set({ selectedOutputId: id }),
  openDocDrawer: () => set({ docDrawerOpen: true }),
  closeDocDrawer: () => set({ docDrawerOpen: false }),
  openSubmitModal: () => set({ submitModalOpen: true }),
  closeSubmitModal: () => set({ submitModalOpen: false }),
  setChatDraft: (text) => set({ chatDraft: text }),
  setWorkflowRunning: (running) => set({ isWorkflowRunning: running }),
  setWorkflowError: (error) => set({ workflowError: error }),
}));
