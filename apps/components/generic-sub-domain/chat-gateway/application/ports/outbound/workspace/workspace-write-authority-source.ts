import type {
  WorkspaceWriteAuthorityConsumptionInput,
  WorkspaceWriteAuthorityConsumptionResult,
  WorkspaceWriteAuthorityPreparationInput,
  WorkspaceWriteAuthorityPreparationResult,
  WorkspaceWriteAuthorityRunBindingInput,
  WorkspaceWriteAuthorityRunBindingResult,
} from '../../../../domain/prompt-run/index.js';

export const WORKSPACE_WRITE_AUTHORITY_SOURCE = Symbol('WORKSPACE_WRITE_AUTHORITY_SOURCE');

export interface WorkspaceWriteAuthoritySource {
  prepare(
    input: WorkspaceWriteAuthorityPreparationInput,
  ): Promise<WorkspaceWriteAuthorityPreparationResult>;
  bindRun(
    input: WorkspaceWriteAuthorityRunBindingInput,
  ): Promise<WorkspaceWriteAuthorityRunBindingResult>;
  consume(
    input: WorkspaceWriteAuthorityConsumptionInput,
  ): Promise<WorkspaceWriteAuthorityConsumptionResult>;
}
