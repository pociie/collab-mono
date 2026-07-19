import type {
  ContinuationSignal,
} from './continuation-signal.js';
import {
  RequestSurface,
  type RequestSurfaceSignal,
} from './request-surface-signal.js';

export type InstructionIntentKind =
  | 'status_requested'
  | 'context_requested'
  | 'explanation_requested'
  | 'plan_requested'
  | 'workspace_change_requested'
  | 'review_requested'
  | 'confirmation_requested'
  | 'cancel_requested'
  | 'agent_configuration_requested'
  | 'workflow_management_requested'
  | 'failure_recovery_requested'
  | 'reply_requested'
  | 'unknown';

export type InstructionWritePermission = 'granted' | 'denied' | 'ask_first' | 'not_applicable';

export type InstructionTargetType =
  | 'code'
  | 'document'
  | 'ui'
  | 'config'
  | 'workspace'
  | 'unknown';

export interface InstructionIntentEvidence {
  readonly asksForStatus: number;
  readonly asksForExplanation: number;
  readonly asksForPlan: number;
  readonly asksForReview: number;
  readonly asksForConfirmation: number;
  readonly asksForCancel: number;
  readonly asksForContext: number;
  readonly asksForAgentConfiguration: number;
  readonly asksForWorkflowManagement: number;
  readonly asksForFailureRecovery: number;
  readonly hasHighRiskAction: number;
  readonly authorizesWrite: number;
  readonly deniesWrite: number;
  readonly asksBeforeWrite: number;
  readonly hasWorkspaceTarget: number;
  readonly hasCodeTarget: number;
  readonly hasDocumentTarget: number;
  readonly hasUiTarget: number;
  readonly hasConfigTarget: number;
  readonly hasConcreteTarget: boolean;
}

export type InstructionAuthorityHintKind =
  | 'write_granted'
  | 'write_denied'
  | 'ask_before_write'
  | 'not_applicable';

export interface InstructionAuthorityHint {
  readonly kind: InstructionAuthorityHintKind;
  readonly confidence: number;
  readonly reason: string;
}

export interface InstructionTargetHint {
  readonly kind: InstructionTargetType;
  readonly confidence: number;
  readonly refs: readonly string[];
  readonly reason: string;
}

export interface InstructionSafetyHint {
  readonly kind: 'high_risk_action' | 'approval_language' | 'workflow_control';
  readonly confidence: number;
  readonly reason: string;
}

export interface InstructionSignalProfile {
  readonly content: string;
  readonly normalized: string;
  readonly surface: RequestSurfaceSignal;
  readonly evidence: InstructionIntentEvidence;
  readonly targetType: InstructionTargetType;
  readonly targetRefs: readonly string[];
  readonly targetHints: readonly InstructionTargetHint[];
  readonly authorityHints: readonly InstructionAuthorityHint[];
  readonly safetyHints: readonly InstructionSafetyHint[];
  readonly continuationSignal: ContinuationSignal;
}

interface BaseInstructionIntent {
  readonly kind: InstructionIntentKind;
  readonly confidence: number;
  readonly reason: string;
  readonly evidence: InstructionIntentEvidence;
}

export type InstructionIntent =
  | (BaseInstructionIntent & {
      readonly kind: 'workspace_change_requested';
      readonly writePermission: 'granted' | 'ask_first';
      readonly targetType: InstructionTargetType;
      readonly targetRefs: readonly string[];
    })
  | (BaseInstructionIntent & {
      readonly kind:
        | 'status_requested'
        | 'context_requested'
        | 'explanation_requested'
        | 'plan_requested'
        | 'review_requested'
        | 'confirmation_requested'
        | 'cancel_requested'
        | 'agent_configuration_requested'
        | 'workflow_management_requested'
        | 'failure_recovery_requested'
        | 'reply_requested'
        | 'unknown';
      readonly writePermission: InstructionWritePermission;
      readonly targetType: InstructionTargetType;
      readonly targetRefs: readonly string[];
    });

export type InstructionIntentSummarySnapshot = {
  readonly kind: InstructionIntentKind;
  readonly writePermission: InstructionWritePermission;
  readonly targetType: InstructionTargetType;
  readonly targetRefs: readonly string[];
  readonly statusInquiry: boolean;
  readonly workspaceChange: boolean;
};

export class InstructionIntentSummary {
  private constructor(private readonly snapshot: InstructionIntentSummarySnapshot) {}

  static from(intent: InstructionIntent): InstructionIntentSummary {
    return new InstructionIntentSummary({
      kind: intent.kind,
      writePermission: intent.writePermission,
      targetType: intent.targetType,
      targetRefs: [...intent.targetRefs],
      statusInquiry: intent.kind === 'status_requested',
      workspaceChange: intent.kind === 'workspace_change_requested',
    });
  }

  isStatusInquiry(): boolean {
    return this.snapshot.statusInquiry;
  }

  isWorkspaceChange(): boolean {
    return this.snapshot.workspaceChange;
  }

  toSnapshot(): InstructionIntentSummarySnapshot {
    return {
      ...this.snapshot,
      targetRefs: [...this.snapshot.targetRefs],
    };
  }
}

export class InstructionSignals {
  private constructor(
    private readonly content: string,
    private readonly surface: RequestSurfaceSignal,
  ) {}

  static from(content: string): InstructionSignals {
    return new InstructionSignals(content, RequestSurface.from(content).toSignal());
  }

  toProfile(): InstructionSignalProfile {
    return {
      content: this.content,
      normalized: this.surface.normalized,
      surface: this.surface,
      evidence: InstructionEvidence.from(this.surface).toIntentEvidence(),
      targetType: this.surface.targetType,
      targetRefs: this.surface.targetRefs,
      targetHints: this.surface.targetHints,
      authorityHints: this.surface.authorityHints,
      safetyHints: this.surface.safetyHints,
      continuationSignal: this.surface.continuationSignal,
    };
  }
}

export class InstructionEvidence {
  private constructor(private readonly evidence: InstructionIntentEvidence) {}

  static from(surface: RequestSurfaceSignal): InstructionEvidence {
    if (!surface.normalized) return InstructionEvidence.empty();
    return new InstructionEvidence({
      asksForStatus: 0,
      asksForExplanation: 0,
      asksForPlan: 0,
      asksForReview: 0,
      asksForConfirmation: surface.safetyEvidence.asksForConfirmation,
      asksForCancel: surface.safetyEvidence.asksForCancel,
      asksForContext: 0,
      asksForAgentConfiguration: 0,
      asksForWorkflowManagement: surface.safetyEvidence.asksForWorkflowManagement,
      asksForFailureRecovery: surface.safetyEvidence.asksForFailureRecovery,
      hasHighRiskAction: surface.safetyEvidence.hasHighRiskAction,
      authorizesWrite: surface.authorityEvidence.authorizesWrite,
      deniesWrite: surface.authorityEvidence.deniesWrite,
      asksBeforeWrite: surface.authorityEvidence.asksBeforeWrite,
      hasWorkspaceTarget: surface.targetEvidence.hasWorkspaceTarget,
      hasCodeTarget: surface.targetEvidence.hasCodeTarget,
      hasDocumentTarget: surface.targetEvidence.hasDocumentTarget,
      hasUiTarget: surface.targetEvidence.hasUiTarget,
      hasConfigTarget: surface.targetEvidence.hasConfigTarget,
      hasConcreteTarget: surface.targetEvidence.hasConcreteTarget,
    });
  }

  static empty(): InstructionEvidence {
    return new InstructionEvidence({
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
    });
  }

  toIntentEvidence(): InstructionIntentEvidence {
    return this.evidence;
  }
}

export class InstructionIntentDecision {
  private constructor(private readonly profile: InstructionSignalProfile) {}

  static from(content: string): InstructionIntentDecision {
    return new InstructionIntentDecision(InstructionSignals.from(content).toProfile());
  }

  static withSignals(signals: InstructionSignals): InstructionIntentDecision {
    return new InstructionIntentDecision(signals.toProfile());
  }

  summary(): InstructionIntentSummary {
    return InstructionIntentSummary.from(this.toIntent());
  }

  toIntent(): InstructionIntent {
    const { normalized, evidence, targetRefs, targetType } = this.profile;
    if (!normalized) {
      return intent('unknown', '분류할 사용자 지시가 비어 있습니다.', InstructionEvidence.empty().toIntentEvidence(), 'not_applicable', 'unknown', []);
    }

    if (evidence.asksForCancel > 0 && evidence.authorizesWrite === 0) {
      return intent('cancel_requested', '취소 또는 중단을 요청했습니다.', evidence, 'not_applicable', targetType, targetRefs, 0.96);
    }

    if (evidence.deniesWrite > 0) {
      return intent('reply_requested', '사용자가 쓰기 금지를 명시해 읽기 전용 응답으로 제한합니다.', evidence, 'denied', targetType, targetRefs, 0.74);
    }

    if (
      evidence.asksForConfirmation > 0 &&
      evidence.asksForWorkflowManagement === 0 &&
      evidence.authorizesWrite === 0
    ) {
      return intent('confirmation_requested', '승인 또는 확인을 묻는 표현이 감지되었습니다.', evidence, 'ask_first', targetType, targetRefs, 0.86);
    }

    if (evidence.authorizesWrite > 0 && evidence.hasConcreteTarget) {
      return intent(
        'workspace_change_requested',
        '쓰기 권한 표현과 구체적인 작업 대상이 함께 감지되었습니다.',
        evidence,
        evidence.asksBeforeWrite > 0 ? 'ask_first' : 'granted',
        targetType,
        targetRefs,
        0.88,
      );
    }

    if (evidence.asksBeforeWrite > 0) {
      return intent('reply_requested', '실행 전 제안 또는 확인을 요구하는 표면 신호가 감지되었습니다.', evidence, 'ask_first', targetType, targetRefs, 0.66);
    }

    return intent('reply_requested', '의미 route 판단은 structured router와 routing knowledge에 위임합니다.', evidence, 'not_applicable', targetType, targetRefs, 0.52);
  }
}

export function classifyInstructionIntent(content: string): InstructionIntent {
  return InstructionIntentDecision.from(content).toIntent();
}

export function analyzeInstructionSignals(content: string): InstructionSignalProfile {
  return InstructionSignals.from(content).toProfile();
}

/**
 * @deprecated Use `InstructionIntentDecision.from(content).summary()` for
 * domain collaboration. Kept for snapshot compatibility.
 */
export function isStatusInquiry(content: string): boolean {
  return InstructionIntentDecision.from(content).summary().isStatusInquiry();
}

/**
 * @deprecated Use `InstructionIntentDecision.from(content).summary()` for
 * domain collaboration. Kept for snapshot compatibility.
 */
export function isWorkspaceChangeInstruction(content: string): boolean {
  return InstructionIntentDecision.from(content).summary().isWorkspaceChange();
}

function intent(
  kind: Exclude<InstructionIntentKind, 'workspace_change_requested'>,
  reason: string,
  evidence: InstructionIntentEvidence,
  writePermission: InstructionWritePermission,
  targetType: InstructionTargetType,
  targetRefs: readonly string[],
  confidence?: number,
): InstructionIntent;
function intent(
  kind: 'workspace_change_requested',
  reason: string,
  evidence: InstructionIntentEvidence,
  writePermission: 'granted' | 'ask_first',
  targetType: InstructionTargetType,
  targetRefs: readonly string[],
  confidence: number,
): InstructionIntent;
function intent(
  kind: InstructionIntentKind,
  reason: string,
  evidence: InstructionIntentEvidence,
  writePermission: InstructionWritePermission,
  targetType: InstructionTargetType,
  targetRefs: readonly string[],
  confidence = 0.5,
): InstructionIntent {
  return {
    kind,
    confidence,
    reason,
    evidence,
    writePermission,
    targetType,
    targetRefs,
  } as InstructionIntent;
}
