더 나은 방향: 4단계 하이브리드 라우터

최신 에이전트 워크플로 문서들을 보면, 라우팅은 보통 “모델이 문맥에 따라 다음 경로를 고르는 단계”로 분리합니다. Vercel AI SDK 문서도 workflow pattern 중 하나로 Routing을 두고, 첫 LLM 호출로 쿼리를 분류한 뒤 다음 모델/프롬프트/처리 경로를 결정하는 예시를 제공합니다. LangChain도 router pattern을 “입력을 분류해 전문 에이전트로 보내는 멀티에이전트 구조”로 설명하고, 각 vertical에 특화된 도구와 프롬프트를 두는 장점을 설명합니다.

추천 구조는 이렇습니다.

User Instruction
  ↓
1. Deterministic Rule Layer
   - 명확한 status / cancel / no-write / apply-now 문장 처리
  ↓
2. Semantic Intent Layer
   - 예시 문장 임베딩 기반 유사도 라우팅
  ↓
3. Structured LLM Classifier
   - 애매한 경우만 모델로 구조화 분류
  ↓
4. Execution Guard Layer
   - 실제 파일 변경/명령 실행 직전 권한·위험도 확인

이 방식은 키워드 룰의 빠름과 설명 가능성은 유지하면서, 애매한 문장은 LLM 또는 semantic router가 처리하도록 분산합니다.

1. 먼저 Intent를 더 세분화하는 게 좋습니다

현재는 3개입니다.

status_requested
workspace_change_requested
reply_requested

실제 에이전트 UI에서는 최소한 아래처럼 나누는 편이 안전합니다.

export type InstructionIntentKind =
  | 'status_requested'
  | 'explanation_requested'
  | 'plan_requested'
  | 'workspace_change_requested'
  | 'review_requested'
  | 'confirmation_requested'
  | 'cancel_requested'
  | 'unknown';

특히 중요한 건 workspace_change_requested와 plan_requested를 분리하는 것입니다.

사용자 문장	의도
“이 파일 수정해줘”	workspace_change_requested
“어떻게 수정하면 좋을까?”	plan_requested
“수정하지 말고 설명만 해줘”	explanation_requested
“현재 어디까지 됐어?”	status_requested
“반영해도 될까?”	confirmation_requested
“방금 작업 취소해줘”	cancel_requested

즉, “수정”이라는 단어 자체보다 실행 권한을 주는 표현인지가 더 중요합니다.

2. 키워드 대신 “행위 차원”을 분리하세요

현재는 changeActionScore, workspaceTargetScore, engineeringDomainScore로 되어 있는데, 더 나은 분류 축은 다음입니다.

interface InstructionIntentEvidence {
  readonly asksForStatus: number;
  readonly asksForExplanation: number;
  readonly asksForPlan: number;
  readonly asksForReview: number;

  readonly authorizesWrite: number;
  readonly deniesWrite: number;
  readonly asksBeforeWrite: number;

  readonly hasWorkspaceTarget: number;
  readonly hasCodeTarget: number;
  readonly hasDocumentTarget: number;

  readonly hasConcreteTarget: boolean;
  readonly confidence: number;
}

중요한 건 authorizesWrite와 deniesWrite를 별도로 두는 것입니다.

예를 들어:

const WRITE_AUTHORIZATION_TERMS = [
  '진행해줘',
  '반영해줘',
  '수정해줘',
  '구현해줘',
  '추가해줘',
  '저장해줘',
  '만들어줘',
  '작성해줘',
  'apply',
  'implement it',
  'make the change',
] as const;

const WRITE_DENIAL_TERMS = [
  '수정하지 말고',
  '변경하지 말고',
  '적용하지 말고',
  '저장하지 말고',
  '코드 건드리지 말고',
  '설명만',
  '방법만',
  '계획만',
  '제안만',
  'do not modify',
  'don’t change',
  'explain only',
  'plan only',
] as const;

그리고 라우팅 우선순위는 보통 이렇게 둡니다.

if (deniesWrite > 0) return 'explanation_requested' 또는 'plan_requested';
if (asksForStatus > 0 && authorizesWrite === 0) return 'status_requested';
if (authorizesWrite > 0 && hasWorkspaceTarget) return 'workspace_change_requested';
if (asksForPlan > 0) return 'plan_requested';
return 'reply_requested';

현재 코드처럼 statusScore >= 2 같은 방식은 “상태” 한 단어만 있는 짧은 질문을 놓칠 수 있습니다. 반대로 “현재 파일을 수정해줘”처럼 현재가 들어간 작업 요청도 상태 요청으로 오해할 수 있습니다.

3. 구조화된 LLM 분류를 fallback으로 두는 방식이 좋습니다

OpenAI 문서에서는 Structured Outputs가 JSON mode보다 한 단계 더 나아가 스키마 준수까지 보장한다고 설명하며, 도구/함수/데이터와 연결할 때는 function calling, 사용자 응답 구조화에는 structured response format을 쓰는 식으로 구분합니다. Anthropic Claude 문서도 structured outputs를 “agent workflow에서 검증 가능한 JSON 결과를 얻기 위한 기능”으로 설명하고, JSON 출력과 strict tool use를 함께 제공합니다.

즉, 애매한 문장은 LLM에게 자유 텍스트로 “분류해줘”가 아니라, 아래처럼 Zod 스키마 기반으로 강제 분류시키는 게 좋습니다. Vercel AI SDK도 generateObject/streamObject로 type-safe JSON을 만들고, 분류나 데이터 추출에 사용할 수 있다고 설명합니다.

예시 구조는 이렇습니다.

import { z } from 'zod';

export const InstructionIntentSchema = z.object({
  kind: z.enum([
    'status_requested',
    'explanation_requested',
    'plan_requested',
    'workspace_change_requested',
    'review_requested',
    'confirmation_requested',
    'cancel_requested',
    'unknown',
  ]),
  confidence: z.number().min(0).max(1),
  writePermission: z.enum(['granted', 'denied', 'ask_first', 'not_applicable']),
  targetType: z.enum(['code', 'document', 'ui', 'config', 'workspace', 'unknown']),
  targetRefs: z.array(z.string()),
  reason: z.string(),
});

라우터 반환값도 단순 kind만 두지 말고 이렇게 바꾸는 게 좋습니다.

export type InstructionIntent =
  | {
      kind: 'status_requested';
      confidence: number;
      reason: string;
    }
  | {
      kind: 'workspace_change_requested';
      confidence: number;
      writePermission: 'granted' | 'ask_first';
      targetType: 'code' | 'document' | 'ui' | 'config' | 'workspace' | 'unknown';
      targetRefs: string[];
      reason: string;
    }
  | {
      kind: 'reply_requested' | 'plan_requested' | 'explanation_requested' | 'review_requested';
      confidence: number;
      reason: string;
    }
  | {
      kind: 'unknown';
      confidence: number;
      reason: string;
    };

이렇게 하면 라우팅뿐 아니라 UI에도 쓸 수 있습니다.

분류: workspace_change_requested
쓰기 권한: granted
대상: ui/component
근거: "수정해줘", "컴포넌트", "반영"
4. semantic router를 중간 계층으로 넣을 수 있습니다

키워드 배열은 “표현이 바뀌면” 바로 약해집니다.

진행 상황 알려줘
어디까지 됐어?
지금 뭐 하고 있어?
현재까지 처리된 내용 요약해줘
작업 로그 보여줘

이런 문장들은 모두 상태 요청이지만 키워드 목록이 계속 늘어납니다. 이때는 각 intent별 예시 문장을 임베딩해두고, 사용자 입력과 가장 가까운 intent로 라우팅하는 semantic router가 잘 맞습니다. Semantic Router 프로젝트도 LLM 생성 대기 없이 semantic vector space를 이용해 요청을 라우팅하는 빠른 decision layer라고 설명합니다. 관련 연구에서도 semantic routing이 standalone LLM prompting보다 정확도와 효율을 높일 수 있다고 보고합니다.

예시는 이런 식입니다.

const ROUTE_EXAMPLES = {
  status_requested: [
    '현재 어디까지 진행됐어?',
    '작업 상태 알려줘',
    '지금 뭐 하고 있어?',
    '진행 상황 요약해줘',
  ],
  workspace_change_requested: [
    '이 컴포넌트 수정해줘',
    '파일에 반영해줘',
    '새 문서를 생성해줘',
    '해당 로직 구현해줘',
  ],
  plan_requested: [
    '어떻게 수정하면 좋을까?',
    '구현 계획을 설명해줘',
    '작업 전에 방향을 정리해줘',
  ],
  explanation_requested: [
    '수정하지 말고 설명만 해줘',
    '이 코드가 무슨 의미인지 알려줘',
    '방법만 알려줘',
  ],
};

다만 semantic router도 단독으로 쓰면 안 됩니다. “수정하지 말고” 같은 부정문은 embedding 유사도에서 workspace_change_requested와 가까워질 수 있으므로, no-write 룰은 semantic router보다 앞에 둬야 합니다.

5. 실제 추천 라우팅 알고리즘

현실적인 구현은 아래 순서가 가장 좋습니다.

export async function classifyInstructionIntent(
  content: string,
  context: InstructionRoutingContext,
): Promise<InstructionIntent> {
  const normalized = normalizeInstruction(content);
  const deterministic = classifyByRules(normalized, context);

  if (deterministic.confidence >= 0.85) {
    return deterministic;
  }

  const semantic = await classifyBySemanticExamples(normalized);

  if (semantic.confidence >= 0.78 && !hasConflict(deterministic, semantic)) {
    return mergeEvidence(deterministic, semantic);
  }

  const llm = await classifyByStructuredModel(normalized, context);

  return applySafetyGate(mergeEvidence(deterministic, semantic, llm), context);
}

핵심은 “모든 입력을 LLM으로 보내자”가 아닙니다.

단계	역할	장점
Rule	명확한 문장 즉시 처리	빠름, 비용 없음, 예측 가능
Semantic	표현 다양성 처리	키워드 누락 보완
Structured LLM	애매한 문맥 판단	복합 의도 처리
Safety Gate	실제 실행 전 최종 차단	오분류 피해 감소

Microsoft Semantic Kernel도 예전의 planner가 프롬프트로 함수를 고르게 하던 방식에서, 최근에는 function calling을 기본적인 계획/실행 방식으로 사용한다고 설명합니다. 이 흐름과 맞춰 보면, “분류 → 도구/작업 선택 → 실행”을 모두 자연어 문자열로 처리하기보다 typed function/tool boundary로 옮기는 게 좋습니다