import type { PreExecutionInterruptionSnapshot } from './pre-execution-interruption.js';
import { userOwnedContextGaps } from './user-owned-context-gap.js';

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
      readonly reason: 'confidence_not_an_execution_gate' | 'no_user_context_gap' | 'no_guardrail';
    };

export class PromptRunPreExecutionBlock {
  static userContextStep(input: {
    readonly confidence: PromptRunConfidenceGateReport;
    readonly lowConfidenceAction?: PromptRunLowConfidenceAction;
  }): PromptRunPreExecutionBlockStep {
    const { confidence } = input;
    const requestedAction =
      input.lowConfidenceAction ??
      (confidence.decision === 'request_context' ||
      confidence.decision === 'request_approval' ||
      confidence.decision === 'stop'
        ? confidence.decision
        : undefined);
    if (requestedAction !== 'request_context') {
      return {
        kind: 'none',
        reason: 'confidence_not_an_execution_gate',
      };
    }
    const userOwnedGaps = userOwnedContextGaps(confidence.missingContext);
    if (userOwnedGaps.length === 0) {
      return {
        kind: 'none',
        reason: 'no_user_context_gap',
      };
    }
    const missing = userOwnedGaps.map((gap, index) => `${index + 1}. ${gap}`).join('\n');
    const risks = confidence.risks.length ? `확인된 리스크: ${confidence.risks.join(', ')}` : '';
    return {
      kind: 'block',
      block: {
        kind: 'request_context',
        summary: '사용자 소유 요구사항이 필요해 실행을 일시 중단했습니다.',
        response: [
          '작업을 계속하려면 다음 사용자 소유 정보를 확인해야 합니다.',
          missing,
          '답변을 받으면 같은 요청을 다시 평가한 뒤 모델 실행을 이어갑니다.',
          risks,
        ]
          .filter(Boolean)
          .join('\n'),
        detail: { confidence, enforcedAction: 'request_context' },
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
