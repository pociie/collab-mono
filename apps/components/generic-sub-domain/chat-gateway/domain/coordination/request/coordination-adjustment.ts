import type {
  AdjustmentField,
  AdjustmentOption,
  AdjustmentProposal,
} from '@collab/engine';
import type {
  CoordinationRequest,
  CoordinationResolutionAction,
} from './coordination-conversation-snapshots.js';

export function coordinationWithDecisionSurface(coordination: CoordinationRequest): CoordinationRequest {
  return {
    ...coordination,
    adjustmentRequestId: coordination.adjustmentRequestId ?? `${coordination.id}-adjustment`,
    adjustment: coordination.adjustment ?? materializeCoordinationAdjustment(coordination),
  };
}

function materializeCoordinationAdjustment(coordination: CoordinationRequest): AdjustmentProposal {
  const surface = coordination.controlSurface;
  if (!surface) return defaultAdjustmentFor(coordination);
  const base = (input: {
    readonly category: AdjustmentProposal['category'];
    readonly type: string;
    readonly question: string;
    readonly interaction: AdjustmentProposal['interaction'];
  }): AdjustmentProposal => ({
    schemaVersion: 1,
    category: input.category,
    type: input.type,
    title: `${coordination.title} · 조정 응답`,
    question: input.question,
    rationale: coordination.summary,
    blocking: surface.blocking,
    interaction: input.interaction,
  });
  switch (surface.kind) {
    case 'design_alternative_gallery':
      return base({
        category: 'Design',
        type: 'design_alternative_gallery',
        question: 'Subagent가 제공한 디자인 시안 중 어떤 방향으로 진행할까요?',
        interaction: {
          kind: 'visual_select',
          options: Array.from({ length: surface.alternativeCount }, (_, index) =>
            designOption(coordination.id, index)
          ),
        },
      });
    case 'clarification_request':
      return base({
        category: 'Workflow',
        type: 'context_request',
        question: '작업을 계속하기 위해 필요한 추가 지침이나 컨텍스트를 입력해 주세요.',
        interaction: {
          kind: 'form',
          fields: surface.fields.map(field => ({
            id: field.id,
            label: field.label,
            input: field.input,
            required: field.required,
            options: field.options?.map(option => ({
              id: option.id,
              label: option.label,
            })),
          })) satisfies AdjustmentField[],
        },
      });
    case 'permission_gate':
      return base({
        category: 'Workflow',
        type: 'permission_gate',
        question: 'Subagent의 권한 또는 도구 사용 요청을 어떻게 처리할까요?',
        interaction: {
          kind: 'single_select',
          options: permissionOptions(),
        },
      });
    case 'scope_adjustment':
      return base({
        category: 'Workflow',
        type: 'scope_adjustment',
        question: 'Subagent가 제안한 작업 범위 조정 방식을 선택해 주세요.',
        interaction: {
          kind: 'single_select',
          options: scopeOptions(),
        },
      });
    case 'review_checklist':
      return base({
        category: 'QA',
        type: 'review_checklist',
        question: '검토 항목을 확인하고 후속 작업 방향을 결정해 주세요.',
        interaction: {
          kind: 'qa_review',
          items: surface.checklistItems.map((item, index) => ({
            id: `${surface.id}-review-${index + 1}`,
            label: item,
          })),
        },
      });
  }
}

function defaultAdjustmentFor(coordination: CoordinationRequest): AdjustmentProposal {
  return {
    schemaVersion: 1,
    category: 'Workflow',
    type: coordination.kind,
    title: `${coordination.title} · 조정 응답`,
    question: questionFor(coordination.kind),
    rationale: coordination.summary,
    blocking: true,
    interaction: defaultInteractionFor(coordination.kind),
  };
}

function defaultInteractionFor(
  kind: CoordinationRequest['kind'],
): AdjustmentProposal['interaction'] {
  switch (kind) {
    case 'context_request':
      return {
        kind: 'form',
        fields: [{
          id: 'context',
          label: '추가 지침',
          input: 'textarea',
          placeholder: '필요한 파일, 제약, 선호 방향, 제외할 범위를 입력해 주세요.',
          required: true,
        }],
      };
    case 'scope_adjustment':
      return { kind: 'single_select', options: scopeOptions() };
    case 'agent_disagreement':
      return { kind: 'single_select', options: disagreementOptions() };
    case 'handoff_review':
      return { kind: 'single_select', options: handoffReviewOptions() };
    case 'permission_gate':
    case 'tool_policy_adjustment':
      return { kind: 'single_select', options: permissionOptions() };
  }
}

function questionFor(kind: CoordinationRequest['kind']): string {
  switch (kind) {
    case 'context_request':
      return '작업을 계속하기 위해 필요한 추가 지침이나 컨텍스트를 입력해 주세요.';
    case 'scope_adjustment':
      return 'Subagent가 제안한 작업 범위 조정 방식을 선택해 주세요.';
    case 'agent_disagreement':
      return 'Agent 의견 차이를 해소하기 위해 어떤 방식으로 진행할까요?';
    case 'handoff_review':
      return '다음 agent에게 넘길 handoff 컨텍스트를 어떻게 처리할까요?';
    case 'permission_gate':
    case 'tool_policy_adjustment':
      return 'Subagent의 권한 또는 도구 사용 요청을 어떻게 처리할까요?';
  }
}

function option(
  id: CoordinationResolutionAction,
  label: string,
  description: string,
  impact: 'low' | 'medium' | 'high' = 'medium',
): AdjustmentOption {
  return {
    id,
    label,
    description,
    semantic: {
      role: 'choice',
      impact,
    },
  };
}

function permissionOptions(): AdjustmentOption[] {
  return [
    option('promote_to_approval', '승인 단계로 진행', '권한 요청을 사용자 승인 대기 큐로 보냅니다.'),
    option('apply_scope_change', '범위 줄이기', '더 작은 권한 또는 작업 범위로 조정합니다.'),
    option('request_context', '추가 정보 요청', '승인 전에 필요한 정보를 사용자에게 요청합니다.'),
    option('reject_and_cancel', '거절하고 중단', '요청된 권한 또는 도구 사용을 거절하고 작업을 중단합니다.', 'high'),
  ];
}

function scopeOptions(): AdjustmentOption[] {
  return [
    option('apply_scope_change', '범위 수정안 적용', 'Subagent가 제안한 더 좁은 작업 범위로 이어갑니다.'),
    option('request_context', '추가 정보 제공', '작업 범위를 정하기 전에 사용자 지침을 더 제공합니다.'),
    option('reject_and_cancel', '작업 중단', '현재 조정 요청과 연결된 작업을 중단합니다.', 'high'),
  ];
}

function disagreementOptions(): AdjustmentOption[] {
  return [
    option('request_context', '추가 판단 기준 제공', 'Agent 간 의견 차이를 줄이기 위한 기준을 입력합니다.'),
    option('apply_scope_change', '보수적 범위로 진행', '위험이 낮은 범위로 작업을 축소합니다.'),
    option('reject_and_cancel', '작업 중단', '합의되지 않은 작업을 중단합니다.', 'high'),
  ];
}

function handoffReviewOptions(): AdjustmentOption[] {
  return [
    option('request_context', '핸드오프 컨텍스트 보강', '다음 agent에게 넘길 파일, 목표, 제약을 보강합니다.'),
    option('resume_without_approval', '현재 컨텍스트로 진행', '추가 승인 없이 현재 handoff 정보로 진행합니다.'),
    option('reject_and_cancel', '작업 중단', 'handoff가 불충분한 작업을 중단합니다.', 'high'),
  ];
}

function designOption(coordinationId: string, index: number): AdjustmentOption {
  const ordinal = index + 1;
  return {
    id: `design_option_${ordinal}`,
    label: `시안 ${ordinal}`,
    description: `Subagent가 제공하는 ${ordinal}번째 프론트엔드 디자인 이미지 시안입니다.`,
    semantic: {
      role: 'choice',
      impact: 'medium',
    },
    artifacts: [{
      kind: 'image',
      id: `${coordinationId}-design-option-${ordinal}`,
      url: designPreviewUrl(index, coordinationId),
      label: `디자인 시안 ${ordinal}`,
      role: 'preview',
      alt: `프론트엔드 디자인 시안 ${ordinal}`,
    }],
  };
}

function designPreviewUrl(index: number, coordinationId: string): string {
  const label = encodeURIComponent(`Design option ${index + 1} ${coordinationId}`);
  const hue = ['2563eb', '0f766e', 'a16207'][index % 3] ?? '2563eb';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 208 136" role="img" aria-label="${label}"><rect width="208" height="136" rx="12" fill="#f7f8fb"/><rect x="14" y="14" width="180" height="108" rx="8" fill="#fff" stroke="#d7dce7"/><rect x="26" y="28" width="66" height="8" rx="4" fill="#172033"/><rect x="26" y="42" width="112" height="6" rx="3" fill="#d7dce7"/><rect x="148" y="28" width="34" height="14" rx="7" fill="#${hue}"/><rect x="26" y="60" width="156" height="12" rx="3" fill="#${hue}" opacity=".16"/><rect x="26" y="82" width="126" height="8" rx="3" fill="#${hue}" opacity=".16"/><text x="26" y="116" fill="#172033" font-family="Arial, sans-serif" font-size="7" font-weight="700">Option ${index + 1}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
