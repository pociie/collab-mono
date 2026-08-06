export const HARNESS_EXECUTION_MODES = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
] as const;

export type HarnessExecutionMode = (typeof HARNESS_EXECUTION_MODES)[number];

export type RuntimeModeContractErrorReason =
  | 'mode_invalid'
  | 'workstream_material_invalid'
  | 'workstream_not_allowed_for_mode'
  | 'workstream_count_exceeded'
  | 'capability_material_invalid'
  | 'capability_not_supported_by_mode'
  | 'budget_material_invalid'
  | 'budget_widening_denied'
  | 'workspace_material_invalid'
  | 'posture_invalid'
  | 'policy_version_mismatch'
  | 'transition_material_invalid';

export class RuntimeModeContractError extends Error {
  readonly name = 'RuntimeModeContractError';
  readonly wouldBlock = true;

  constructor(readonly reason: RuntimeModeContractErrorReason) {
    super(`runtime mode contract blocked: ${reason}`);
  }
}

export function harnessExecutionModeFrom(value: unknown): HarnessExecutionMode {
  if (typeof value !== 'string' || !HARNESS_EXECUTION_MODES.some(mode => mode === value)) {
    throw new RuntimeModeContractError('mode_invalid');
  }
  return value as HarnessExecutionMode;
}
