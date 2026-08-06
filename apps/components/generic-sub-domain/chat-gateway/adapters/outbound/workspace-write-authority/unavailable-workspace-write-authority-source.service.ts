import { Injectable } from '@nestjs/common';
import type { WorkspaceWriteAuthoritySource } from '../../../application/ports/outbound/workspace/workspace-write-authority-source.js';
import type {
  WorkspaceWriteAuthorityConsumptionInput,
  WorkspaceWriteAuthorityConsumptionResult,
  WorkspaceWriteAuthorityPreparationInput,
  WorkspaceWriteAuthorityPreparationResult,
  WorkspaceWriteAuthorityRunBindingInput,
  WorkspaceWriteAuthorityRunBindingResult,
} from '../../../domain/prompt-run/index.js';

@Injectable()
export class UnavailableWorkspaceWriteAuthoritySourceService implements WorkspaceWriteAuthoritySource {
  prepare(
    input: WorkspaceWriteAuthorityPreparationInput,
  ): Promise<WorkspaceWriteAuthorityPreparationResult> {
    return Promise.resolve(
      Object.freeze({
        phase: 'prepare',
        status: 'unavailable',
        policyVersion: 'workspace-write-authority-v1',
        requestRefId: input.requestRefId,
        operation: 'workspace_edit_plan',
        observedAt: input.observedAt,
        reasonCode: 'workspace_write_authority_unavailable',
      }),
    );
  }

  bindRun(
    input: WorkspaceWriteAuthorityRunBindingInput,
  ): Promise<WorkspaceWriteAuthorityRunBindingResult> {
    return Promise.resolve(
      Object.freeze({
        phase: 'bind_run',
        status: 'unavailable',
        reasonCode: 'workspace_write_authority_unavailable',
        observedAt: input.observedAt,
      }),
    );
  }

  consume(
    input: WorkspaceWriteAuthorityConsumptionInput,
  ): Promise<WorkspaceWriteAuthorityConsumptionResult> {
    return Promise.resolve(
      Object.freeze({
        phase: 'consume',
        status: 'unavailable',
        reasonCode: 'workspace_write_authority_unavailable',
        observedAt: input.observedAt,
      }),
    );
  }
}
