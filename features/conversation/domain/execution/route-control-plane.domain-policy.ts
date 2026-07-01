import type {
  InstructionIntent,
  InstructionSignalProfile,
} from '../input/instruction-intent.js';
import type { RequestSurfaceSignal } from '../input/request-surface-signal.js';
import type {
  ConversationInstructionRoute,
  ConversationRequestRef,
} from './instruction-correlation.js';
import type {
  AgentWorkflowRouteContract,
  LlmRouteJudgement,
} from './agent-workflow-route-contract.js';
import {
  clarificationRequestSurface,
  designAlternativeGallerySurface,
  permissionGateSurface,
  scopeAdjustmentSurface,
  type WorkflowControlPlane,
} from './workflow-control-surface.js';

export type ControlPlaneComposerInput = {
  readonly intent: InstructionIntent;
  readonly signalProfile?: InstructionSignalProfile;
  readonly requestSurface?: RequestSurfaceSignal;
  readonly judgement: LlmRouteJudgement;
  readonly routeKind: ConversationInstructionRoute;
  readonly toolPolicy: AgentWorkflowRouteContract['toolPolicy'];
  readonly approvalPolicy: AgentWorkflowRouteContract['approvalPolicy'];
  readonly missingKinds: readonly string[];
  readonly requestRef: ConversationRequestRef;
};

export function composeWorkflowControlPlane(input: ControlPlaneComposerInput): WorkflowControlPlane {
  return ControlPlaneComposer.compose(input);
}

export class ControlPlaneDraft {
  private readonly artifactExpectations: WorkflowControlPlane['artifactExpectations'][number][] = [];
  private readonly surfaces: WorkflowControlPlane['surfaces'][number][] = [];

  constructor(private readonly requestRef: ConversationRequestRef) {}

  get surfacePrefix(): string {
    return `surface-${this.requestRef.id}`;
  }

  addArtifactExpectation(expectation: WorkflowControlPlane['artifactExpectations'][number]): void {
    this.artifactExpectations.push(expectation);
  }

  addSurface(surface: WorkflowControlPlane['surfaces'][number]): void {
    this.surfaces.push(surface);
  }

  toSnapshot(): WorkflowControlPlane {
    return {
      artifactExpectations: [...this.artifactExpectations],
      surfaces: [...this.surfaces],
      defaultSurfaceId: this.surfaces[0]?.id,
    };
  }
}

export interface ControlSurfaceNeed {
  collect(input: ControlPlaneComposerInput, draft: ControlPlaneDraft): void;
}

export class DesignAlternativeNeed implements ControlSurfaceNeed {
  collect(input: ControlPlaneComposerInput, draft: ControlPlaneDraft): void {
    if (!this.matches(input)) return;
    const expectationId = `artifact-${input.requestRef.id}-design-images`;
    draft.addArtifactExpectation({
      id: expectationId,
      kind: 'image',
      title: '프론트엔드 디자인 시안 이미지',
      count: 3,
      required: true,
      producedBy: 'ui_designer_subagent',
      acceptanceHint: '서로 다른 레이아웃/밀도/시각 방향을 비교할 수 있어야 합니다.',
    });
    draft.addSurface(designAlternativeGallerySurface({
      id: `${draft.surfacePrefix}-design-alternatives`,
      title: '디자인 시안 선택',
      summary: 'Subagent가 프론트엔드 기능에 대한 이미지 시안 3가지를 제안하고 사용자가 방향을 선택합니다.',
      artifactExpectationIds: [expectationId],
      alternativeCount: 3,
    }));
  }

  private matches(input: {
    readonly intent: InstructionIntent;
    readonly signalProfile?: InstructionSignalProfile;
    readonly requestSurface?: RequestSurfaceSignal;
    readonly judgement: LlmRouteJudgement;
  }): boolean {
    const surface = input.requestSurface ?? input.signalProfile?.surface;
    const targetHints = surface?.targetHints ?? input.signalProfile?.targetHints ?? [];
    const hasUiTarget = surface?.targetType === 'ui' ||
      input.intent.targetType === 'ui' ||
      targetHints.some(hint => hint.kind === 'ui' && hint.confidence >= 0.58);
    const designObjective = input.judgement.primaryIntent === 'plan' ||
      input.judgement.primaryIntent === 'edit_workspace' ||
      input.intent.evidence.asksForPlan > 0 ||
      (surface?.authorityEvidence.authorizesWrite ?? input.intent.evidence.authorizesWrite) > 0;
    return hasUiTarget && designObjective;
  }
}

export class ClarificationNeed implements ControlSurfaceNeed {
  collect(input: ControlPlaneComposerInput, draft: ControlPlaneDraft): void {
    if (input.missingKinds.length === 0 && !this.matches(input)) return;
    draft.addSurface(clarificationRequestSurface({
      id: `${draft.surfacePrefix}-clarification`,
      title: '추가 작업 지침 요청',
      summary: input.missingKinds.length > 0
        ? `필수 컨텍스트가 부족합니다: ${input.missingKinds.join(', ')}.`
        : '구체적인 계획을 확정하기 전에 사용자 선호와 제약을 확인합니다.',
    }));
  }

  private matches(input: {
  readonly intent: InstructionIntent;
  readonly signalProfile?: InstructionSignalProfile;
  readonly requestSurface?: RequestSurfaceSignal;
  readonly judgement: LlmRouteJudgement;
  }): boolean {
    const surface = input.requestSurface ?? input.signalProfile?.surface;
    const targetHints = surface?.targetHints ?? input.signalProfile?.targetHints ?? [];
    const broadTarget = surface?.targetType === 'ui' ||
      surface?.targetType === 'workspace' ||
      input.intent.targetType === 'ui' ||
      input.intent.targetType === 'workspace' ||
      targetHints.some(hint => (hint.kind === 'ui' || hint.kind === 'workspace') && hint.confidence >= 0.58);
    return input.judgement.primaryIntent === 'plan' &&
      (
        input.judgement.actionAuthority === 'plan_only' ||
        (surface?.writeAuthority ?? 'unspecified') === 'ask_first' ||
        input.intent.writePermission === 'ask_first'
      ) &&
      broadTarget;
  }
}

export class PermissionNeed implements ControlSurfaceNeed {
  collect(input: ControlPlaneComposerInput, draft: ControlPlaneDraft): void {
    if (!input.approvalPolicy.required) return;
    draft.addSurface(permissionGateSurface({
      id: `${draft.surfacePrefix}-permission`,
      title: '작업 권한 확인',
      summary: input.approvalPolicy.reason ?? '작업을 실행하기 전에 사용자 승인이 필요합니다.',
      permission: input.approvalPolicy.approvalKind === 'agent_config'
        ? 'agent.configure'
        : 'workspace.edit',
      approvalKind: input.approvalPolicy.approvalKind,
    }));
  }
}

export class WorkspaceEditVisibility implements ControlSurfaceNeed {
  collect(input: ControlPlaneComposerInput, draft: ControlPlaneDraft): void {
    if (input.approvalPolicy.required) return;
    if (input.routeKind !== 'workspace_edit_plan' || input.toolPolicy.workspaceEdit !== 'enabled') return;
    draft.addSurface(permissionGateSurface({
      id: `${draft.surfacePrefix}-workspace-edit`,
      title: '워크스페이스 수정 권한',
      summary: '워크스페이스 파일 변경이 가능한 상태이지만, subagent 조정 내역을 남기기 위해 권한 표면을 생성합니다.',
      permission: 'workspace.edit',
      approvalKind: 'workspace_edit',
      recommendedAction: 'resume_without_approval',
    }));
  }
}

export class ScopeReductionNeed implements ControlSurfaceNeed {
  collect(input: ControlPlaneComposerInput, draft: ControlPlaneDraft): void {
    if (input.toolPolicy.workspaceEdit !== 'disabled') return;
    if (input.intent.kind !== 'workspace_change_requested') return;
    draft.addSurface(scopeAdjustmentSurface({
      id: `${draft.surfacePrefix}-plan-only-scope`,
      title: '작업 범위 조정',
      summary: '현재 권한 정책상 파일 수정 대신 계획 또는 제안 범위로 축소합니다.',
      proposedScope: 'plan_only',
    }));
  }
}

export class ControlPlaneComposer {
  private static readonly needs: readonly ControlSurfaceNeed[] = [
    new DesignAlternativeNeed(),
    new ClarificationNeed(),
    new PermissionNeed(),
    new WorkspaceEditVisibility(),
    new ScopeReductionNeed(),
  ];

  static compose(input: ControlPlaneComposerInput): WorkflowControlPlane {
    const draft = new ControlPlaneDraft(input.requestRef);
    for (const need of ControlPlaneComposer.needs) {
      need.collect(input, draft);
    }
    return draft.toSnapshot();
  }
}
