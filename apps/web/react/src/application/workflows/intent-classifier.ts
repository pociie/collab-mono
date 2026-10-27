export type ChatIntentKind =
  | 'workflow_modify' // 에이전트 순서/병렬/게이트 변경
  | 'step_adjust' // 특정 step 모델/지침 변경
  | 'mission_execute' // 선택된 mission의 goal 작업 실행/재개
  | 'agent_instruction' // 일반 AI 작업 지시
  | 'status_query'; // 현재 진행 상태 조회

export interface ClassifiedIntent {
  kind: ChatIntentKind;
  confidence: 'high' | 'low';
}

const STATUS_QUERY_PATTERNS = [
  /지금.*어떻게|현재.*어떻게|어떻게.*됐/,
  /몇 번째/,
  /진행.*상태|상태.*진행|얼마나.*남/,
  /지금.*실행|실행.*중.*상태/,
  /완료.*됐나|됐나.*완료/,
];

const WORKFLOW_MODIFY_PATTERNS = [
  /순서.*바꿔|바꿔.*순서|순서.*변경|변경.*순서/,
  /병렬.*실행|동시에.*실행|같이.*실행/,
  /승인.*필요|승인.*추가|승인.*없애/,
  /에이전트.*변경|에이전트.*바꿔|담당.*바꿔/,
  /단계.*제거|삭제.*단계|빼줘/,
  /reorder|parallel|approval/i,
];

const STEP_ADJUST_PATTERNS = [
  /지시.*추가|추가.*지시|프롬프트.*추가/,
  /모델.*변경|모델.*바꿔/,
  /claude|gpt|llama|mistral|qwen/i,
  /instruction/i,
];

const MISSION_EXECUTE_PATTERNS = [
  /(?:미션|작업|goal|목표).*(?:실행|진행|시작|착수|재개)/i,
  /(?:실행|진행|시작|착수|재개).*(?:미션|작업|goal|목표)/i,
  /^(?:응|네|예|좋아|확인|동의)[.!。\s]*(?:이제\s*)?(?:작업을?\s*)?(?:진행|실행|시작|재개)(?:해|하|시켜)/i,
];

export function classifyIntent(text: string): ClassifiedIntent {
  const trimmed = text.trim();

  if (STATUS_QUERY_PATTERNS.some(p => p.test(trimmed)))
    return { kind: 'status_query', confidence: 'high' };
  if (WORKFLOW_MODIFY_PATTERNS.some(p => p.test(trimmed)))
    return { kind: 'workflow_modify', confidence: 'high' };
  if (STEP_ADJUST_PATTERNS.some(p => p.test(trimmed)))
    return { kind: 'step_adjust', confidence: 'high' };
  if (MISSION_EXECUTE_PATTERNS.some(p => p.test(trimmed)))
    return { kind: 'mission_execute', confidence: 'high' };
  return { kind: 'agent_instruction', confidence: 'low' };
}
