import { describe, expect, it } from 'vitest';
import { UnavailableWorkspaceWriteAuthoritySourceService } from './unavailable-workspace-write-authority-source.service.js';

describe('UnavailableWorkspaceWriteAuthoritySourceService', () => {
  const source = new UnavailableWorkspaceWriteAuthoritySourceService();

  it('returns only the fixed fail-closed preparation result', async () => {
    const result = await source.prepare({
      phase: 'prepare',
      policyVersion: 'workspace-write-authority-v1',
      requestRefId: 'request-reference-one',
      principal: {
        teamId: 'team-reference-one',
        userId: 'user-reference-one',
      },
      operation: 'workspace_edit_plan',
      candidateRoot: '/workspace/project',
      observedAt: 100,
    });

    expect(result).toEqual({
      phase: 'prepare',
      status: 'unavailable',
      policyVersion: 'workspace-write-authority-v1',
      requestRefId: 'request-reference-one',
      operation: 'workspace_edit_plan',
      observedAt: 100,
      reasonCode: 'workspace_write_authority_unavailable',
    });
    expect(Object.isFrozen(result)).toBe(true);
    expect(result).not.toHaveProperty('root');
    expect(result).not.toHaveProperty('authority');
    expect(result).not.toHaveProperty('evidenceRefs');
  });

  it('keeps later run binding and consumption phases fixed unavailable', async () => {
    const binding = await source.bindRun({
      phase: 'bind_run',
      policyVersion: 'workspace-write-authority-v1',
      requestRefId: 'request-reference-one',
      operation: 'workspace_edit_plan',
      authorizationRef: 'wra_b9b016937d7f42d0',
      requestRunBindingRef: 'wra_51cb92dbd6654671',
      orchestratorRunId: 'orchestrator-reference-one',
      observedAt: 101,
    });
    const consumption = await source.consume({
      phase: 'consume',
      policyVersion: 'workspace-write-authority-v1',
      requestRefId: 'request-reference-one',
      operation: 'workspace_edit_plan',
      authorizationRef: 'wra_b9b016937d7f42d0',
      requestRunBindingRef: 'wra_51cb92dbd6654671',
      runBindingRef: 'wra_75eae45e9676484c',
      orchestratorRunId: 'orchestrator-reference-one',
      subAgentRunId: 'sub-agent-reference-one',
      settledApprovalRef: 'wra_68e8cb67d1df4b5b',
      observedAt: 102,
    });

    expect(binding).toEqual({
      phase: 'bind_run',
      status: 'unavailable',
      reasonCode: 'workspace_write_authority_unavailable',
      observedAt: 101,
    });
    expect(consumption).toEqual({
      phase: 'consume',
      status: 'unavailable',
      reasonCode: 'workspace_write_authority_unavailable',
      observedAt: 102,
    });
    expect(Object.isFrozen(binding)).toBe(true);
    expect(Object.isFrozen(consumption)).toBe(true);
  });

  it('has no host, filesystem, approval, network, process, provider, or write collaborator', () => {
    expect(UnavailableWorkspaceWriteAuthoritySourceService.length).toBe(0);
    expect(Object.keys(source)).toEqual([]);
  });
});
