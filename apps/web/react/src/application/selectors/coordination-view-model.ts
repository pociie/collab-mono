import type {
  AgentCoordinationProposalDto,
  CoordinationRequestDto,
  CoordinationResolutionActionDto,
  AdjustmentProposalDto,
  WorkflowArtifactExpectationDto,
  WorkflowControlSurfaceDto,
} from '../../lib/chat-client/chat-session-contract.js';

export interface CoordinationActionViewModel {
  id: CoordinationResolutionActionDto;
  label: string;
  tone: 'primary' | 'neutral' | 'danger' | 'warning';
  approved: boolean;
}

export interface AgentProposalViewModel {
  id: string;
  agentLabel: string;
  stance: AgentCoordinationProposalDto['stance'];
  stanceLabel: string;
  confidenceLabel: string;
  rationale: string;
  chips: string[];
}

export interface CoordinationViewModel {
  id: string;
  kind: CoordinationRequestDto['kind'];
  kindLabel: string;
  status: CoordinationRequestDto['status'];
  title: string;
  summary: string;
  decisionLabel: string;
  recommendedAction: CoordinationResolutionActionDto;
  recommendedActionLabel: string;
  proposals: AgentProposalViewModel[];
  responseCount: number;
  actions: CoordinationActionViewModel[];
  adjustment?: AdjustmentProposalDto;
  controlSurface?: WorkflowControlSurfaceDto;
  artifactExpectations?: readonly WorkflowArtifactExpectationDto[];
  updatedAt: number;
}

const KIND_LABEL: Record<CoordinationRequestDto['kind'], string> = {
  permission_gate: '권한 조정',
  context_request: '컨텍스트 요청',
  agent_disagreement: '의견 불일치',
  scope_adjustment: '범위 조정',
  tool_policy_adjustment: '도구 정책',
  handoff_review: '핸드오프 검토',
};

const STANCE_LABEL: Record<AgentCoordinationProposalDto['stance'], string> = {
  approve: '동의',
  reject: '거절',
  request_context: '컨텍스트 필요',
  modify_scope: '범위 수정',
  defer: '보류',
};

const ACTION_LABEL: Record<CoordinationResolutionActionDto, string> = {
  promote_to_approval: '승인으로 진행',
  apply_scope_change: '범위 수정 반영',
  request_context: '추가 정보 요청',
  resume_without_approval: '승인 없이 재개',
  reject_and_cancel: '거절하고 중단',
};

const DECISION_LABEL: Record<CoordinationRequestDto['requiredDecision'], string> = {
  user: '사용자 결정',
  orchestrator: 'Orchestrator 결정',
  quorum: 'Quorum 결정',
  single_agent: '단일 agent 결정',
};

function actionTone(action: CoordinationResolutionActionDto): CoordinationActionViewModel['tone'] {
  if (action === 'reject_and_cancel') return 'danger';
  if (action === 'request_context' || action === 'apply_scope_change') return 'warning';
  if (action === 'promote_to_approval') return 'primary';
  return 'neutral';
}

function actionOptionsFor(coordination: CoordinationRequestDto): CoordinationActionViewModel[] {
  const recommended = coordination.recommendedAction;
  const ids = new Set<CoordinationResolutionActionDto>([
    recommended,
    'request_context',
    'apply_scope_change',
    'reject_and_cancel',
  ]);
  if (coordination.kind === 'permission_gate') ids.add('promote_to_approval');
  if (coordination.kind === 'context_request') ids.add('request_context');
  return [...ids].map(id => ({
    id,
    label: ACTION_LABEL[id],
    tone: actionTone(id),
    approved: id !== 'reject_and_cancel',
  }));
}

function proposalViewModel(proposal: AgentCoordinationProposalDto): AgentProposalViewModel {
  return {
    id: proposal.id,
    agentLabel: proposal.agentLabel,
    stance: proposal.stance,
    stanceLabel: STANCE_LABEL[proposal.stance],
    confidenceLabel: `${Math.round(proposal.confidence * 100)}%`,
    rationale: proposal.rationale,
    chips: [
      ...(proposal.requestedPermissions ?? []),
      ...(proposal.risks ?? []),
    ].slice(0, 5),
  };
}

export function coordinationViewModel(coordination: CoordinationRequestDto): CoordinationViewModel {
  return {
    id: coordination.id,
    kind: coordination.kind,
    kindLabel: KIND_LABEL[coordination.kind],
    status: coordination.status,
    title: coordination.title,
    summary: coordination.summary,
    decisionLabel: DECISION_LABEL[coordination.requiredDecision],
    recommendedAction: coordination.recommendedAction,
    recommendedActionLabel: ACTION_LABEL[coordination.recommendedAction],
    proposals: coordination.proposals.map(proposalViewModel),
    responseCount: coordination.responses.length,
    actions: actionOptionsFor(coordination),
    adjustment: coordination.adjustment,
    controlSurface: coordination.controlSurface,
    artifactExpectations: coordination.artifactExpectations,
    updatedAt: coordination.updatedAt,
  };
}

export function activeCoordinationViewModels(
  coordinations: Iterable<CoordinationRequestDto>,
): CoordinationViewModel[] {
  return [...coordinations]
    .filter(coordination => coordination.status === 'open')
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(coordinationViewModel);
}
