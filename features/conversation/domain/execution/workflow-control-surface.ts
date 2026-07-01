import type { AdjustmentField, AdjustmentOption, AdjustmentProposal } from '@collab/engine';
import type {
  CoordinationRequest,
  CoordinationRequestKind,
  CoordinationRequiredDecision,
  CoordinationResolutionAction,
} from './coordination-request.js';

export type WorkflowControlSurfaceKind =
  | 'design_alternative_gallery'
  | 'clarification_request'
  | 'permission_gate'
  | 'scope_adjustment'
  | 'review_checklist';

export type WorkflowArtifactKind =
  | 'image'
  | 'design_mockup'
  | 'document'
  | 'patch'
  | 'summary';

export interface WorkflowArtifactExpectation {
  readonly id: string;
  readonly kind: WorkflowArtifactKind;
  readonly title: string;
  readonly count: number;
  readonly required: boolean;
  readonly producedBy?: string;
  readonly acceptanceHint?: string;
}

export interface WorkflowControlAction {
  readonly id: CoordinationResolutionAction;
  readonly label: string;
  readonly description: string;
}

export interface BaseWorkflowControlSurface {
  readonly id: string;
  readonly kind: WorkflowControlSurfaceKind;
  readonly title: string;
  readonly summary: string;
  readonly blocking: boolean;
  readonly requiredDecision: CoordinationRequiredDecision;
  readonly recommendedAction: CoordinationResolutionAction;
  readonly coordinationKind: CoordinationRequestKind;
  readonly actions: readonly WorkflowControlAction[];
}

export interface DesignAlternativeSurface extends BaseWorkflowControlSurface {
  readonly kind: 'design_alternative_gallery';
  readonly artifactExpectationIds: readonly string[];
  readonly alternativeCount: number;
  readonly presentation: 'image_gallery';
  readonly selectionMode: 'single' | 'compare';
}

export interface ClarificationRequestSurface extends BaseWorkflowControlSurface {
  readonly kind: 'clarification_request';
  readonly fields: readonly {
    readonly id: string;
    readonly label: string;
    readonly input: 'text' | 'textarea' | 'select';
    readonly required: boolean;
    readonly options?: readonly { readonly id: string; readonly label: string }[];
  }[];
}

export interface PermissionGateSurface extends BaseWorkflowControlSurface {
  readonly kind: 'permission_gate';
  readonly permission: string;
  readonly approvalKind?: 'workspace_edit' | 'agent_config' | 'external_tool' | 'high_risk';
}

export interface ScopeAdjustmentSurface extends BaseWorkflowControlSurface {
  readonly kind: 'scope_adjustment';
  readonly proposedScope: 'plan_only' | 'bounded_write' | 'read_only';
}

export interface ReviewChecklistSurface extends BaseWorkflowControlSurface {
  readonly kind: 'review_checklist';
  readonly checklistItems: readonly string[];
}

export type WorkflowControlSurface =
  | DesignAlternativeSurface
  | ClarificationRequestSurface
  | PermissionGateSurface
  | ScopeAdjustmentSurface
  | ReviewChecklistSurface;

export interface WorkflowControlPlane {
  readonly artifactExpectations: readonly WorkflowArtifactExpectation[];
  readonly surfaces: readonly WorkflowControlSurface[];
  readonly defaultSurfaceId?: string;
}

const ACCEPT_REJECT_ACTIONS: readonly WorkflowControlAction[] = [
  {
    id: 'promote_to_approval',
    label: '수락하고 승인 단계로 진행',
    description: '현재 작업 제안을 승인 대기 흐름으로 연결합니다.',
  },
  {
    id: 'request_context',
    label: '추가 정보 요청',
    description: '실행 전에 필요한 지침이나 제약을 더 요청합니다.',
  },
  {
    id: 'reject_and_cancel',
    label: '거절하고 중단',
    description: '현재 제안된 작업을 중단합니다.',
  },
];

const DESIGN_SELECTION_ACTIONS: readonly WorkflowControlAction[] = [
  {
    id: 'apply_scope_change',
    label: '선택한 시안으로 진행',
    description: '선택한 디자인 방향을 후속 작업 범위에 반영합니다.',
  },
  {
    id: 'request_context',
    label: '디자인 조건 보강',
    description: '스타일, 사용자, 제약 등 추가 정보를 요청합니다.',
  },
  {
    id: 'reject_and_cancel',
    label: '시안 거절',
    description: '제안된 디자인 방향을 사용하지 않고 작업을 중단합니다.',
  },
];

type DesignAlternativeInput = {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly artifactExpectationIds: readonly string[];
  readonly alternativeCount: number;
};

type ClarificationInput = {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
};

type PermissionGateInput = {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly permission: string;
  readonly approvalKind?: PermissionGateSurface['approvalKind'];
  readonly recommendedAction?: CoordinationResolutionAction;
};

type ScopeAdjustmentInput = {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly proposedScope: ScopeAdjustmentSurface['proposedScope'];
};

const cloneAction = (action: WorkflowControlAction): WorkflowControlAction => ({ ...action });

const cloneActions = (
  actions: readonly WorkflowControlAction[],
): readonly WorkflowControlAction[] => actions.map(cloneAction);

const titleFor = (coordination: CoordinationRequest): string =>
  `${coordination.title} · 조정 응답`;

const option = (
  id: CoordinationResolutionAction,
  label: string,
  description: string,
  impact: 'low' | 'medium' | 'high' = 'medium',
): AdjustmentOption => ({
  id,
  label,
  description,
  semantic: {
    role: 'choice',
    impact,
  },
});

const designPreviewThemes = [
  {
    name: 'Operational Dense',
    bg: '#f7f8fb',
    panel: '#ffffff',
    accent: '#2563eb',
    muted: '#d7dce7',
    text: '#172033',
  },
  {
    name: 'Insight Split',
    bg: '#f4f7f5',
    panel: '#ffffff',
    accent: '#0f766e',
    muted: '#cad9d4',
    text: '#172b26',
  },
  {
    name: 'Review Focus',
    bg: '#f8f6f2',
    panel: '#fffefd',
    accent: '#a16207',
    muted: '#ddd3c1',
    text: '#2f2518',
  },
] as const;

const svgDataUrl = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const designPreviewUrl = (index: number, coordinationId: string): string => {
  const theme = designPreviewThemes[index % designPreviewThemes.length];
  const bars = index === 0
    ? ['M26 60h156v12H26z', 'M26 82h126v8H26z', 'M26 100h146v8H26z']
    : index === 1
      ? ['M26 62h70v54H26z', 'M106 62h76v18h-76z', 'M106 90h58v10h-58z', 'M106 108h70v8h-70z']
      : ['M26 60h156v22H26z', 'M34 96h42v32H34z', 'M84 96h42v32H84z', 'M134 96h42v32h-42z'];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 208 136" role="img" aria-label="${theme.name} ${coordinationId}">
      <rect width="208" height="136" rx="12" fill="${theme.bg}"/>
      <rect x="14" y="14" width="180" height="108" rx="8" fill="${theme.panel}" stroke="${theme.muted}" stroke-width="1.5"/>
      <rect x="26" y="28" width="66" height="8" rx="4" fill="${theme.text}" opacity=".92"/>
      <rect x="26" y="42" width="112" height="6" rx="3" fill="${theme.muted}"/>
      <rect x="148" y="28" width="34" height="14" rx="7" fill="${theme.accent}"/>
      ${bars.map(path => `<path d="${path}" fill="${theme.accent}" opacity=".16"/>`).join('')}
      <circle cx="168" cy="104" r="13" fill="${theme.accent}" opacity=".22"/>
      <path d="M161 104l5 5 10-13" fill="none" stroke="${theme.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="26" y="116" fill="${theme.text}" font-family="Inter, Arial, sans-serif" font-size="7" font-weight="700">${theme.name}</text>
    </svg>
  `;
  return svgDataUrl(svg);
};

export interface ControlSurface {
  toSnapshot(): WorkflowControlSurface;
  materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal;
}

abstract class BaseControlSurface<TSurface extends WorkflowControlSurface> implements ControlSurface {
  protected constructor(protected readonly surface: TSurface) {}

  toSnapshot(): TSurface {
    return this.cloneSurface(this.surface);
  }

  protected baseAdjustment(
    coordination: CoordinationRequest,
    input: {
      readonly category: AdjustmentProposal['category'];
      readonly type: string;
      readonly question: string;
      readonly interaction: AdjustmentProposal['interaction'];
    },
  ): AdjustmentProposal {
    return {
      schemaVersion: 1,
      category: input.category,
      type: input.type,
      title: titleFor(coordination),
      question: input.question,
      rationale: coordination.summary,
      blocking: this.surface.blocking,
      interaction: input.interaction,
    };
  }

  abstract materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal;
  protected abstract cloneSurface(surface: TSurface): TSurface;
}

export class DesignAlternatives extends BaseControlSurface<DesignAlternativeSurface> {
  private constructor(surface: DesignAlternativeSurface) {
    super(surface);
  }

  static create(input: DesignAlternativeInput): DesignAlternatives {
    return new DesignAlternatives({
      id: input.id,
      kind: 'design_alternative_gallery',
      title: input.title,
      summary: input.summary,
      blocking: true,
      requiredDecision: 'user',
      recommendedAction: 'apply_scope_change',
      coordinationKind: 'scope_adjustment',
      artifactExpectationIds: [...input.artifactExpectationIds],
      alternativeCount: input.alternativeCount,
      presentation: 'image_gallery',
      selectionMode: 'compare',
      actions: DESIGN_SELECTION_ACTIONS,
    });
  }

  static fromSnapshot(surface: DesignAlternativeSurface): DesignAlternatives {
    return new DesignAlternatives({
      ...surface,
      artifactExpectationIds: [...surface.artifactExpectationIds],
      actions: cloneActions(surface.actions),
    });
  }

  materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal {
    return this.baseAdjustment(coordination, {
      category: 'Design',
      type: 'design_alternative_gallery',
      question: 'Subagent가 제공한 디자인 시안 중 어떤 방향으로 진행할까요?',
      interaction: {
        kind: 'visual_select',
        options: Array.from({ length: this.surface.alternativeCount }, (_, index) =>
          this.designOption(coordination.id, index)
        ),
      },
    });
  }

  protected cloneSurface(surface: DesignAlternativeSurface): DesignAlternativeSurface {
    return {
      ...surface,
      artifactExpectationIds: [...surface.artifactExpectationIds],
      actions: cloneActions(surface.actions),
    };
  }

  private designOption(coordinationId: string, index: number): AdjustmentOption {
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
}

export class Clarification extends BaseControlSurface<ClarificationRequestSurface> {
  private constructor(surface: ClarificationRequestSurface) {
    super(surface);
  }

  static create(input: ClarificationInput): Clarification {
    return new Clarification({
      id: input.id,
      kind: 'clarification_request',
      title: input.title,
      summary: input.summary,
      blocking: true,
      requiredDecision: 'user',
      recommendedAction: 'request_context',
      coordinationKind: 'context_request',
      fields: [
        {
          id: 'direction',
          label: '원하는 방향 또는 제약',
          input: 'textarea',
          required: true,
        },
      ],
      actions: [
        {
          id: 'request_context',
          label: '정보 반영',
          description: '입력한 정보를 현재 작업 지침에 반영합니다.',
        },
        {
          id: 'reject_and_cancel',
          label: '작업 중단',
          description: '추가 정보 없이 작업을 중단합니다.',
        },
      ],
    });
  }

  static fromSnapshot(surface: ClarificationRequestSurface): Clarification {
    return new Clarification({
      ...surface,
      fields: surface.fields.map(field => ({
        ...field,
        options: field.options ? [...field.options] : undefined,
      })),
      actions: cloneActions(surface.actions),
    });
  }

  materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal {
    return this.baseAdjustment(coordination, {
      category: 'Workflow',
      type: 'context_request',
      question: '작업을 계속하기 위해 필요한 추가 지침이나 컨텍스트를 입력해 주세요.',
      interaction: {
        kind: 'form',
        fields: this.surface.fields.map(field => ({
          id: field.id,
          label: field.label,
          input: field.input,
          required: field.required,
          options: field.options ? [...field.options] : undefined,
        })) satisfies AdjustmentField[],
      },
    });
  }

  protected cloneSurface(surface: ClarificationRequestSurface): ClarificationRequestSurface {
    return {
      ...surface,
      fields: surface.fields.map(field => ({
        ...field,
        options: field.options ? [...field.options] : undefined,
      })),
      actions: cloneActions(surface.actions),
    };
  }
}

export class PermissionGate extends BaseControlSurface<PermissionGateSurface> {
  private constructor(surface: PermissionGateSurface) {
    super(surface);
  }

  static create(input: PermissionGateInput): PermissionGate {
    return new PermissionGate({
      id: input.id,
      kind: 'permission_gate',
      title: input.title,
      summary: input.summary,
      blocking: true,
      requiredDecision: 'user',
      recommendedAction: input.recommendedAction ?? 'promote_to_approval',
      coordinationKind: 'permission_gate',
      permission: input.permission,
      approvalKind: input.approvalKind,
      actions: ACCEPT_REJECT_ACTIONS,
    });
  }

  static fromSnapshot(surface: PermissionGateSurface): PermissionGate {
    return new PermissionGate({
      ...surface,
      actions: cloneActions(surface.actions),
    });
  }

  materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal {
    return this.baseAdjustment(coordination, {
      category: 'Workflow',
      type: 'permission_gate',
      question: 'Subagent의 권한 또는 도구 사용 요청을 어떻게 처리할까요?',
      interaction: {
        kind: 'single_select',
        options: [
          option('promote_to_approval', '승인 단계로 진행', '권한 요청을 사용자 승인 대기 큐로 보냅니다.'),
          option('apply_scope_change', '범위 줄이기', '더 작은 권한 또는 작업 범위로 조정합니다.'),
          option('request_context', '추가 정보 요청', '승인 전에 필요한 정보를 사용자에게 요청합니다.'),
          option('reject_and_cancel', '거절하고 중단', '요청된 권한 또는 도구 사용을 거절하고 작업을 중단합니다.', 'high'),
        ],
      },
    });
  }

  protected cloneSurface(surface: PermissionGateSurface): PermissionGateSurface {
    return {
      ...surface,
      actions: cloneActions(surface.actions),
    };
  }
}

export class ScopeAdjustment extends BaseControlSurface<ScopeAdjustmentSurface> {
  private constructor(surface: ScopeAdjustmentSurface) {
    super(surface);
  }

  static create(input: ScopeAdjustmentInput): ScopeAdjustment {
    return new ScopeAdjustment({
      id: input.id,
      kind: 'scope_adjustment',
      title: input.title,
      summary: input.summary,
      blocking: true,
      requiredDecision: 'orchestrator',
      recommendedAction: 'apply_scope_change',
      coordinationKind: 'scope_adjustment',
      proposedScope: input.proposedScope,
      actions: [
        {
          id: 'apply_scope_change',
          label: '범위 조정 적용',
          description: '제안된 더 작은 작업 범위로 이어갑니다.',
        },
        {
          id: 'request_context',
          label: '추가 기준 요청',
          description: '범위 조정 전에 판단 기준을 더 요청합니다.',
        },
        {
          id: 'reject_and_cancel',
          label: '작업 중단',
          description: '현재 범위 조정안을 거절합니다.',
        },
      ],
    });
  }

  static fromSnapshot(surface: ScopeAdjustmentSurface): ScopeAdjustment {
    return new ScopeAdjustment({
      ...surface,
      actions: cloneActions(surface.actions),
    });
  }

  materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal {
    return this.baseAdjustment(coordination, {
      category: 'Workflow',
      type: 'scope_adjustment',
      question: 'Subagent가 제안한 작업 범위 조정 방식을 선택해 주세요.',
      interaction: {
        kind: 'single_select',
        options: [
          option('apply_scope_change', '범위 수정안 적용', 'Subagent가 제안한 더 좁은 작업 범위로 이어갑니다.'),
          option('request_context', '추가 정보 제공', '작업 범위를 정하기 전에 사용자 지침을 더 제공합니다.'),
          option('reject_and_cancel', '작업 중단', '현재 조정 요청과 연결된 작업을 중단합니다.', 'high'),
        ],
      },
    });
  }

  protected cloneSurface(surface: ScopeAdjustmentSurface): ScopeAdjustmentSurface {
    return {
      ...surface,
      actions: cloneActions(surface.actions),
    };
  }
}

export class ReviewChecklist extends BaseControlSurface<ReviewChecklistSurface> {
  private constructor(surface: ReviewChecklistSurface) {
    super(surface);
  }

  static fromSnapshot(surface: ReviewChecklistSurface): ReviewChecklist {
    return new ReviewChecklist({
      ...surface,
      checklistItems: [...surface.checklistItems],
      actions: cloneActions(surface.actions),
    });
  }

  materializeAdjustment(coordination: CoordinationRequest): AdjustmentProposal {
    return this.baseAdjustment(coordination, {
      category: 'QA',
      type: 'review_checklist',
      question: '검토 항목을 확인하고 후속 작업 방향을 결정해 주세요.',
      interaction: {
        kind: 'qa_review',
        items: this.surface.checklistItems.map((item, index) => ({
          id: `${this.surface.id}-review-${index + 1}`,
          label: item,
        })),
      },
    });
  }

  protected cloneSurface(surface: ReviewChecklistSurface): ReviewChecklistSurface {
    return {
      ...surface,
      checklistItems: [...surface.checklistItems],
      actions: cloneActions(surface.actions),
    };
  }
}

export function controlSurfaceFromSnapshot(surface: WorkflowControlSurface): ControlSurface {
  switch (surface.kind) {
    case 'design_alternative_gallery':
      return DesignAlternatives.fromSnapshot(surface);
    case 'clarification_request':
      return Clarification.fromSnapshot(surface);
    case 'permission_gate':
      return PermissionGate.fromSnapshot(surface);
    case 'scope_adjustment':
      return ScopeAdjustment.fromSnapshot(surface);
    case 'review_checklist':
      return ReviewChecklist.fromSnapshot(surface);
  }
}

export function designAlternativeGallerySurface(input: {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly artifactExpectationIds: readonly string[];
  readonly alternativeCount: number;
}): DesignAlternativeSurface {
  return DesignAlternatives.create(input).toSnapshot();
}

export function clarificationRequestSurface(input: {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}): ClarificationRequestSurface {
  return Clarification.create(input).toSnapshot();
}

export function permissionGateSurface(input: {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly permission: string;
  readonly approvalKind?: PermissionGateSurface['approvalKind'];
  readonly recommendedAction?: CoordinationResolutionAction;
}): PermissionGateSurface {
  return PermissionGate.create(input).toSnapshot();
}

export function scopeAdjustmentSurface(input: {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly proposedScope: ScopeAdjustmentSurface['proposedScope'];
}): ScopeAdjustmentSurface {
  return ScopeAdjustment.create(input).toSnapshot();
}
