import type {
  ConversationInstructionRoute,
} from '../snapshot/prompt-run-conversation-snapshots.js';

export type PromptRuntimeRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type PromptContextIntent =
  | 'workspace_edit'
  | 'status_query'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type PromptRouteAnswerTargetKind =
  | 'status_report'
  | 'workspace_edit_approval'
  | 'context_negotiation'
  | 'approval_resolution'
  | 'agent_configuration_proposal'
  | 'workflow_control_response'
  | 'failure_recovery_response'
  | 'model_reply';

export class PromptRouteAnswerTarget {
  private constructor(readonly kind: PromptRouteAnswerTargetKind) {}

  static fromPromptRoute(route: PromptRouteAnswerTargetSource): PromptRouteAnswerTarget {
    return route.answerTarget();
  }

  static fromRuntimeRoute(route: PromptRuntimeRoute): PromptRouteAnswerTarget {
    if (route === 'status_query') {
      return new PromptRouteAnswerTarget('status_report');
    }
    if (route === 'workspace_edit_plan') {
      return new PromptRouteAnswerTarget('workspace_edit_approval');
    }
    if (route === 'context_request') {
      return new PromptRouteAnswerTarget('context_negotiation');
    }
    if (route === 'approval_flow') {
      return new PromptRouteAnswerTarget('approval_resolution');
    }
    if (route === 'agent_configuration') {
      return new PromptRouteAnswerTarget('agent_configuration_proposal');
    }
    if (route === 'workflow_management') {
      return new PromptRouteAnswerTarget('workflow_control_response');
    }
    if (route === 'failure_recovery') {
      return new PromptRouteAnswerTarget('failure_recovery_response');
    }
    return new PromptRouteAnswerTarget('model_reply');
  }
}

export interface PromptRouteAnswerTargetSource {
  answerTarget(): PromptRouteAnswerTarget;
}

export class PromptRoute {
  private constructor(private readonly route: ConversationInstructionRoute) {}

  static fromConversationRoute(route: ConversationInstructionRoute): PromptRoute {
    return new PromptRoute(route);
  }

  conversationRoute(): ConversationInstructionRoute {
    return this.route;
  }

  runtimeRoute(): PromptRuntimeRoute {
    return this.route;
  }

  contextIntent(): PromptContextIntent {
    const runtimeRoute = this.runtimeRoute();
    return runtimeRoute === 'workspace_edit_plan' ? 'workspace_edit' : runtimeRoute;
  }

  answerTarget(): PromptRouteAnswerTarget {
    return PromptRouteAnswerTarget.fromRuntimeRoute(this.runtimeRoute());
  }

  label(): string {
    switch (this.route) {
      case 'workspace_edit_plan': return '워크스페이스 파일 작성';
      case 'status_query': return '작업 상태 보고';
      case 'context_request': return '컨텍스트 보강 요청';
      case 'approval_flow': return '승인 처리';
      case 'agent_configuration': return '에이전트 설정 제안';
      case 'workflow_management': return '워크플로 관리';
      case 'failure_recovery': return '실패 복구';
      default: return '모델 응답 생성';
    }
  }
}
