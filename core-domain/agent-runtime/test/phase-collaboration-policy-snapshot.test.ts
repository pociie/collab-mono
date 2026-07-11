import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimeCollaborationPolicySnapshot,
  type AgentRuntimePhaseA2AContract,
} from '../read-model.js';

describe('projectAgentRuntimeCollaborationPolicySnapshot', () => {
  it('keeps local phase execution as the default collaboration policy', () => {
    const snapshot = projectAgentRuntimeCollaborationPolicySnapshot({
      phaseId: 'agent-runtime-preparation',
      primaryPattern: 'pipeline',
      observationCategories: ['communication_quality'],
    });

    expect(snapshot).toEqual({
      phaseId: 'agent-runtime-preparation',
      primaryPattern: 'pipeline',
      nestedPatterns: [],
      requestedMode: 'local_phase_execution',
      selectedMode: 'local_phase_execution',
      a2aEligibility: 'not_selected',
      decisionReasons: [],
      rejectedReasons: [],
      contracts: [],
      riskControls: [],
      dynamicDiscovery: {
        allowedAt: [],
        agentDiscovery: 'disabled',
        skillDiscovery: 'disabled',
        constraints: [],
      },
      observationCategories: ['communication_quality'],
      contractCount: 0,
      riskControlCount: 0,
      rejectedReasonCount: 0,
      findingCount: 0,
      source: 'report_only',
    });
  });

  it('allows policy-controlled A2A when contracts and risk controls are explicit', () => {
    const contracts: readonly AgentRuntimePhaseA2AContract[] = [
      {
        method: 'orchestrator_delegation',
        sourceRole: 'coordinator',
        targetRoleOrGroup: 'runtime-specialists',
        purpose: 'Delegate runtime collaboration evidence review.',
        evidenceRefs: ['runtime_phase_requirement'],
        expectedResponseContract: 'bounded finding report',
        budget: 'phase-local worker budget',
        workerCap: 3,
      },
      {
        method: 'final_synthesis',
        sourceRole: 'synthesizer',
        targetRoleOrGroup: 'phase-output',
        purpose: 'Preserve accepted, rejected, and unresolved findings.',
        evidenceRefs: ['runtime-specialist-reports'],
        expectedResponseContract: 'synthesis report',
        disagreementPolicy: 'unresolved ownership concern becomes interruption evidence',
      },
    ];

    const snapshot = projectAgentRuntimeCollaborationPolicySnapshot({
      phaseId: 'agent-runtime-collaboration-policy',
      phaseName: 'Agent Runtime Collaboration Policy',
      primaryPattern: 'supervisor',
      nestedPatterns: ['fan_out_fan_in'],
      requestedMode: 'a2a_policy_controlled',
      decisionReasons: [
        'collaboration roles have distinct output contracts',
        'synthesis must preserve unresolved model-change concerns',
      ],
      contracts,
      riskControls: [
        'worker cap is fixed',
        'hidden memory is forbidden',
        'stop condition is known before execution starts',
      ],
      dynamicDiscovery: {
        allowedAt: ['phase_boundary', 'missing_capability'],
        agentDiscovery: 'allowed',
        skillDiscovery: 'allowed',
        constraints: ['no_hidden_memory_dependency', 'no_a2a_without_contract'],
      },
      observationCategories: ['communication_quality', 'agent_role_fit', 'cost_and_latency'],
    });

    expect(snapshot).toMatchObject({
      phaseId: 'agent-runtime-collaboration-policy',
      selectedMode: 'a2a_policy_controlled',
      a2aEligibility: 'eligible',
      contractCount: 2,
      riskControlCount: 3,
      rejectedReasonCount: 0,
      source: 'report_only',
    });
    expect(snapshot.contracts).not.toBe(contracts);
    expect(snapshot.contracts[0]?.evidenceRefs).not.toBe(contracts[0]?.evidenceRefs);
    expect(snapshot.dynamicDiscovery.allowedAt).toEqual(['phase_boundary', 'missing_capability']);
  });

  it('rejects A2A and falls back to local mode when required contract evidence is missing', () => {
    const snapshot = projectAgentRuntimeCollaborationPolicySnapshot({
      phaseId: 'agent-runtime-collaboration-policy',
      primaryPattern: 'supervisor',
      requestedMode: 'a2a_policy_controlled',
      contracts: [
        {
          method: 'orchestrator_delegation',
          sourceRole: 'coordinator',
          targetRoleOrGroup: '',
          purpose: 'Delegate without a complete target role.',
          evidenceRefs: [],
          expectedResponseContract: '',
        },
      ],
      findings: ['a2a_contract_incomplete'],
    });

    expect(snapshot).toMatchObject({
      requestedMode: 'a2a_policy_controlled',
      selectedMode: 'local_phase_execution',
      a2aEligibility: 'interruption_required',
      rejectedReasons: [
        'a2a_not_justified',
        'a2a_missing_risk_controls',
        'a2a_missing_contract',
        'a2a_missing_budget',
      ],
      findingCount: 1,
      source: 'report_only',
    });
  });
});
