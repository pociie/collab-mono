import type {
  PromptRunPublicStatusViewSnapshot,
} from './prompt-run-public-status-view.js';

export interface PromptRunRuntimeInspectionResult {
  readonly inspectedAt: string;
  readonly status: PromptRunPublicStatusViewSnapshot;
}
