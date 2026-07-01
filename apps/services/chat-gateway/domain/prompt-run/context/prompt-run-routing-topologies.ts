import type {
  PromptRunWorkflowTopologyDescriptor,
} from './prompt-run-routing-context-types.js';

export function defaultWorkflowTopologies(): readonly PromptRunWorkflowTopologyDescriptor[] {
  return [
    { id: 'direct', routeKinds: ['status_query', 'model_response', 'context_request'], description: '단일 응답 또는 조회' },
    { id: 'chain', routeKinds: ['workflow_management', 'failure_recovery'], description: '순차적 점검과 응답' },
    { id: 'parallel', routeKinds: ['model_response'], description: '다관점 리뷰와 합의' },
    { id: 'orchestrator_worker', routeKinds: ['workspace_edit_plan'], description: '작업 분해와 sub-agent 위임' },
    { id: 'evaluator_optimizer', routeKinds: ['workspace_edit_plan'], description: '초안 생성 후 평가/개선' },
    { id: 'human_interrupt', routeKinds: ['approval_flow', 'workspace_edit_plan', 'failure_recovery'], description: '승인 또는 사용자 결정 필요' },
    { id: 'configuration_update', routeKinds: ['agent_configuration'], description: '설정 변경 제안과 승인' },
  ];
}
