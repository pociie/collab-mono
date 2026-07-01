import type {
  PreExecutionInterruptionSnapshot,
} from './pre-execution-interruption.js';

export type PromptRunLowConfidenceAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface PromptRunConfidenceGateReport {
  readonly score: number;
  readonly threshold: number;
  readonly decision: string;
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
}

export interface PromptRunGuardrailBlock {
  readonly hookName: string;
  readonly reason?: string;
}

export type PromptRunPreExecutionBlockStep =
  | {
      readonly kind: 'block';
      readonly block: PreExecutionInterruptionSnapshot;
    }
  | {
      readonly kind: 'none';
      readonly reason: 'confidence_sufficient' | 'review_agent_added' | 'no_enforced_action' | 'no_guardrail';
    };

export class PromptRunPreExecutionBlock {
  static lowConfidenceStep(input: {
    readonly confidence: PromptRunConfidenceGateReport;
    readonly lowConfidenceAction?: PromptRunLowConfidenceAction;
  }): PromptRunPreExecutionBlockStep {
    const { confidence } = input;
    if (confidence.score >= confidence.threshold) {
      return {
        kind: 'none',
        reason: 'confidence_sufficient',
      };
    }
    const enforcedAction = input.lowConfidenceAction
      ?? (confidence.decision === 'request_context'
        || confidence.decision === 'request_approval'
        || confidence.decision === 'stop'
        ? confidence.decision
        : undefined);
    if (enforcedAction === 'add_review_agent') {
      return {
        kind: 'none',
        reason: 'review_agent_added',
      };
    }
    if (enforcedAction === undefined) {
      return {
        kind: 'none',
        reason: 'no_enforced_action',
      };
    }

    const percent = Math.round(confidence.score * 100);
    const threshold = Math.round(confidence.threshold * 100);
    const missing = confidence.missingContext.length
      ? `\n필요한 컨텍스트 후보: ${confidence.missingContext.join(', ')}`
      : '';
    const risks = confidence.risks.length
      ? `\n확인된 리스크: ${confidence.risks.join(', ')}`
      : '';

    if (enforcedAction === 'request_context') {
      return {
        kind: 'block',
        block: {
          kind: 'request_context',
          summary: 'low confidence 정책이 추가 컨텍스트 요청으로 실행을 중단했습니다.',
          response: [
            `현재 실행 신뢰도 ${percent}%가 기준 ${threshold}%보다 낮아 추가 컨텍스트가 필요합니다.`,
            missing || '작업 대상 파일, 폴더, mission 문서, 또는 이전 실행 결과를 @ 컨텍스트로 추가해 주세요.',
            risks,
          ].filter(Boolean).join('\n'),
          detail: { confidence, enforcedAction },
        },
      };
    }

    if (enforcedAction === 'request_approval') {
      return {
        kind: 'block',
        block: {
          kind: 'request_approval',
          summary: 'low confidence 정책이 승인 필요 상태로 실행을 보류했습니다.',
          response: [
            `현재 실행 신뢰도 ${percent}%가 기준 ${threshold}%보다 낮아 사용자 승인 또는 지시 보완이 필요합니다.`,
            '위험한 도구 사용, 파일 수정, 또는 불충분한 컨텍스트가 포함될 수 있어 모델/도구 실행을 시작하지 않았습니다.',
            missing,
            risks,
          ].filter(Boolean).join('\n'),
          detail: { confidence, enforcedAction },
        },
      };
    }

    return {
      kind: 'block',
      block: {
        kind: 'stop',
        summary: 'low confidence 정책이 실행을 중단했습니다.',
        response: [
          `현재 실행 신뢰도 ${percent}%가 기준 ${threshold}%보다 낮고 완화 정책이 없어 실행을 중단했습니다.`,
          missing,
          risks,
        ].filter(Boolean).join('\n'),
        detail: { confidence, enforcedAction },
      },
    };
  }

  static guardrailStep(input: {
    readonly guardrail?: PromptRunGuardrailBlock;
    readonly handoffPackage?: unknown;
  }): PromptRunPreExecutionBlockStep {
    if (!input.guardrail) {
      return {
        kind: 'none',
        reason: 'no_guardrail',
      };
    }
    const handoffBlocked = input.guardrail.hookName === 'validateHandoffPackage';
    const summary = input.guardrail.reason ?? 'sub-agent 시작 전 guardrail이 실행을 차단했습니다.';
    return {
      kind: 'block',
      block: {
        kind: handoffBlocked ? 'handoff_review' : 'guardrail',
        summary,
        response: [
          handoffBlocked
            ? 'handoff package가 시작 조건을 만족하지 않아 검토 세션을 열었습니다.'
            : '작업을 시작하기 전에 필요한 컨텍스트 계약을 만족하지 못해 실행을 중단했습니다.',
          summary,
          handoffBlocked
            ? '필요한 이전 상태, 최신 파일, 또는 제외해야 할 stale context를 확인한 뒤 작업을 이어갈 수 있습니다.'
            : '관련 파일, 폴더, 이전 실행 결과, 또는 mission 문서를 @ 컨텍스트로 추가한 뒤 다시 요청해 주세요.',
        ].join('\n'),
        detail: {
          guardrail: input.guardrail,
          handoffPackage: input.handoffPackage,
        },
      },
    };
  }
}
