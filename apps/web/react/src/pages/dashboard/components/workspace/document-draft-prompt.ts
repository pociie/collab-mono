const PLAN_REQUEST_PATTERN = /(?:계획|로드맵|plan|roadmap)/iu;
const RESEARCH_PLAN_REQUEST_PATTERN =
  /(?:조사(?:를)?\s*(?:하고\s*싶|하기\s*위|할\s*수\s*있도록)|진행할\s*수\s*있도록[^\n]*(?:문서|자료)|(?:document|guide)[^\n]*(?:to|for)\s+research)/iu;

const MISSION_AUTHORING_REFERENCES = [
  'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/references/plan-document-template.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/SKILL.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/references/readiness-review-protocol.md',
  'artifacts/agents/agent-operation/skill/planning-and-task-breakdown/SKILL.md',
  'artifacts/agents/agent-operation/skill/planning-and-task-breakdown/references/plan-writing-protocol.md',
] as const;

const PLAN_AUTHORING_REFERENCES = [
  'artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md',
  'artifacts/agent-loop/execution-preparation/prompt-assistance/skill/prepare-instruction-envelope/SKILL.md',
  'artifacts/knowledge/ai/prompt-design-and-quality-engineering.md',
] as const;

export interface DocumentDraftPromptInput {
  readonly title: string;
  readonly areaLabel: string;
  readonly dueDate: string;
  readonly userPrompt: string;
}

export function buildDocumentDraftPrompt(input: DocumentDraftPromptInput): string {
  return [
    '대시보드 문서 에디터에서 바로 편집하고 렌더링할 수 있는 Markdown 문서 초안을 작성해 주세요.',
    '',
    '[결과 계약]',
    '응답은 한국어 Markdown 문서 원문만 제공하세요.',
    '코드 펜스, YAML frontmatter, .collab.yaml, 대화형 서문, 작성 과정 설명 또는 후속 질문은 포함하지 마세요.',
    '요청된 문서 목적에 맞는 본문만 작성하고 인증 정보나 런타임 설정은 포함하지 마세요.',
    `첫 번째 H1 제목은 반드시 "${input.title}"로 작성하세요.`,
    `문서 제목: ${input.title}`,
    `작업 범주: ${input.areaLabel}`,
    `마감일: ${input.dueDate}`,
    ...missionAuthoringInstructions(),
    ...(isPlanDocumentRequest(input.userPrompt) ? planDocumentInstructions() : []),
    '',
    '[사용자 요청 — 원문을 문서 목적의 최우선 근거로 사용]',
    input.userPrompt,
  ].join('\n');
}

export function isPlanDocumentRequest(userPrompt: string): boolean {
  return PLAN_REQUEST_PATTERN.test(userPrompt) || RESEARCH_PLAN_REQUEST_PATTERN.test(userPrompt);
}

function planDocumentInstructions(): readonly string[] {
  return [
    '',
    '[계획 문서 스킬 컨텍스트]',
    '계획 스킬 프로필: plan-document-generation/v1',
    '적용 스킬: loop-plan-generation, planning-and-task-breakdown, plan-execution-readiness-review, prepare-instruction-envelope',
    '이 컨텍스트는 HITL로 사용자 보완 답변을 받은 뒤에도 원 요청과 함께 유지하여 다시 적용하세요.',
    '',
    '[계획 스킬 출처]',
    ...PLAN_AUTHORING_REFERENCES.map(reference => `- ${reference}`),
    '위 참조의 원문이나 파일 경로를 결과 문서에 복사하지 말고, 아래에 캡슐화한 계획 생성·준비도 원칙을 적용하세요.',
    '실행 환경에서 참조 파일을 직접 읽을 수 없더라도 이 컨텍스트만으로 완결된 계획 문서를 작성하세요.',
    '',
    '[계획 문서 계약]',
    '- 문서 상태는 draft_pending_readiness입니다. 계획 작성 완료를 실행 준비 완료나 실행 승인으로 표현하지 마세요.',
    '- 이 요청의 결과는 조사나 실행 자체가 아니라, 다른 실행자가 이어서 수행할 수 있는 실행 가능한 계획 문서입니다.',
    '- 목적과 목표 결과, 현재 알려진 사실과 미확정 사항, 범위와 비목표를 분리하세요.',
    '- 조사 질문, 우선할 출처 유형, 최신성 기준, 교차 검증 방법, 출처 충돌 처리 방법을 명시하세요.',
    '- 사용자 소유 정보가 부족하면 추측하지 말고 미확정 사항과 HITL 확인 질문으로 보존하세요.',
    '- 하나의 bounded active slice로 실행할 수 있는 Mission들로 나누고 각 Mission에 목적, 산출물, 의존성, 완료 기준, 검증, 중단 조건을 연결하세요.',
    '- 위험, 의존성, 중단 조건, 최종 검증, 완료 기준을 포함하세요.',
    '- 아직 수행하지 않은 조사나 검증을 완료된 사실처럼 표현하지 마세요.',
    '- 장소, 기간 등 필수 정보가 없으면 임의로 확정하지 말고 미확정 사항과 실행 전 확인 항목으로 기록하세요.',
    '- 최신 외부 정보가 필요한 경우 공식 1차 출처를 우선하는 조사 절차를 계획하되, 이 문서 생성 단계에서 실제 최신 정보를 조사했다고 주장하지 마세요.',
  ];
}

function missionAuthoringInstructions(): readonly string[] {
  return [
    '',
    '[Mission 계획·준비 스킬 컨텍스트]',
    'Mission 스킬 프로필: bounded-mission-generation/v1',
    '적용 스킬: loop-plan-generation, planning-and-task-breakdown, plan-execution-readiness-review',
    '계획 생성 스킬의 실행 가능한 bounded slice 원칙과 계획 준비 스킬의 의존성·검증·중단 조건 원칙을 모든 문서의 Mission에 적용하세요.',
    '문서의 주된 목적을 달성하기 위해 후속 실행자가 수행할 수 있는 Mission을 작성하되, 계획 작성 자체를 실행 완료나 승인으로 표현하지 마세요.',
    '필수 컨텍스트가 부족한 Mission은 값을 추측하지 말고 의존성 또는 중단 조건에 HITL 확인 필요 사항을 명시하세요.',
    'Mission은 독립적으로 배포·중단·승인할 수 있거나 별도 소유자와 상위 산출물이 필요한 결과 단위입니다.',
    'Goal은 하나의 Mission 결과를 만들기 위한 순차적이거나 상호 의존적인 실행 단계입니다.',
    '실행 순서가 다르다는 이유만으로 새 Mission을 만들지 말고, 같은 목적·소유권·완료 판단을 공유하는 단계는 한 Mission의 Goal들로 묶으세요.',
    '서로 독립적으로 완료 판단할 수 있고 산출물·소유권·중단 경계가 분리되는 경우에만 여러 Mission으로 나누세요.',
    '',
    '[Mission 스킬 출처]',
    ...MISSION_AUTHORING_REFERENCES.map(reference => `- ${reference}`),
    '위 참조의 경로를 결과 문서에 복사하지 말고 아래 Mission 계약에 캡슐화된 원칙만 적용하세요.',
    '',
    '[Mission 추출 계약]',
    'Mission 추출 계약: collab-anchor-v1',
    'Mission-Goal 구조 계약: collab-mission-goals-v1',
    '- 반드시 `## Missions` 섹션을 만들고 실행 가능한 Mission을 한 개 이상 작성하세요.',
    '- 각 Mission 바로 앞에 고유하고 안정적인 `<!-- collab:anchor id="mission-영문-소문자-숫자-하이픈" -->` 주석을 한 줄로 작성하세요.',
    '- 앵커 다음 줄은 반드시 `### Mission: {제목}` 형식이어야 합니다.',
    '- 각 Mission에는 목적, 산출물, 의존성, 완료 기준, 검증, 중단 조건을 명시하세요.',
    '- 여섯 상세 필드는 각각 `목적:`, `산출물:`, `의존성:`, `완료 기준:`, `검증:`, `중단 조건:` 레이블과 비어 있지 않은 값으로 작성하세요.',
    '- 각 Mission에는 `#### Goals` 하위 섹션과 한 개 이상의 `##### Goal: {제목}`을 작성하세요.',
    '- 각 Goal에도 목적, 산출물, 의존성, 완료 기준, 검증, 중단 조건을 같은 레이블로 모두 작성하세요.',
    '- 예를 들어 동일한 날씨 통계 결과를 위한 범위 확정, 데이터 준비, 통계 산출은 별도 Mission 세 개가 아니라 한 Mission의 Goal 세 개입니다.',
    '- Mission 앵커는 결과 문서에서 Mission 후보를 결정적으로 추출하기 위한 식별자이며 중복되면 안 됩니다.',
  ];
}
