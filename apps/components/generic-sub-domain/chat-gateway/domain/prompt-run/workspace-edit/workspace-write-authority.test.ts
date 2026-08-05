import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  WORKSPACE_WRITE_AUTHORITY_OPERATION,
  WORKSPACE_WRITE_AUTHORITY_POLICY_VERSION,
  WORKSPACE_WRITE_AUTHORITY_REASON_CODES,
  type WorkspaceWriteAuthorityConsumptionResult,
  type WorkspaceWriteAuthorityPreparationResult,
  type WorkspaceWriteAuthorityRunBindingResult,
} from './workspace-write-authority.js';

describe('workspace write authority contract', () => {
  it('fixes the internal policy, operation, and value-free reason vocabulary', () => {
    expect(WORKSPACE_WRITE_AUTHORITY_POLICY_VERSION).toBe('workspace-write-authority-v1');
    expect(WORKSPACE_WRITE_AUTHORITY_OPERATION).toBe('workspace_edit_plan');
    expect(WORKSPACE_WRITE_AUTHORITY_REASON_CODES).toEqual([
      'workspace_write_authority_unavailable',
      'workspace_write_authority_material_malformed',
      'workspace_write_authority_request_mismatch',
      'workspace_write_authority_operation_mismatch',
      'workspace_write_authority_root_unverified',
      'workspace_write_authority_root_mismatch',
      'workspace_write_authority_not_yet_valid',
      'workspace_write_authority_expired',
      'workspace_write_authority_revision_stale',
      'workspace_write_authority_revoked',
      'workspace_write_authority_cancelled',
      'workspace_write_authority_consumed',
      'workspace_write_authority_run_unbound',
      'workspace_write_authority_run_mismatch',
      'workspace_write_authority_approval_unsettled',
    ]);
    expect(Object.isFrozen(WORKSPACE_WRITE_AUTHORITY_REASON_CODES)).toBe(true);
  });

  it('keeps preparation, run binding, and consumption as separate discriminated phases', () => {
    expectTypeOf<WorkspaceWriteAuthorityPreparationResult['phase']>().toEqualTypeOf<'prepare'>();
    expectTypeOf<WorkspaceWriteAuthorityRunBindingResult['phase']>().toEqualTypeOf<'bind_run'>();
    expectTypeOf<WorkspaceWriteAuthorityConsumptionResult['phase']>().toEqualTypeOf<'consume'>();
  });
});
