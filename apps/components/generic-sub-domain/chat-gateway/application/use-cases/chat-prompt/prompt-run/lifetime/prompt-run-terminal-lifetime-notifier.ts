import type { PromptRunLifecycleStatus } from '../../../../../domain/prompt-run/index.js';

export type PromptRunTerminalStatus = Extract<
  PromptRunLifecycleStatus,
  'completed' | 'failed' | 'cancelled'
>;

/** Application-private delivery seam for logical resources bound to an orchestrator run. */
export interface PromptRunTerminalLifetimeNotifier {
  notify(input: {
    readonly orchestratorRunId: string;
    readonly status: PromptRunTerminalStatus;
  }): void;
}

/** Application-private best-effort wait ownership seam. */
export interface PromptRunShadowModeBindingHoldCollaboration {
  retainShadowModeBinding?(input: {
    readonly orchestratorRunId: string;
    readonly reason: 'approval' | 'handoff_review';
  }): void;
}
