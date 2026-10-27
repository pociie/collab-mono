import { describe, expect, it, vi } from 'vitest';
import type { RouteInstructionRequestOutput } from '@collab/feature-conversation/inbound';
import type { AgentWorkflowRouteContract } from '@collab/feature-conversation/read-model';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import { PromptRunOpeningReadiness } from './prompt-run-opening-readiness.js';

function resolvedOperatingShape(mode: 'communication' | 'single_task' = 'communication') {
  return {
    status: 'resolved' as const,
    recommendedCandidate: mode,
    alternatives: [],
    candidates: [
      {
        mode,
        status: 'complete' as const,
        selectionEvidenceRefs: ['decision:route-1'],
        missingContextKinds: [],
      },
    ],
    authorityEffect: 'none' as const,
  };
}

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'model_response',
    topology: 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: [],
      optionalKinds: [],
      missingKinds: [],
    },
    toolPolicy: {
      workspaceEdit: 'disabled',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: false,
      reason: 'read-only route',
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.9,
      reasoning: 'test',
      evidenceIds: [],
      policyRuleIds: [],
    },
  };
}

function unavailableWorkspaceWriteAccess(
  workspacePath = '/workspace/project',
): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    workspacePath,
    source: 'unavailable',
    evidenceRefs: Object.freeze([]),
  });
}

describe('PromptRunOpeningReadiness', () => {
  it('resolves workspace authority once after request creation and before deterministic routing', async () => {
    const continuableRequests = new ContinuablePromptRequests();
    const callOrder: string[] = [];
    const workspaceWriteAccess = unavailableWorkspaceWriteAccess();
    const workspaceWriteAccessResolver = {
      resolve: vi.fn(async () => {
        callOrder.push('workspace-write-access');
        return workspaceWriteAccess;
      }),
    };
    const routeInstructionRequest = {
      conduct: vi.fn((input): RouteInstructionRequestOutput => {
        callOrder.push('deterministic-route');
        return {
          intent: {
            kind: 'reply_requested',
            confidence: 0.8,
            reason: 'test',
            evidence: {
              asksForStatus: 0,
              asksForExplanation: 0,
              asksForPlan: 0,
              asksForReview: 0,
              asksForConfirmation: 0,
              asksForCancel: 0,
              asksForContext: 0,
              asksForAgentConfiguration: 0,
              asksForWorkflowManagement: 0,
              asksForFailureRecovery: 0,
              hasHighRiskAction: 0,
              authorizesWrite: 0,
              deniesWrite: 0,
              asksBeforeWrite: 0,
              hasWorkspaceTarget: 0,
              hasCodeTarget: 0,
              hasDocumentTarget: 0,
              hasUiTarget: 0,
              hasConfigTarget: 0,
              hasConcreteTarget: false,
            },
            writePermission: 'not_applicable',
            targetType: 'unknown',
            targetRefs: [],
          },
          signalProfile: {} as RouteInstructionRequestOutput['signalProfile'],
          continuationSignal: {
            present: false,
            phrases: [],
            scopeHint: 'unknown',
            confidence: 0,
            shouldRequireStateMatch: false,
          },
          route: 'model_response',
          routeContract: {
            ...routeContract(),
            requestRefId: input.requestRefId,
          },
          requestRef: {
            id: input.requestRefId,
            label: 'Request',
            excerpt: input.content,
          },
        };
      }),
    };
    const seedReceipt = Object.freeze({}) as never;
    const shadowModeObserver = {
      observe: vi.fn(() => {
        callOrder.push('shadow-observe');
        return seedReceipt;
      }),
    };
    const shadowModeOpeningSeedStager = {
      stageOpeningSeed: vi.fn(() => {
        callOrder.push('shadow-stage');
      }),
    };
    const selectOperatingShape = {
      conduct: vi.fn(() => {
        callOrder.push('operating-shape');
        return resolvedOperatingShape();
      }),
    };

    const readiness = await PromptRunOpeningReadiness.from({
      workspaceRootResolver: {
        resolve: vi.fn(() => {
          callOrder.push('workspace-root');
          return '/workspace/project';
        }),
      },
      workspaceWriteAccessResolver,
      routeInstructionRequest,
      selectOperatingShape,
      continuableRequests,
      requestId: () => {
        callOrder.push('request-ref');
        return 'req-fixed';
      },
      now: () => 1234,
      shadowModeObserver,
      shadowModeOpeningSeedStager,
    }).prepare({
      teamId: 'team-1',
      userId: 'user-1',
      content: 'Write docs',
      history: [{ role: 'user', content: 'Earlier' }],
      taskRef: { id: 'task-1', label: 'Task' },
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
    });

    expect(workspaceWriteAccessResolver.resolve).toHaveBeenCalledOnce();
    expect(workspaceWriteAccessResolver.resolve).toHaveBeenCalledWith({
      requestRefId: 'req-fixed',
      principal: {
        teamId: 'team-1',
        userId: 'user-1',
      },
      candidateRoot: '/workspace/project',
      observedAt: 1234,
    });
    expect(callOrder).toEqual([
      'workspace-root',
      'request-ref',
      'workspace-write-access',
      'deterministic-route',
      'operating-shape',
      'shadow-observe',
    ]);
    expect(shadowModeOpeningSeedStager.stageOpeningSeed).not.toHaveBeenCalled();
    expect(routeInstructionRequest.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Write docs',
        workspacePath: '/workspace/project',
        hasWriteAccess: false,
        requestRefId: 'req-fixed',
        contextRefKinds: ['workspace_file'],
        executionScopeRefs: {
          frameworkRef: 'framework:collab',
          teamRef: expect.stringMatching(/^team:[0-9a-f]{24}$/),
          personalTemplateRef: 'personal-template:active',
          runtimeAssignmentRef: 'runtime-assignment:req-fixed',
        },
      }),
    );
    expect(
      routeInstructionRequest.conduct.mock.calls[0]?.[0].executionScopeRefs?.teamRef,
    ).not.toContain('team-1');
    expect(routeInstructionRequest.conduct.mock.calls[0]?.[0]).not.toHaveProperty('purposeHint');
    expect(routeInstructionRequest.conduct.mock.calls[0]?.[0]).not.toHaveProperty('effectHint');
    expect(readiness.workspacePath).toBe('/workspace/project');
    expect(readiness.workspaceWriteAccess).toBe(workspaceWriteAccess);
    expect(Object.isFrozen(readiness.workspaceWriteAccess)).toBe(true);
    expect(Object.isFrozen(readiness.workspaceWriteAccess.evidenceRefs)).toBe(true);
    expect(readiness.requestRef.id).toBe('req-fixed');
    expect(readiness.routedPrompt.runtimeRoute()).toBe('model_response');
    expect(readiness.workflowContext).toEqual({
      workflowRefs: [],
      findings: [],
      source: 'empty',
    });
    expect(readiness.routeWorkflowExpectation).toMatchObject({
      routeId: 'route-1',
      requestRefId: 'req-fixed',
      routeKind: 'model_response',
      topology: 'direct',
      workflowRefs: [],
      coordinationRequired: false,
      source: 'gateway_route_handoff_projection',
    });
    expect(readiness.operatingShapeDecision).toEqual({
      status: 'ready',
      selection: resolvedOperatingShape(),
    });
    expect(selectOperatingShape.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        directResponse: expect.objectContaining({ eligible: true }),
      }),
    );
    expect(Object.keys(readiness).sort()).toEqual([
      'operatingShapeDecision',
      'requestRef',
      'routeWorkflowExpectation',
      'routedPrompt',
      'workflowContext',
      'workspacePath',
      'workspaceWriteAccess',
    ]);
    expect(shadowModeObserver.observe).toHaveBeenCalledWith(
      expect.objectContaining({
        requestRefId: 'req-fixed',
        taskRefId: 'task-1',
        content: 'Write docs',
        candidateWorkspacePath: '/workspace/project',
        legacy: expect.objectContaining({
          routeKind: 'model_response',
          topology: 'direct',
          modelTier: 'default',
          workspaceLookupPerformed: true,
        }),
      }),
    );
    expect(shadowModeOpeningSeedStager.stageOpeningSeed).not.toHaveBeenCalled();
    expect(continuableRequests.requestRefById(readiness.requestRef.id)).toEqual(
      readiness.requestRef,
    );
    expect(continuableRequests.taskRefByRequestId(readiness.requestRef.id)).toEqual({
      id: 'task-1',
      label: 'Task',
    });
  });

  it('routes an explicit bounded document composition as a reply-only direct model response', async () => {
    const routeInstructionRequest = {
      conduct: vi.fn(
        (input): RouteInstructionRequestOutput => ({
          intent: {} as RouteInstructionRequestOutput['intent'],
          signalProfile: {} as RouteInstructionRequestOutput['signalProfile'],
          continuationSignal: {} as RouteInstructionRequestOutput['continuationSignal'],
          route: 'model_response',
          routeContract: { ...routeContract(), requestRefId: input.requestRefId },
          requestRef: {
            id: input.requestRefId,
            label: 'Request',
            excerpt: input.content,
          },
        }),
      ),
    };

    const snapshot = await PromptRunOpeningReadiness.from({
      workspaceRootResolver: { resolve: vi.fn(() => undefined) },
      workspaceWriteAccessResolver: {
        resolve: vi.fn(async () => unavailableWorkspaceWriteAccess(undefined)),
      },
      routeInstructionRequest,
      selectOperatingShape: {
        conduct: vi.fn(() => resolvedOperatingShape('single_task')),
      },
      continuableRequests: new ContinuablePromptRequests(),
      requestId: () => 'req-bounded-document',
    }).prepare({
      teamId: 'team-1',
      userId: 'user-1',
      content: '이 내용을 바탕으로 문서 초안을 작성해줘.',
      history: [],
      executionShape: {
        kind: 'bounded_task',
        primaryTaskBoundaryRef: 'request:document-draft',
        outputContractRef: 'output:document-draft',
      },
    });

    expect(routeInstructionRequest.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        purposeHint: 'compose_bounded_content',
        effectHint: 'reply_only',
      }),
    );
    expect(snapshot.routedPrompt.runtimeRoute()).toBe('model_response');
    expect(snapshot.operatingShapeDecision).toMatchObject({
      status: 'ready',
      selection: { recommendedCandidate: 'single_task' },
    });
  });

  it('preserves prepared workflow context alongside the immutable authority evidence', async () => {
    const continuableRequests = new ContinuablePromptRequests();
    const workspaceWriteAccess = unavailableWorkspaceWriteAccess();
    const routeInstructionRequest = {
      conduct: vi.fn(
        (input): RouteInstructionRequestOutput => ({
          intent: {
            kind: 'reply_requested',
            confidence: 0.8,
            reason: 'test',
            evidence: {
              asksForStatus: 0,
              asksForExplanation: 0,
              asksForPlan: 0,
              asksForReview: 0,
              asksForConfirmation: 0,
              asksForCancel: 0,
              asksForContext: 0,
              asksForAgentConfiguration: 0,
              asksForWorkflowManagement: 0,
              asksForFailureRecovery: 0,
              hasHighRiskAction: 0,
              authorizesWrite: 0,
              deniesWrite: 0,
              asksBeforeWrite: 0,
              hasWorkspaceTarget: 0,
              hasCodeTarget: 0,
              hasDocumentTarget: 0,
              hasUiTarget: 0,
              hasConfigTarget: 0,
              hasConcreteTarget: false,
            },
            writePermission: 'not_applicable',
            targetType: 'unknown',
            targetRefs: [],
          },
          signalProfile: {} as RouteInstructionRequestOutput['signalProfile'],
          continuationSignal: {
            present: false,
            phrases: [],
            scopeHint: 'unknown',
            confidence: 0,
            shouldRequireStateMatch: false,
          },
          route: 'model_response',
          routeContract: {
            ...routeContract(),
            requestRefId: input.requestRefId,
          },
          requestRef: {
            id: input.requestRefId,
            label: 'Request',
            excerpt: input.content,
          },
        }),
      ),
    };
    const workflowContextProvider = {
      prepare: vi.fn(() => ({
        workflowRefs: ['loop:plan-review', 'phase:opening'],
        findings: ['report_only'],
        source: 'prepared' as const,
      })),
    };

    const readiness = await PromptRunOpeningReadiness.from({
      workspaceRootResolver: {
        resolve: vi.fn(() => '/workspace/project'),
      },
      workspaceWriteAccessResolver: {
        resolve: vi.fn(async () => workspaceWriteAccess),
      },
      routeInstructionRequest,
      selectOperatingShape: { conduct: vi.fn(() => resolvedOperatingShape()) },
      continuableRequests,
      requestId: () => 'req-fixed',
      now: () => 1234,
      workflowContextProvider,
    }).prepare({
      teamId: 'team-1',
      userId: 'user-1',
      content: 'Write docs',
      history: [],
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
    });

    expect(workflowContextProvider.prepare).toHaveBeenCalledWith({
      content: 'Write docs',
      workspacePath: '/workspace/project',
      requestRefId: 'req-fixed',
      contextRefKinds: ['workspace_file'],
      request: expect.objectContaining({
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Write docs',
      }),
    });
    expect(routeInstructionRequest.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Write docs',
        workspacePath: '/workspace/project',
        hasWriteAccess: false,
        requestRefId: 'req-fixed',
        contextRefKinds: ['workspace_file'],
      }),
    );
    expect(routeInstructionRequest.conduct.mock.calls[0]?.[0]).not.toHaveProperty('workflowRefs');
    expect(readiness.workflowContext).toEqual({
      workflowRefs: ['loop:plan-review', 'phase:opening'],
      findings: ['report_only'],
      source: 'prepared',
    });
    expect(readiness.workspaceWriteAccess).toBe(workspaceWriteAccess);
    expect(readiness.routeWorkflowExpectation).toMatchObject({
      workflowRefs: ['loop:plan-review', 'phase:opening'],
      findings: ['report_only'],
      source: 'gateway_route_handoff_projection',
    });
    expect(readiness.routedPrompt.runtimeRoute()).toBe('model_response');
  });

  it('keeps enabled, disabled, and throwing shadow observers identical at the legacy boundary', async () => {
    async function open(
      observer?: { observe(input: unknown): unknown },
      seedStager?: { stageOpeningSeed(input: unknown): void },
    ) {
      const callOrder: string[] = [];
      const continuableRequests = new ContinuablePromptRequests();
      const originalRemember = continuableRequests.remember.bind(continuableRequests);
      vi.spyOn(continuableRequests, 'remember').mockImplementation(input => {
        callOrder.push('remember');
        originalRemember(input);
      });
      const workspaceWriteAccess = unavailableWorkspaceWriteAccess();
      const snapshot = await PromptRunOpeningReadiness.from({
        workspaceRootResolver: {
          resolve: vi.fn(() => {
            callOrder.push('workspace-root');
            return '/workspace/project';
          }),
        },
        workspaceWriteAccessResolver: {
          resolve: vi.fn(async () => {
            callOrder.push('workspace-write-access');
            return workspaceWriteAccess;
          }),
        },
        routeInstructionRequest: {
          conduct: vi.fn(input => {
            callOrder.push('deterministic-route');
            return {
              intent: {} as RouteInstructionRequestOutput['intent'],
              signalProfile: {} as RouteInstructionRequestOutput['signalProfile'],
              continuationSignal: {} as RouteInstructionRequestOutput['continuationSignal'],
              route: 'model_response' as const,
              routeContract: { ...routeContract(), requestRefId: input.requestRefId },
              requestRef: {
                id: input.requestRefId,
                label: 'Request',
                excerpt: input.content,
              },
            };
          }),
        },
        selectOperatingShape: {
          conduct: vi.fn(() => {
            callOrder.push('operating-shape');
            return resolvedOperatingShape();
          }),
        },
        continuableRequests,
        requestId: () => {
          callOrder.push('request-ref');
          return 'req-parity';
        },
        now: () => 1234,
        ...(observer === undefined ? {} : { shadowModeObserver: observer }),
        ...(seedStager === undefined ? {} : { shadowModeOpeningSeedStager: seedStager }),
      }).prepare({
        teamId: 'team-1',
        userId: 'user-1',
        content: 'same request',
        history: [],
      });
      return { callOrder, snapshot, continuableRequests };
    }

    const disabled = await open();
    const enabled = await open({ observe: () => undefined });
    const throwing = await open({
      observe: () => {
        throw new Error('shadow unavailable');
      },
    });
    const stagingFailure = await open(
      { observe: () => Object.freeze({}) },
      {
        stageOpeningSeed: () => {
          throw new Error('shadow stage unavailable');
        },
      },
    );

    for (const result of [disabled, enabled, throwing, stagingFailure]) {
      expect(result.callOrder).toEqual([
        'workspace-root',
        'request-ref',
        'workspace-write-access',
        'deterministic-route',
        'operating-shape',
        'remember',
      ]);
      expect(Object.keys(result.snapshot).sort()).toEqual([
        'operatingShapeDecision',
        'requestRef',
        'routeWorkflowExpectation',
        'routedPrompt',
        'workflowContext',
        'workspacePath',
        'workspaceWriteAccess',
      ]);
      expect(result.snapshot.requestRef).toEqual(disabled.snapshot.requestRef);
      expect(result.snapshot.workspacePath).toBe(disabled.snapshot.workspacePath);
      expect(result.snapshot.workspaceWriteAccess).toEqual(disabled.snapshot.workspaceWriteAccess);
      expect(result.snapshot.routeWorkflowExpectation).toEqual(
        disabled.snapshot.routeWorkflowExpectation,
      );
      expect(result.snapshot.routedPrompt.routeContext().routingRouteSnapshot()).toEqual(
        disabled.snapshot.routedPrompt.routeContext().routingRouteSnapshot(),
      );
      expect(result.continuableRequests.requestRefById('req-parity')).toEqual(
        disabled.continuableRequests.requestRefById('req-parity'),
      );
    }
  });
});
