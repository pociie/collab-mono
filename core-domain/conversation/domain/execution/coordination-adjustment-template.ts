import type { AdjustmentOption, AdjustmentProposal } from '@collab/engine';
import { controlSurfaceFromSnapshot } from './workflow-control-surface.js';
import type {
  CoordinationRequest,
  CoordinationResolutionAction,
} from './coordination-request.js';

export interface CoordinationAdjustment {
  materialize(coordination: CoordinationRequest): AdjustmentProposal;
}

abstract class WorkflowCoordinationAdjustment implements CoordinationAdjustment {
  materialize(coordination: CoordinationRequest): AdjustmentProposal {
    const options = this.options();
    return {
      schemaVersion: 1,
      category: 'Workflow',
      type: coordination.kind,
      title: `${coordination.title} · 조정 응답`,
      question: this.question(),
      rationale: coordination.summary,
      blocking: true,
      interaction: options
        ? { kind: 'single_select', options }
        : {
            kind: 'form',
            fields: [
              {
                id: 'context',
                label: '추가 지침',
                input: 'textarea',
                placeholder: '필요한 파일, 제약, 선호 방향, 제외할 범위를 입력해 주세요.',
                required: true,
              },
            ],
          },
    };
  }

  protected option(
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

  protected abstract question(): string;
  protected abstract options(): AdjustmentOption[] | undefined;
}

export class ContextRequestAdjustment extends WorkflowCoordinationAdjustment {
  protected question(): string {
    return '작업을 계속하기 위해 필요한 추가 지침이나 컨텍스트를 입력해 주세요.';
  }

  protected options(): undefined {
    return undefined;
  }
}

export class ScopeChangeAdjustment extends WorkflowCoordinationAdjustment {
  protected question(): string {
    return 'Subagent가 제안한 작업 범위 조정 방식을 선택해 주세요.';
  }

  protected options(): AdjustmentOption[] {
    return [
      this.option('apply_scope_change', '범위 수정안 적용', 'Subagent가 제안한 더 좁은 작업 범위로 이어갑니다.'),
      this.option('request_context', '추가 정보 제공', '작업 범위를 정하기 전에 사용자 지침을 더 제공합니다.'),
      this.option('reject_and_cancel', '작업 중단', '현재 조정 요청과 연결된 작업을 중단합니다.', 'high'),
    ];
  }
}

export class AgentDisagreementAdjustment extends WorkflowCoordinationAdjustment {
  protected question(): string {
    return 'Agent 의견 차이를 해소하기 위해 어떤 방식으로 진행할까요?';
  }

  protected options(): AdjustmentOption[] {
    return [
      this.option('request_context', '추가 판단 기준 제공', 'Agent 간 의견 차이를 줄이기 위한 기준을 입력합니다.'),
      this.option('apply_scope_change', '보수적 범위로 진행', '위험이 낮은 범위로 작업을 축소합니다.'),
      this.option('reject_and_cancel', '작업 중단', '합의되지 않은 작업을 중단합니다.', 'high'),
    ];
  }
}

export class HandoffReviewAdjustment extends WorkflowCoordinationAdjustment {
  protected question(): string {
    return '다음 agent에게 넘길 handoff 컨텍스트를 어떻게 처리할까요?';
  }

  protected options(): AdjustmentOption[] {
    return [
      this.option('request_context', '핸드오프 컨텍스트 보강', '다음 agent에게 넘길 파일, 목표, 제약을 보강합니다.'),
      this.option('resume_without_approval', '현재 컨텍스트로 진행', '추가 승인 없이 현재 handoff 정보로 진행합니다.'),
      this.option('reject_and_cancel', '작업 중단', 'handoff가 불충분한 작업을 중단합니다.', 'high'),
    ];
  }
}

export class PermissionDecisionAdjustment extends WorkflowCoordinationAdjustment {
  protected question(): string {
    return 'Subagent의 권한 또는 도구 사용 요청을 어떻게 처리할까요?';
  }

  protected options(): AdjustmentOption[] {
    return [
      this.option('promote_to_approval', '승인 단계로 진행', '권한 요청을 사용자 승인 대기 큐로 보냅니다.'),
      this.option('apply_scope_change', '범위 줄이기', '더 작은 권한 또는 작업 범위로 조정합니다.'),
      this.option('request_context', '추가 정보 요청', '승인 전에 필요한 정보를 사용자에게 요청합니다.'),
      this.option('reject_and_cancel', '거절하고 중단', '요청된 권한 또는 도구 사용을 거절하고 작업을 중단합니다.', 'high'),
    ];
  }
}

export const coordinationAdjustmentFactory = {
  create(coordination: CoordinationRequest): CoordinationAdjustment {
    switch (coordination.kind) {
      case 'context_request':
        return new ContextRequestAdjustment();
      case 'scope_adjustment':
        return new ScopeChangeAdjustment();
      case 'agent_disagreement':
        return new AgentDisagreementAdjustment();
      case 'handoff_review':
        return new HandoffReviewAdjustment();
      case 'permission_gate':
      case 'tool_policy_adjustment':
        return new PermissionDecisionAdjustment();
    }
  },
};

export function materializeCoordinationAdjustment(
  coordination: CoordinationRequest,
): AdjustmentProposal {
  if (coordination.controlSurface) {
    return controlSurfaceFromSnapshot(coordination.controlSurface)
      .materializeAdjustment(coordination);
  }
  return coordinationAdjustmentFactory.create(coordination).materialize(coordination);
}

export function coordinationWithAdjustmentTemplate(
  coordination: CoordinationRequest,
): CoordinationRequest {
  return {
    ...coordination,
    adjustmentRequestId: coordination.adjustmentRequestId ?? `${coordination.id}-adjustment`,
    adjustment: coordination.adjustment ?? materializeCoordinationAdjustment(coordination),
  };
}
