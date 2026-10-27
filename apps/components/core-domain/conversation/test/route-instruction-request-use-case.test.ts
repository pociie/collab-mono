import { describe, expect, it } from 'vitest';
import { compileAgentWorkflowRouteContract } from '../domain/execution/agent-workflow-route-contract.js';
import type { LlmRouteJudgement } from '../domain/execution/agent-workflow-route-contract.js';
import {
  createWorkflowRoutingRequest,
  WorkflowRouting,
} from '../domain/execution/workflow-routing-request.js';
import { createConversationRequestRef } from '../domain/execution/instruction-correlation.js';
import { InstructionRoute } from '../domain/execution/instruction-correlation.js';
import {
  JudgementRoute,
  routeForLlmRouteJudgement,
} from '../domain/execution/llm-route-judgement.domain-policy.js';
import { createRouteInstructionRequestUseCase } from '../application/use-cases/route-instruction-request-use-case.js';
import { instructionRoutingUseCases } from '../composition/instruction-routing.js';

describe('RouteInstructionRequestUseCase', () => {
  const useCase = createRouteInstructionRequestUseCase();

  const judgement = (
    input: Partial<LlmRouteJudgement> & Pick<LlmRouteJudgement, 'primaryIntent'>,
  ): LlmRouteJudgement => ({
    primaryIntent: input.primaryIntent,
    workflowTopology: input.workflowTopology ?? 'direct',
    actionAuthority: input.actionAuthority ?? 'read_only',
    complexity: input.complexity ?? 'simple',
    risk: input.risk ?? 'low',
    needsHumanDecision: input.needsHumanDecision ?? false,
    needsMoreContext: input.needsMoreContext ?? false,
    selectedAgentIds: input.selectedAgentIds ?? [],
    requiredCapabilities: input.requiredCapabilities ?? [],
    requiredContextKinds: input.requiredContextKinds ?? [],
    recommendedModelTier: input.recommendedModelTier ?? 'default',
    confidence: input.confidence ?? 0.88,
    reasoning: input.reasoning ?? 'Structured judgement supplied by the routing test.',
  });

  it('exposes instruction and judgement route decisions as objects', () => {
    const routed = useCase.conduct({
      content: 'README 문서를 작성해줘',
      requestRefId: 'req-route-object',
      workspacePath: '/workspace',
    });

    expect(
      InstructionRoute.from({
        intent: routed.intent,
        signalProfile: routed.signalProfile,
        hasWorkspacePath: true,
      }).routeKind(),
    ).toBe(routed.route);

    const structured = judgement({ primaryIntent: 'edit_workspace' });
    expect(
      JudgementRoute.from({
        judgement: structured,
        hasWorkspacePath: true,
      }).routeKind(),
    ).toBe(
      routeForLlmRouteJudgement({
        judgement: structured,
        hasWorkspacePath: true,
      }),
    );
  });

  it('exposes workflow routing readiness as a domain read object', () => {
    const content = 'README 문서를 작성해줘';
    const structured = judgement({
      primaryIntent: 'edit_workspace',
      requiredContextKinds: ['workspace_path', 'target_files'],
      selectedAgentIds: ['agent-docs'],
    });
    const routed = useCase.conduct({
      content,
      requestRefId: 'req-readiness',
      workspacePath: '/workspace',
      contextRefKinds: ['workspace_path'],
      structuredJudgement: structured,
    });
    const routingRequest = createWorkflowRoutingRequest({
      requestRef: createConversationRequestRef({
        id: 'req-readiness',
        content,
      }),
      signalProfile: routed.signalProfile,
      legacyIntent: routed.intent,
      workspacePath: '/workspace',
      contextRefKinds: ['workspace_path'],
      availableAgents: [
        {
          agentId: 'agent-docs',
          label: 'Docs Agent',
          role: 'writer',
          capabilities: ['workspace.read'],
          preferredTopologies: ['orchestrator_worker'],
          toolPolicyHints: [],
          contextRequirements: ['workspace_path'],
        },
      ],
      providerId: 'openai',
      modelId: 'gpt-5.5',
      structuredJudgement: structured,
    });
    const readiness = WorkflowRouting.fromSnapshot(routingRequest).routeReadiness();

    expect(readiness.hasWorkspacePath()).toBe(true);
    expect(readiness.usesStructuredJudgement()).toBe(true);
    expect(readiness.missingContextKinds()).toEqual(['target_files']);
    expect(readiness.toSnapshot()).toEqual({
      requestRefId: 'req-readiness',
      hasWorkspacePath: true,
      usesStructuredJudgement: true,
      availableContextKinds: ['workspace_path'],
      requiredContextKinds: ['workspace_path', 'target_files'],
      missingContextKinds: ['target_files'],
      availableAgentIds: ['agent-docs'],
      providerId: 'openai',
      modelId: 'gpt-5.5',
    });
  });

  it('creates a request ref and routes structured status requests', () => {
    expect(
      useCase.conduct({
        content: '지금 작업 상태 알려줘',
        requestRefId: 'req-1',
        structuredJudgement: judgement({
          primaryIntent: 'inspect_status',
          recommendedModelTier: 'small',
          confidence: 0.91,
          reasoning: 'The user asks for current work status.',
        }),
      }),
    ).toEqual(
      expect.objectContaining({
        intent: expect.objectContaining({ kind: 'reply_requested' }),
        route: 'status_query',
        routeContract: expect.objectContaining({
          routeKind: 'status_query',
          topology: 'direct',
          modelSelection: expect.objectContaining({ tier: 'small' }),
        }),
        requestRef: { id: 'req-1', label: '요청', excerpt: '지금 작업 상태 알려줘' },
      }),
    );
  });

  it('exposes instruction signals separately from the legacy intent classification', () => {
    const routed = useCase.conduct({
      content: '코드는 수정하지 말고 프론트엔드 대시보드 시안 대안을 먼저 제안해줘',
      requestRefId: 'req-signal-profile',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'plan',
        actionAuthority: 'plan_only',
        complexity: 'compound',
        requiredCapabilities: ['ui.design.options'],
        confidence: 0.9,
        reasoning: 'No-write UI design planning request.',
      }),
    });

    expect(routed.intent).toEqual(
      expect.objectContaining({
        kind: 'reply_requested',
        writePermission: 'denied',
      }),
    );
    expect(routed.signalProfile.authorityHints).toContainEqual(
      expect.objectContaining({
        kind: 'write_denied',
      }),
    );
    expect(routed.signalProfile.surface).toEqual(
      expect.objectContaining({
        writeAuthority: 'denied',
        targetType: 'ui',
      }),
    );
    expect(routed.signalProfile.targetHints).toContainEqual(
      expect.objectContaining({
        kind: 'ui',
      }),
    );
    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'design_alternative_gallery',
      }),
    );
  });

  it('routes workspace change to an executable edit contract when a workspace path is available', () => {
    const routed = useCase.conduct({
      content: 'README 문서를 작성해줘',
      requestRefId: 'req-2',
      workspacePath: '/workspace',
    });
    expect(routed.route).toBe('workspace_edit_plan');
    expect(routed.routeContract).toEqual(
      expect.objectContaining({
        routeKind: 'workspace_edit_plan',
        topology: 'evaluator_optimizer',
        toolPolicy: expect.objectContaining({ workspaceEdit: 'enabled' }),
        contextPlan: expect.objectContaining({ requiredKinds: ['workspace_path'] }),
      }),
    );
    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'permission_gate',
        permission: 'workspace.edit',
        recommendedAction: 'resume_without_approval',
      }),
    );

    expect(
      useCase.conduct({
        content: 'README 문서를 작성해줘',
        requestRefId: 'req-3',
      }).route,
    ).toBe('context_request');
  });

  it('keeps bounded reply content out of the workspace even when wording and judgement imply an edit', () => {
    const routed = useCase.conduct({
      content: '문서 초안을 작성해 주세요',
      purposeHint: 'compose_bounded_content',
      effectHint: 'reply_only',
      requestRefId: 'req-bounded-reply-content',
      workspacePath: '/workspace',
      hasWriteAccess: true,
      structuredJudgement: judgement({
        primaryIntent: 'edit_workspace',
        workflowTopology: 'orchestrator_worker',
        actionAuthority: 'write_granted',
        requiredCapabilities: ['workspace.edit.proposal'],
        requiredContextKinds: ['workspace_path'],
      }),
    });

    expect(routed).toEqual(
      expect.objectContaining({
        intent: expect.objectContaining({
          kind: 'reply_requested',
          writePermission: 'denied',
        }),
        route: 'model_response',
        routeContract: expect.objectContaining({
          routeKind: 'model_response',
          topology: 'direct',
          toolPolicy: expect.objectContaining({ workspaceEdit: 'disabled' }),
          approvalPolicy: { required: false },
        }),
      }),
    );
    expect(routed.routeContract.contextPlan.requiredKinds).toEqual([]);
    expect(routed.routeContract.governanceOutcome).toEqual(
      expect.objectContaining({
        allowed: true,
        status: 'ready',
      }),
    );
  });

  it('preserves lexical workspace routing when bounded reply hints are absent', () => {
    const routed = useCase.conduct({
      content: 'README 문서를 작성해줘',
      requestRefId: 'req-absent-bounded-reply-hints',
      workspacePath: '/workspace',
    });

    expect(routed).toEqual(
      expect.objectContaining({
        intent: expect.objectContaining({
          kind: 'workspace_change_requested',
          writePermission: 'granted',
        }),
        route: 'workspace_edit_plan',
        routeContract: expect.objectContaining({
          routeKind: 'workspace_edit_plan',
          topology: 'evaluator_optimizer',
          toolPolicy: expect.objectContaining({ workspaceEdit: 'enabled' }),
        }),
      }),
    );
  });

  it('routes frontend screen implementation to workspace edit when a workspace path is available', () => {
    expect(
      useCase.conduct({
        content: '현재 harness와 observer metric을 보여주는 운영용 React 화면을 만들어줘',
        requestRefId: 'req-ui',
        workspacePath: '/workspace',
      }).route,
    ).toBe('workspace_edit_plan');
  });

  it('routes complete-the-draft UI work to workspace edit when a workspace path is available', () => {
    expect(
      useCase.conduct({
        content:
          'apps/web/metrix-observer 안의 현재 초안을 기준으로 Harness/Observer Metrics 운영 앱을 완성해줘',
        requestRefId: 'req-metrix',
        workspacePath: '/workspace',
      }).route,
    ).toBe('workspace_edit_plan');
  });

  it('routes no-write planning requests to model response even with a workspace path', () => {
    expect(
      useCase.conduct({
        content: '코드는 수정하지 말고 구현 계획만 설명해줘',
        requestRefId: 'req-plan',
        workspacePath: '/workspace',
      }).route,
    ).toBe('model_response');
  });

  it('routes agent configuration changes through approval-aware configuration contracts', () => {
    const routed = useCase.conduct({
      content: '리뷰 route의 기본 agent 모델 설정을 strong으로 바꾸는 프리셋을 제안해줘',
      requestRefId: 'req-agent-config',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'configure_agent',
        workflowTopology: 'configuration_update',
        actionAuthority: 'configuration_after_approval',
        complexity: 'compound',
        needsHumanDecision: true,
        requiredCapabilities: ['agent.configure.proposal'],
        recommendedModelTier: 'strong',
        confidence: 0.9,
        reasoning: 'Agent/model/tool setting change request.',
      }),
    });
    expect(routed.intent.kind).toBe('reply_requested');
    expect(routed.route).toBe('agent_configuration');
    expect(routed.routeContract).toEqual(
      expect.objectContaining({
        routeKind: 'agent_configuration',
        topology: 'configuration_update',
        approvalPolicy: expect.objectContaining({
          required: true,
          approvalKind: 'agent_config',
        }),
      }),
    );
    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'permission_gate',
        permission: 'agent.configure',
        approvalKind: 'agent_config',
        recommendedAction: 'promote_to_approval',
      }),
    );
  });

  it('routes failed run retry requests to failure recovery', () => {
    const routed = useCase.conduct({
      content: '방금 실패한 run을 원인 확인 후 재시도해줘',
      requestRefId: 'req-retry',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'recover_failure',
        workflowTopology: 'chain',
        actionAuthority: 'read_only',
        complexity: 'compound',
        requiredCapabilities: ['workflow.inspect', 'workflow.retry'],
        requiredContextKinds: ['run_trace'],
        confidence: 0.9,
        reasoning: 'Failure recovery route should be selected by structured judgement.',
      }),
    });
    expect(routed.intent.kind).toBe('reply_requested');
    expect(routed.route).toBe('failure_recovery');
    expect(routed.routeContract.contextPlan.requiredKinds).toContain('run_trace');
  });

  it('keeps no-write requests read-only or plan-only', () => {
    const routed = useCase.conduct({
      content: '코드는 수정하지 말고 보안 위험만 리뷰해줘',
      requestRefId: 'req-no-write',
      workspacePath: '/workspace',
    });
    expect(routed.intent.writePermission).toBe('denied');
    expect(routed.routeContract.toolPolicy.workspaceEdit).toBe('disabled');
    expect(routed.routeContract.approvalPolicy.required).toBe(false);
  });

  it('keeps continuation phrases on the original work route and adds continuation context', () => {
    const routed = useCase.conduct({
      content: '아까 하던 작업을 이어서 진행해줘',
      requestRefId: 'req-continue',
      workspacePath: '/workspace',
    });
    expect(routed.intent.kind).toBe('workspace_change_requested');
    expect(routed.continuationSignal).toEqual(
      expect.objectContaining({
        present: true,
        scopeHint: 'previous_session',
      }),
    );
    expect(routed.route).toBe('workspace_edit_plan');
    expect(routed.routeContract.contextPlan.optionalKinds).toContain('session_continuation');
  });

  it('routes explicit run continuation to workflow management', () => {
    const routed = useCase.conduct({
      content: '승인 대기 중인 run을 재개해줘',
      requestRefId: 'req-run-continue',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'manage_workflow',
        workflowTopology: 'chain',
        actionAuthority: 'read_only',
        complexity: 'compound',
        requiredCapabilities: ['workflow.inspect', 'workflow.transition'],
        requiredContextKinds: ['session_continuation'],
        confidence: 0.9,
        reasoning: 'Workflow management route should be selected by structured judgement.',
      }),
    });
    expect(routed.intent.kind).toBe('reply_requested');
    expect(routed.continuationSignal).toEqual(
      expect.objectContaining({
        present: true,
        scopeHint: 'active_run',
      }),
    );
    expect(routed.route).toBe('workflow_management');
    expect(routed.routeContract.topology).toBe('chain');
    expect(routed.routeContract.contextPlan.requiredKinds).toContain('session_continuation');
  });

  it('routes high-risk workspace edits through human interrupt approval', () => {
    const routed = useCase.conduct({
      content: '인증 로직을 수정하고 프로덕션 배포 설정도 바꿔줘',
      requestRefId: 'req-high-risk',
      workspacePath: '/workspace',
    });
    expect(routed.route).toBe('workspace_edit_plan');
    expect(routed.routeContract.topology).toBe('human_interrupt');
    expect(routed.routeContract.toolPolicy.workspaceEdit).toBe('approval_required');
    expect(routed.routeContract.approvalPolicy).toEqual(
      expect.objectContaining({
        required: true,
        approvalKind: 'high_risk',
      }),
    );
    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'permission_gate',
        approvalKind: 'high_risk',
      }),
    );
  });

  it('materializes frontend design exploration as image alternatives and user-selectable control surfaces', () => {
    const routed = useCase.conduct({
      content: '프론트엔드 검색 필터 기능에 대한 디자인 시안 3가지를 이미지 형태로 제공해줘',
      requestRefId: 'req-design-options',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'plan',
        workflowTopology: 'orchestrator_worker',
        actionAuthority: 'plan_only',
        complexity: 'compound',
        requiredCapabilities: ['ui.design.options'],
        confidence: 0.9,
        reasoning: 'The request asks for frontend design alternatives as image artifacts.',
      }),
    });

    expect(routed.routeContract.controlPlane.artifactExpectations).toContainEqual(
      expect.objectContaining({
        kind: 'image',
        count: 3,
        producedBy: 'ui_designer_subagent',
      }),
    );
    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'design_alternative_gallery',
        alternativeCount: 3,
        presentation: 'image_gallery',
        recommendedAction: 'apply_scope_change',
      }),
    );
  });

  it('opens a clarification surface for broad planning requests before implementation is fixed', () => {
    const routed = useCase.conduct({
      content: '프론트엔드 대시보드 개선 계획을 구체적으로 수립해줘',
      requestRefId: 'req-ui-plan',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'plan',
        actionAuthority: 'plan_only',
        complexity: 'compound',
        confidence: 0.88,
        reasoning: 'Broad UI planning request needs clarification before execution scope is fixed.',
      }),
    });

    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'clarification_request',
        coordinationKind: 'context_request',
        recommendedAction: 'request_context',
      }),
    );
  });

  it('routes context-only requests to context request', () => {
    const routed = useCase.conduct({
      content: '@mission 자료와 RAG 컨텍스트를 찾아서 요약해줘',
      requestRefId: 'req-context',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'request_context',
        actionAuthority: 'read_only',
        needsMoreContext: true,
        requiredCapabilities: ['context.retrieve'],
        requiredContextKinds: ['context_ref'],
        confidence: 0.89,
        reasoning: 'The user asks to retrieve and summarize provided context.',
      }),
    });
    expect(routed.route).toBe('context_request');
    expect(routed.routeContract.toolPolicy.webSearch).toBe('allowed');
  });

  it('keeps review requests on a parallel review topology', () => {
    const routed = useCase.conduct({
      content: '이 diff의 보안과 회귀 위험을 리뷰해줘',
      requestRefId: 'req-review',
      workspacePath: '/workspace',
      structuredJudgement: judgement({
        primaryIntent: 'review',
        workflowTopology: 'parallel',
        actionAuthority: 'plan_only',
        complexity: 'compound',
        risk: 'medium',
        requiredCapabilities: ['review.structured', 'quality.evaluate'],
        requiredContextKinds: ['target_diff_or_files'],
        recommendedModelTier: 'strong',
        confidence: 0.9,
        reasoning: 'Review route should be selected by structured judgement.',
      }),
    });
    expect(routed.intent.kind).toBe('reply_requested');
    expect(routed.route).toBe('model_response');
    expect(routed.routeContract.topology).toBe('parallel');
    expect(routed.routeContract.contextPlan.requiredKinds).toContain('target_diff_or_files');
  });

  it('uses evaluator optimizer for bounded document workspace edits', () => {
    const routed = useCase.conduct({
      content: 'README 문서를 업데이트해줘',
      requestRefId: 'req-doc-edit',
      workspacePath: '/workspace',
    });
    expect(routed.route).toBe('workspace_edit_plan');
    expect(routed.routeContract.topology).toBe('evaluator_optimizer');
  });

  it('routes approval answers to approval flow', () => {
    const routed = useCase.conduct({
      content: '방금 승인 요청은 거부해줘',
      requestRefId: 'req-approval-reject',
      workspacePath: '/workspace',
    });
    expect(routed.route).toBe('approval_flow');
    expect(routed.routeContract.topology).toBe('human_interrupt');
  });

  it('can compile an LLM structured judgement into the governed route contract', () => {
    const requestRef = { id: 'req-llm', label: '요청', excerpt: 'UI를 검토하고 수정해줘' };
    const judgement = {
      primaryIntent: 'edit_workspace',
      workflowTopology: 'orchestrator_worker',
      actionAuthority: 'write_granted',
      complexity: 'compound',
      risk: 'medium',
      needsHumanDecision: false,
      needsMoreContext: false,
      selectedAgentIds: ['frontend-agent'],
      requiredCapabilities: ['workspace.edit.proposal'],
      requiredContextKinds: ['workspace_path'],
      recommendedModelTier: 'strong',
      confidence: 0.91,
      reasoning: 'UI workspace edit request with sufficient workspace context.',
    } as const;
    const route = routeForLlmRouteJudgement({ judgement, hasWorkspacePath: true });
    const contract = compileAgentWorkflowRouteContract({
      intent: useCase.conduct({
        content: 'apps/web 화면을 검토하고 수정해줘',
        requestRefId: requestRef.id,
        workspacePath: '/workspace',
      }).intent,
      route,
      requestRef,
      workspacePath: '/workspace',
      classifier: 'llm_structured',
      judgement,
    });

    expect(route).toBe('workspace_edit_plan');
    expect(contract).toEqual(
      expect.objectContaining({
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        modelSelection: expect.objectContaining({ tier: 'strong' }),
        trace: expect.objectContaining({ classifier: 'llm_structured' }),
      }),
    );
  });

  it('uses structured judgement as the primary route input when provided', () => {
    const routed = useCase.conduct({
      content: '프론트엔드 화면 방향을 잡아줘',
      requestRefId: 'req-structured-primary',
      workspacePath: '/workspace',
      providerId: 'codex',
      modelId: 'gpt-5.5',
      availableAgents: [
        {
          agentId: 'frontend-agent',
          label: 'Frontend Agent',
          role: 'front',
          capabilities: ['workspace.edit.proposal'],
          preferredTopologies: ['orchestrator_worker'],
          toolPolicyHints: ['guided'],
          contextRequirements: ['workspace_path'],
        },
      ],
      structuredJudgement: {
        primaryIntent: 'edit_workspace',
        workflowTopology: 'orchestrator_worker',
        actionAuthority: 'write_after_approval',
        complexity: 'compound',
        risk: 'medium',
        needsHumanDecision: true,
        needsMoreContext: false,
        selectedAgentIds: ['frontend-agent'],
        requiredCapabilities: ['workspace.edit.proposal'],
        requiredContextKinds: ['workspace_path'],
        recommendedModelTier: 'strong',
        confidence: 0.89,
        reasoning:
          'The request is phrased softly, but asks for frontend work that should become a workspace edit plan.',
      },
    });

    expect(routed.route).toBe('workspace_edit_plan');
    expect(routed.routeContract).toEqual(
      expect.objectContaining({
        routeKind: 'workspace_edit_plan',
        topology: 'human_interrupt',
        modelSelection: expect.objectContaining({ tier: 'strong' }),
        selectedAgents: [expect.objectContaining({ agentId: 'frontend-agent' })],
        trace: expect.objectContaining({
          confidence: 0.89,
          reasoning: expect.stringContaining('frontend work'),
        }),
      }),
    );
    expect(routed.routeContract.modelSelection).toEqual(
      expect.objectContaining({
        providerId: 'codex',
        modelId: 'gpt-5.5',
      }),
    );
    expect(routed.routeContract.controlPlane.surfaces).toContainEqual(
      expect.objectContaining({
        kind: 'permission_gate',
        recommendedAction: 'promote_to_approval',
      }),
    );
  });

  it('falls back to a capability-matched agent when the LLM selected agent is unavailable', () => {
    const requestRef = { id: 'req-agent-fallback', label: '요청', excerpt: 'UI 수정' };
    const judgement = {
      primaryIntent: 'edit_workspace',
      workflowTopology: 'orchestrator_worker',
      actionAuthority: 'write_granted',
      complexity: 'compound',
      risk: 'medium',
      needsHumanDecision: false,
      needsMoreContext: false,
      selectedAgentIds: ['missing-agent'],
      requiredCapabilities: ['workspace.edit.proposal'],
      requiredContextKinds: ['workspace_path'],
      recommendedModelTier: 'default',
      confidence: 0.84,
      reasoning: 'Workspace UI edit.',
    } as const;

    const contract = compileAgentWorkflowRouteContract({
      intent: useCase.conduct({
        content: 'React UI를 수정해줘',
        requestRefId: requestRef.id,
        workspacePath: '/workspace',
      }).intent,
      route: 'workspace_edit_plan',
      requestRef,
      workspacePath: '/workspace',
      availableAgents: [
        {
          agentId: 'frontend-agent',
          label: 'Frontend Agent',
          role: 'front',
          capabilities: ['workspace.edit.proposal'],
          preferredTopologies: ['orchestrator_worker'],
          toolPolicyHints: ['guided'],
          contextRequirements: ['front'],
        },
      ],
      judgement,
    });

    expect(contract.selectedAgents).toEqual([
      expect.objectContaining({
        agentId: 'frontend-agent',
        role: 'front',
      }),
    ]);
  });

  it('preserves externally supplied request refs', () => {
    expect(
      useCase.conduct({
        content: '설명해줘',
        requestRefId: 'req-new',
        requestRef: { id: 'req-existing', label: '기존 요청', excerpt: '설명' },
      }).requestRef,
    ).toEqual({ id: 'req-existing', label: '기존 요청', excerpt: '설명' });
  });

  it('keeps the legacy operation compatible and defaults governed routing to enforced', () => {
    const bundle = instructionRoutingUseCases();
    const input = {
      content: 'README 문서를 수정하기 전에 승인 받아줘',
      requestRefId: 'req-governed-default',
      workspacePath: '/workspace',
      hasWriteAccess: true,
      contextRefKinds: ['workspace_path'],
      structuredJudgement: judgement({
        primaryIntent: 'edit_workspace',
        workflowTopology: 'orchestrator_worker',
        actionAuthority: 'write_after_approval',
        needsHumanDecision: false,
        requiredContextKinds: ['workspace_path'],
      }),
    };
    const legacy = bundle.routeInstructionRequest.conduct(input);
    const governed = bundle.governedRouteInstructionRequest.conduct(input);

    expect(governed.route).toEqual(legacy);
    expect(Object.keys(legacy)).toEqual([
      'intent',
      'signalProfile',
      'continuationSignal',
      'route',
      'routeContract',
      'requestRef',
      'executionScope',
    ]);
    expect(governed.routeGovernance.posture).toEqual({ mode: 'enforced' });
    expect(governed.routeGovernance.evaluatedDecision.disposition).toBe('require_approval');
    expect(governed.routeGovernance.effectiveDecision).toEqual(
      governed.routeGovernance.evaluatedDecision,
    );
    expect(governed.routeGovernance.wouldBlock).toBe(false);
  });

  it('makes development-open observable without relaxing ordinary workspace approval', () => {
    const bundle = instructionRoutingUseCases({
      routeGovernancePosture: { mode: 'development_open' },
    });
    const governed = bundle.governedRouteInstructionRequest.conduct({
      content: 'README 문서를 수정하기 전에 승인 받아줘',
      requestRefId: 'req-governed-open',
      workspacePath: '/workspace',
      hasWriteAccess: true,
      contextRefKinds: ['workspace_path'],
      structuredJudgement: judgement({
        primaryIntent: 'edit_workspace',
        workflowTopology: 'orchestrator_worker',
        actionAuthority: 'write_after_approval',
        needsHumanDecision: false,
        requiredContextKinds: ['workspace_path'],
      }),
    });

    expect(governed.routeGovernance.posture).toEqual({ mode: 'development_open' });
    expect(governed.routeGovernance.evaluatedDecision.disposition).toBe('require_approval');
    expect(governed.routeGovernance.effectiveDecision.disposition).toBe('require_approval');
    expect(governed.routeGovernance.effectiveDecision.authority).toBe(
      governed.routeGovernance.evaluatedDecision.authority,
    );
    expect(governed.routeGovernance.effectiveDecision.routeContract).toEqual(
      governed.routeGovernance.evaluatedDecision.routeContract,
    );
    expect(governed.routeGovernance.effectiveDecision.routeContract.toolPolicy.workspaceEdit).toBe(
      'approval_required',
    );
    expect(governed.routeGovernance.effectiveDecision.routeContract.approvalPolicy).toEqual(
      expect.objectContaining({
        required: true,
        approvalKind: 'workspace_edit',
      }),
    );
    expect(governed.routeGovernance.wouldBlock).toBe(false);
    expect(governed.routeGovernance.ruleEvaluations).toContainEqual(
      expect.objectContaining({
        ruleId: 'ordinary-workspace-edit-approval',
        hardSafety: false,
        wouldBlock: false,
      }),
    );
  });

  it('keeps hard and non-ready routing identical in enforced and development-open modes', () => {
    const cases = [
      {
        label: 'blocked write access',
        input: {
          content: 'README 문서를 수정해줘',
          requestRefId: 'req-posture-blocked',
          workspacePath: '/workspace',
          hasWriteAccess: false,
          structuredJudgement: judgement({
            primaryIntent: 'edit_workspace',
            actionAuthority: 'write_granted',
          }),
        },
        disposition: 'block',
      },
      {
        label: 'missing context',
        input: {
          content: 'README 문서를 수정해줘',
          requestRefId: 'req-posture-context',
          workspacePath: '/workspace',
          hasWriteAccess: true,
          structuredJudgement: judgement({
            primaryIntent: 'edit_workspace',
            actionAuthority: 'write_granted',
            requiredContextKinds: ['workspace_path', 'target_files'],
          }),
        },
        disposition: 'require_context',
      },
      {
        label: 'high risk',
        input: {
          content: '인증 설정을 변경하고 배포해줘',
          requestRefId: 'req-posture-risk',
          workspacePath: '/workspace',
          hasWriteAccess: true,
          contextRefKinds: ['workspace_path'],
          structuredJudgement: judgement({
            primaryIntent: 'edit_workspace',
            actionAuthority: 'write_granted',
            risk: 'high',
            requiredContextKinds: ['workspace_path'],
          }),
        },
        disposition: 'require_approval',
      },
      {
        label: 'agent configuration',
        input: {
          content: '에이전트 설정을 변경해줘',
          requestRefId: 'req-posture-config',
          workspacePath: '/workspace',
          hasWriteAccess: true,
          structuredJudgement: judgement({
            primaryIntent: 'configure_agent',
            workflowTopology: 'configuration_update',
            actionAuthority: 'write_granted',
          }),
        },
        disposition: 'require_approval',
      },
      {
        label: 'failure review',
        input: {
          content: '실패한 실행을 복구해줘',
          requestRefId: 'req-posture-review',
          structuredJudgement: judgement({
            primaryIntent: 'recover_failure',
            actionAuthority: 'read_only',
            needsHumanDecision: true,
          }),
        },
        disposition: 'require_review',
      },
    ] as const;
    const enforced = instructionRoutingUseCases({
      routeGovernancePosture: { mode: 'enforced' },
    });
    const developmentOpen = instructionRoutingUseCases({
      routeGovernancePosture: { mode: 'development_open' },
    });

    for (const routeCase of cases) {
      const strict = enforced.governedRouteInstructionRequest.conduct(routeCase.input);
      const observed = developmentOpen.governedRouteInstructionRequest.conduct(routeCase.input);
      expect(strict.routeGovernance.evaluatedDecision.disposition, routeCase.label).toBe(
        routeCase.disposition,
      );
      expect(strict.routeGovernance.effectiveDecision, routeCase.label).toEqual(
        strict.routeGovernance.evaluatedDecision,
      );
      expect(observed.routeGovernance.evaluatedDecision, routeCase.label).toEqual(
        strict.routeGovernance.evaluatedDecision,
      );
      expect(observed.routeGovernance.effectiveDecision, routeCase.label).toEqual(
        strict.routeGovernance.effectiveDecision,
      );
      expect(observed.routeGovernance.ruleEvaluations, routeCase.label).toEqual(
        strict.routeGovernance.ruleEvaluations,
      );
      expect(observed.routeGovernance.wouldBlock, routeCase.label).toBe(false);
    }
  });

  it('rejects unknown posture at the owner composition boundary', () => {
    expect(() =>
      instructionRoutingUseCases({
        routeGovernancePosture: { mode: 'warn' } as never,
      }),
    ).toThrow('conversation_route_governance_posture_invalid');
  });
});
