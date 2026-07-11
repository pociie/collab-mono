import { describe, expect, it } from 'vitest';
import {
  projectPromptRunInterruptionProjection,
} from './prompt-run-interruption-projection.js';
import type {
  PromptRunRouteWorkflowExpectation,
} from '../readiness/prompt-run-route-workflow-expectation.js';

const baseExpectation: PromptRunRouteWorkflowExpectation = {
  routeId: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'model_response',
  topology: 'direct',
  workflowRefs: [],
  routeLevelAgentRoles: [],
  requiredEvidenceKinds: ['route_contract'],
  outputContractKinds: ['route_workflow_expectation'],
  coordinationRequired: false,
  coordinationKinds: [],
  findings: [],
  source: 'gateway_route_handoff_projection',
};

describe('projectPromptRunInterruptionProjection', () => {
  it('projects a clear internal status when route and runtime evidence do not require interruption', () => {
    expect(projectPromptRunInterruptionProjection({
      requestRefId: 'req-1',
      routeWorkflowExpectation: baseExpectation,
    })).toEqual({
      requestRefId: 'req-1',
      routeId: 'route-1',
      status: 'clear',
      interruptions: [],
      findingCount: 0,
      source: 'gateway_internal_projection',
    });
  });

  it('projects route coordination as gateway internal waiting material', () => {
    const projection = projectPromptRunInterruptionProjection({
      requestRefId: 'req-1',
      routeWorkflowExpectation: {
        ...baseExpectation,
        coordinationRequired: true,
        coordinationKinds: ['approval_required', 'missing_context'],
        requiredEvidenceKinds: ['route_contract', 'missing_context:workspace_file'],
        outputContractKinds: ['approval_requirement', 'context_requirement'],
      },
    });

    expect(projection).toMatchObject({
      requestRefId: 'req-1',
      routeId: 'route-1',
      status: 'waiting',
      findingCount: 0,
      source: 'gateway_internal_projection',
    });
    expect(projection.interruptions).toEqual([
      {
        kind: 'approval_required',
        owner: 'conversation',
        summary: 'Route requires approval before prompt-run execution continues.',
        evidenceRefs: [
          'route:route-1',
          'request:req-1',
          'route_contract',
          'missing_context:workspace_file',
        ],
        resumeRefs: ['approval_requirement', 'context_requirement'],
      },
      {
        kind: 'missing_context',
        owner: 'conversation',
        summary: 'Route requires explicit context before prompt-run execution continues.',
        evidenceRefs: [
          'route:route-1',
          'request:req-1',
          'route_contract',
          'missing_context:workspace_file',
        ],
        resumeRefs: ['approval_requirement', 'context_requirement'],
      },
    ]);
  });

  it('projects runtime policy interruption evidence without changing public socket payloads', () => {
    expect(projectPromptRunInterruptionProjection({
      requestRefId: 'req-1',
      routeWorkflowExpectation: baseExpectation,
      runtimeInterruptionEvidence: [
        {
          policyRef: 'runtime-collaboration-policy',
          summary: 'A2A was requested without a complete contract.',
          rejectedReasons: ['a2a_missing_contract'],
          resumeRefs: ['runtime_policy_review'],
        },
      ],
      findings: ['runtime_policy_interruption'],
    })).toMatchObject({
      requestRefId: 'req-1',
      routeId: 'route-1',
      status: 'waiting',
      findingCount: 1,
      interruptions: [
        {
          kind: 'runtime_policy_interruption',
          owner: 'agent_runtime',
          summary: 'A2A was requested without a complete contract.',
          evidenceRefs: [
            'policy:runtime-collaboration-policy',
            'rejected:a2a_missing_contract',
          ],
          resumeRefs: ['runtime_policy_review'],
        },
      ],
      source: 'gateway_internal_projection',
    });
  });
});
