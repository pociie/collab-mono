import { describe, expect, it } from 'vitest';
import { RunQualityRuntimeAssemblyObservation } from './run-quality-runtime-assembly-observation.js';

describe('RunQualityRuntimeAssemblyObservation', () => {
  it('counts unresolved skill references and risky mcp approvals from context assembly traces', () => {
    const observation = RunQualityRuntimeAssemblyObservation.from([{
      runId: 'run-1',
      ts: 1,
      type: 'context_assembly',
      status: 'running',
      summary: 'assembly',
      detail: {
        skillLoads: [
          { name: 'missing-skill' },
          { name: 'blocked', status: 'blocked_by_policy' },
          { name: 'resolved', packageRef: 'pkg' },
        ],
        mcpLoads: [
          { requiresApproval: true },
          { capabilitySnapshot: { descriptorHash: 'next', approvedDescriptorHash: 'prev' } },
          { capabilitySnapshot: { source: 'remote', approvedSource: 'local' } },
          { capabilitySnapshot: { version: '2', approvedVersion: '1' } },
          { capabilitySnapshot: { requiresConsent: true } },
          { capabilitySnapshot: { descriptorHash: 'same', approvedDescriptorHash: 'same' } },
        ],
      },
    }]);

    expect(observation).toEqual({
      unresolvedSkillRefs: 1,
      riskyMcpApprovals: 5,
    });
  });
});
