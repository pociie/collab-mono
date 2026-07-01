// Context Sufficiency Reviewer 어댑터 — features/agent-runtime의 ContextReviewer outbound port를
// chat 서비스의 WorkflowAIClient(generateStructured)로 구현한다.

import { Injectable } from '@nestjs/common';
import type {
  ContextReviewer,
  ContextReviewInput,
} from '../../../application/ports/outbound/context/context-reviewer.js';
import type { ChatContextReviewerFactory } from '../../../application/ports/outbound/context/context-reviewer.js';
import type { WorkflowAIClient } from '../../../application/ports/outbound/runtime/runtime-read-model.js';

const VERDICT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['status', 'missingContextCandidates', 'rationale'],
  properties: {
    status: { type: 'string', enum: ['sufficient', 'insufficient'] },
    missingContextCandidates: { type: 'array', maxItems: 8, items: { type: 'string' } },
    rationale: { type: 'string' },
  },
};

type VerdictPayload = {
  status: 'sufficient' | 'insufficient';
  missingContextCandidates: string[];
  rationale: string;
};

function reviewPrompt(input: ContextReviewInput): string {
  const contextLines = input.loadedContext.length > 0
    ? input.loadedContext.map((item, i) => `${i + 1}. [${item.kind}] ${item.label}${item.excerpt ? ` — ${item.excerpt}` : ''}`).join('\n')
    : '(로드된 컨텍스트 없음)';
  const findings = [
    ...input.missingContext.map(f => `- 누락: ${f.message}`),
    ...input.riskyContext.map(f => `- 위험: ${f.message}`),
    ...input.misplacedContext.map(f => `- 경계오염: ${f.message}`),
    ...(input.exceededBudgetKinds.length ? [`- 예산 초과: ${input.exceededBudgetKinds.join(', ')}`] : []),
  ].join('\n') || '(결정론적 점검 지적 없음)';

  return [
    `에이전트 역할: ${input.agentRole}${input.intent ? ` · 의도: ${input.intent}` : ''}`,
    '',
    `[사용자 요청]\n${input.userRequest}`,
    '',
    `[로드된 컨텍스트]\n${contextLines}`,
    '',
    `[결정론적 점검 결과: ${input.inspectionStatus}]\n${findings}`,
    '',
    '위 요청을 수행하기에 로드된 컨텍스트가 충분한지 판단하세요.',
    '부족하면 어떤 컨텍스트(파일/문서/이전 작업/디렉터리 등)가 더 필요한지 구체적 후보를 한국어로 제시하세요.',
  ].join('\n');
}

export function createChatContextReviewer(
  aiClient: WorkflowAIClient,
  model?: string,
  provider?: string,
): ContextReviewer {
  return {
    async review(input: ContextReviewInput) {
      const payload = await aiClient.generateStructured<VerdictPayload>({
        system: [
          '당신은 Collab의 Context Sufficiency Reviewer입니다.',
          '에이전트 실행 전에 로드된 컨텍스트가 작업에 충분한지 평가합니다.',
          '추측을 늘리지 말고, 정말로 더 필요한 컨텍스트만 후보로 제시하세요.',
          'JSON 스키마에 맞는 결과만 반환하세요.',
        ].join('\n'),
        user: reviewPrompt(input),
        schema: VERDICT_SCHEMA,
        model,
        provider,
      });
      return {
        status: payload.status === 'insufficient' ? 'insufficient' : 'sufficient',
        missingContextCandidates: Array.isArray(payload.missingContextCandidates)
          ? payload.missingContextCandidates.filter((candidate: string) => (
            typeof candidate === 'string' && Boolean(candidate.trim())
          )).slice(0, 8)
          : [],
        rationale: typeof payload.rationale === 'string' ? payload.rationale : '',
      };
    },
  };
}

@Injectable()
export class ChatContextReviewerFactoryService implements ChatContextReviewerFactory {
  create(input: {
    aiClient: WorkflowAIClient;
    model?: string;
    provider?: string;
  }): ContextReviewer {
    return createChatContextReviewer(input.aiClient, input.model, input.provider);
  }
}
