import type {
  SelectOperatingShape,
  SelectOperatingShapeInput,
  SelectedOperatingShape,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { RouteInstructionRequestOutput } from '@collab/feature-conversation/inbound';
import { describe, expect, it } from 'vitest';
import { PromptRunOperatingShapeReadiness } from './prompt-run-operating-shape-readiness.js';

function routeOutput(
  routeKind: RouteInstructionRequestOutput['routeContract']['routeKind'],
  topology: RouteInstructionRequestOutput['routeContract']['topology'] = 'direct',
  governanceStatus?: 'ready' | 'needs_context' | 'needs_approval' | 'review_required' | 'blocked',
): RouteInstructionRequestOutput {
  return {
    intent: {
      kind: 'reply_requested',
      confidence: 0.9,
      reason: 'typed route fixture',
      evidence: { hasConcreteTarget: false } as never,
      writePermission: 'not_applicable',
      targetType: 'unknown',
      targetRefs: [],
    },
    signalProfile: { content: 'untrusted raw prompt must not select topology' } as never,
    continuationSignal: {} as never,
    route: routeKind,
    routeContract: {
      id: 'route-1',
      requestRefId: 'req-1',
      routeKind,
      topology,
      selectedAgents: [],
      modelSelection: { tier: 'default' },
      contextPlan: { requiredKinds: [], optionalKinds: [], missingKinds: [] },
      toolPolicy: { workspaceEdit: 'disabled', webSearch: 'disabled', localTools: 'guided' },
      approvalPolicy: { required: false },
      ...(governanceStatus === undefined
        ? {}
        : {
            governanceOutcome: {
              allowed: governanceStatus !== 'blocked',
              status: governanceStatus,
              requiredActions: [],
              policyRuleIds: [],
            },
          }),
      controlPlane: { artifactExpectations: [], surfaces: [] },
      trace: {
        classifier: 'deterministic',
        confidence: 0.9,
        reasoning: 'fixture',
        evidenceIds: [],
        policyRuleIds: [],
      },
    },
    requestRef: { id: 'req-1', label: 'Request', excerpt: 'request' },
  };
}

const selectOperatingShape: SelectOperatingShape = {
  conduct(input: SelectOperatingShapeInput): SelectedOperatingShape {
    if (input.directResponse.eligible) {
      return { status: 'resolved', recommendedCandidate: 'communication', authorityEffect: 'none' };
    }
    if (input.inspection.evidenceBacked) {
      return { status: 'resolved', recommendedCandidate: 'investigation', authorityEffect: 'none' };
    }
    if (input.boundedTask.primaryTaskBoundaryRef && input.boundedTask.outputContractRef) {
      return { status: 'resolved', recommendedCandidate: 'single_task', authorityEffect: 'none' };
    }
    if (input.boundedTask.primaryTaskBoundaryRef) {
      return {
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds: ['output_contract'],
        authorityEffect: 'none',
      };
    }
    if (input.sessionControl.requestedActions.length > 0) {
      return {
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds: ['session_ref'],
        authorityEffect: 'none',
      };
    }
    return {
      status: 'unresolved',
      unresolvedOutcome: 'block',
      missingContextKinds: [],
      authorityEffect: 'none',
    };
  },
};

const readiness = () => new PromptRunOperatingShapeReadiness(selectOperatingShape);

describe('PromptRunOperatingShapeReadiness', () => {
  it('selects a single task from an explicit bounded document contract', () => {
    const decision = readiness().assess({
      executionShape: {
        kind: 'bounded_task',
        primaryTaskBoundaryRef: 'request:document-draft',
        outputContractRef: 'output:document-draft',
      },
      routeOutput: routeOutput('model_response'),
    });

    expect(decision).toMatchObject({
      status: 'ready',
      selection: {
        status: 'resolved',
        recommendedCandidate: 'single_task',
        authorityEffect: 'none',
      },
    });
  });

  it('maps typed model and status routes without using legacy topology', () => {
    expect(
      readiness().assess({
        routeOutput: routeOutput('model_response', 'orchestrator_worker'),
      }),
    ).toMatchObject({
      status: 'ready',
      selection: { recommendedCandidate: 'communication' },
    });
    expect(
      readiness().assess({ routeOutput: routeOutput('status_query', 'parallel') }),
    ).toMatchObject({
      status: 'ready',
      selection: { recommendedCandidate: 'investigation' },
    });
  });

  it('keeps incomplete context and session-control routes closed', () => {
    expect(readiness().assess({ routeOutput: routeOutput('context_request') })).toMatchObject({
      status: 'require_context',
      reason: 'operating_shape_unresolved',
      selection: {
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds: ['output_contract'],
      },
    });
    expect(readiness().assess({ routeOutput: routeOutput('workflow_management') })).toMatchObject({
      status: 'require_context',
      reason: 'operating_shape_unresolved',
      selection: {
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds: ['session_ref'],
      },
    });
  });

  it('preserves typed Conversation governance blockers before model preparation', () => {
    expect(
      readiness().assess({
        routeOutput: routeOutput('model_response', 'direct', 'needs_context'),
      }),
    ).toMatchObject({
      status: 'require_context',
      selection: {
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds: ['output_contract'],
      },
    });
    expect(
      readiness().assess({ routeOutput: routeOutput('model_response', 'direct', 'blocked') }),
    ).toMatchObject({
      status: 'require_context',
      selection: { status: 'unresolved', unresolvedOutcome: 'block' },
    });
  });
});
