# Feature Implementation Workflow

이 문서는 Collab 프로젝트에서 새 feature를 설계하고 구현하는 **전체 절차**를 기록한다.  
각 단계에서 AI가 무엇을 해야 하는지, 언제 다음 단계로 넘어가는지, 무엇을 확인해야 하는지를 담는다.

> **이 문서가 다루는 범위:**  
> 요구사항 파악 → 설계 문서 작성 → 피드백 반복 → 코드 구현 → 검증까지 한 feature의 전체 흐름.  
>
> **관련 문서 (각 단계의 상세 판단 기준):**  
> - 설계 판단 → `concept-modeling.md`  
> - 소통 방식 → `communication-convention.md`  
> - 계획 작성 → `subject-plan-wrting.md`  
> - 아키텍처 결정 → `project/architecture/`  
> - TypeScript 관용구 → `project/programming/typescript-idiom-guideline.md`

---

## 전체 절차 개요

```
Phase 1 — 자료 수집
  기존 코드, 내부 리소스, 외부 프레임워크 문서
       ↓
Phase 2 — 설계 + 피드백 루프
  협력 식별 → README 초안 → 질문 → 피드백 → README 갱신 (반복)
       ↓  [설계 확정 조건 충족]
Phase 3 — 스킬 문서 갱신
  이번 설계에서 생긴 새 패턴을 resources/skills에 반영
       ↓
Phase 4 — 구현 준비
  디렉터리 생성, TodoWrite 초기화, 구현 순서 확정
       ↓
Phase 5 — 도메인 레이어 구현
  VO → AR → domain/index.ts
       ↓  [도메인 전환 조건 충족]
Phase 6 — 애플리케이션 레이어 구현
  outbound ports → inbound ports → use cases → application/index.ts
       ↓  [애플리케이션 전환 조건 충족]
Phase 7 — 어댑터 + 진입점 구현
  shared types → SDK 어댑터 → index.ts / engine.ts
       ↓
Phase 8 — 검증
  의존성 규칙 grep → import 경로 확인 → fitness suite
```

---

## Phase 1 — 자료 수집

### 읽어야 할 것 (순서 중요)

```
1. 기존 UI 파일 (*.jsx)
   — 어떤 데이터 구조가 쓰이는가? (상수 배열, 상태 객체)
   — 어떤 이벤트 핸들러가 있는가? (도메인 함수 이름 후보)
   — 어떤 탭/모드가 있는가? (협력 분리 경계 후보)

2. 관련 feature의 README와 domain 타입 파일
   — 이미 정의된 개념이 무엇인가?
   — 이 feature가 의존하거나 참조하는 AR이 있는가?

3. 내부 리소스 파일
   — resources/harness/: 하네스 지표 정의
   — resources/skills/: 설계 원칙 (concept-modeling.md 필수)

4. 외부 프레임워크 문서 (필요한 경우)
   — MCP 먼저 확인 (claude mcp list)
   — Context7 → WebFetch → WebSearch 순서
```

### 전환 조건

- 사용할 외부 프레임워크의 핵심 TypeScript API를 파악했는가?
- 기존 feature와의 의존 관계를 파악했는가?
- 하네스 지표 중 이 feature와 관련된 것을 식별했는가?

---

## Phase 2 — 설계 + 피드백 루프

### 협력 식별

```
1. "이 기능에서 독립적으로 발생하는 관심사는 무엇인가?" 나열
2. 각 관심사에 단 하나의 동사 이름을 붙인다
3. 각 협력: "이 협력이 없으면 어떤 use-case가 불가능한가?" 확인
4. 분리 신호 확인: "수집하면서 동시에 분석한다" → 분리
```

### README 초안 작성

`subject-plan-wrting.md`의 README 포함 섹션 기준을 따른다.  
**핵심:** 확정할 수 없는 설계 결정을 반드시 Q1, Q2... 형태로 문서 끝에 명시한다.

### 피드백 루프

```
README 초안 제출
  ↓
사용자 피드백 (질문 답변 + 방향 수정)
  ↓
README 업데이트 (해당 번호만 정확히 반영)
  ↓
반복 (설계 확정 조건 충족까지)
```

**피드백 루프 중단 조건 (설계 확정):**
- 모든 설계 질문에 답변이 왔거나, 자율 판단으로 처리하기로 했는가?
- feature 경계(무엇을 관리하지 않는지)가 명시되었는가?
- 각 협력의 존재 이유를 한 문장으로 설명할 수 있는가?
- 구현 순서 테이블이 README에 작성되었는가?

> **설계 확정 전에는 절대 구현을 시작하지 않는다.**

---

## Phase 3 — 스킬 문서 갱신

설계 과정에서 이 프로젝트에서 처음 등장한 패턴이 있으면 관련 스킬 문서에 추가한다.  
구현 전에 하는 이유: 구현 중 동일한 결정을 다시 내리는 낭비를 막기 위해서다.

### 갱신 기준

| 새로 등장한 것 | 추가 위치 |
|---|---|
| 새 도메인 패턴 (VO 분리, 구조적 불변식 등) | `concept-modeling.md` |
| 새 아키텍처 결정 기준 | `architecture-decision-guidelines.md` |
| 새 컴포넌트 설계 패턴 | `component-design-guidelines.md` |
| 새 TypeScript 관용구 | `typescript-idiom-guideline.md` |
| 새 소통 패턴 | `communication-convention.md` |

### 갱신하지 않는 것

- 이번 feature에만 해당하는 도메인 지식 (코드에 있으면 충분)
- 이미 기존 문서에 있는 패턴의 반복
- 구현 세부사항 (타입 이름, 메서드 이름)

---

## Phase 4 — 구현 준비

### 디렉터리 구조 생성

구현 전에 전체 폴더를 한 번에 만든다. 파일을 쓰면서 디렉터리를 만들면 실수가 생긴다.

```bash
mkdir -p \
  features/{name}/domain/agent-definition \
  features/{name}/domain/workflow-declaration \
  features/{name}/domain/preset \
  features/{name}/domain/quality \
  features/{name}/application/ports/inbound \
  features/{name}/application/ports/outbound \
  features/{name}/application/use-cases \
  features/{name}/adapters/inbound/react \
  features/{name}/adapters/outbound/framework/{sdk-name} \
  features/{name}/test \
  features/{name}/fitness
```

### TodoWrite 초기화

README의 구현 순서 테이블을 그대로 TodoWrite에 옮긴다.  
- 한 번에 하나만 `in_progress`
- 완료 즉시 `completed`로 표시
- 단계를 건너뛰지 않는다

### 구현 순서 확정 원칙

```
의존성 없는 것 먼저 → 의존하는 것 나중
도메인 → 애플리케이션 → 어댑터 → 진입점
```

---

## Phase 5 — 도메인 레이어 구현

### 구현 순서

```
1. VO — 외부 의존이 없는 것부터
   예: WorkflowSpec, ExecutionPolicy, HandoffSpec

2. 다른 VO를 참조하는 VO
   예: WorkflowArtifacts (WorkflowSpec + ExecutionPolicy 참조)

3. AR — VO를 조합하고 도메인 함수를 포함
   예: WorkflowDeclaration, AgentDefinition, WorkflowQualityProfile

4. domain/index.ts — 모든 타입과 함수를 re-export
```

### 도메인 파일 작성 규칙

```typescript
// ✅ 도메인 파일은 외부 라이브러리를 import하지 않는다
// ✅ 다른 도메인 파일만 import한다
// ✅ 모든 VO 필드는 readonly
// ✅ 도메인 함수는 새 인스턴스를 반환 (변이 없음)
// ✅ ID 생성(nanoid 등)은 application use case에서 한다
```

### 전환 조건 (→ Phase 6)

- `domain/index.ts`가 모든 도메인 타입과 함수를 re-export하는가?
- 도메인 파일 중 외부 라이브러리(SDK, React, nanoid 등)를 import하는 것이 없는가?

```bash
# 검증: domain이 외부를 import하지 않는지 확인
grep -rn "^import" features/{name}/domain --include="*.ts" | grep -v "from '\.\." | grep -v "from '\./"
```

---

## Phase 6 — 애플리케이션 레이어 구현

### 구현 순서

```
1. outbound ports (repositories.ts)
   — 저장소 인터페이스, 외부 파이프라인 게이트웨이 인터페이스
   — 도메인 타입만 참조

2. inbound ports (각 use case 인터페이스)
   — conduct 메서드를 가진 인터페이스
   — 입력/출력 타입 정의 포함

3. use cases (각 팩토리 함수)
   — createXxxUseCase(ports...): InboundPort 패턴
   — 도메인 함수 + 포트를 조합
   — 비즈니스 규칙은 도메인 함수에게 위임

4. application/index.ts
   — 포트 타입 re-export
   — 팩토리 함수 re-export
```

### use case 작성 규칙

```typescript
// ✅ use case는 도메인 함수를 호출한다. 도메인 규칙을 직접 구현하지 않는다
// ✅ use case는 adapter를 import하지 않는다
// ✅ 입력 유효성 검사는 domain guard 함수에게 위임한다
// ✅ satisfies로 반환 타입을 명시한다
```

### 전환 조건 (→ Phase 7)

- 모든 inbound port에 대응하는 use case 팩토리가 있는가?
- `application/index.ts`가 모든 포트와 팩토리를 export하는가?
- use case 파일 중 adapter 경로를 import하는 것이 없는가?

```bash
grep -rn "from.*adapters" features/{name}/application --include="*.ts"
# 출력 없어야 정상
```

---

## Phase 7 — 어댑터 + 진입점 구현

### 구현 순서

```
1. 공유 타입 파일 (adapters/outbound/framework/{sdk}/types.ts)
   — SDK 런타임 컨텍스트 타입
   — 스트리밍 이벤트 타입
   — SDK 설정 타입

2. SDK 어댑터 파일 (구현 의존 순서로)
   — MCP 레지스트리 (다른 어댑터가 참조)
   — Agent 팩토리
   — Handoff 빌더
   — 실행 엔진 조합

3. React 어댑터 (UI 이벤트 타입)
   — agent-preset-ui-action.ts

4. engine.ts
   — SDK 어댑터 팩토리만 공개
   — 소비자가 SDK를 직접 import하지 않아도 됨

5. index.ts
   — domain + application만 공개
   — adapter는 공개하지 않음
```

### import 경로 규칙 (NodeNext 모듈)

```typescript
// ✅ .js 확장자 사용
import { agentDefined } from '../../domain/index.js';

// ❌ .ts 확장자 — NodeNext에서 오류
import { agentDefined } from '../../domain/index.ts';
```

---

## Phase 8 — 검증

### 1. 의존성 규칙 검증

```bash
# domain이 adapter를 참조하지 않는가?
grep -rn "from.*adapters" features/{name}/domain --include="*.ts"

# application이 adapter를 참조하지 않는가?
grep -rn "from.*adapters" features/{name}/application --include="*.ts"

# 위 두 명령 출력이 없어야 정상
```

### 2. import 경로 검증

```bash
# .ts 확장자 import가 없는가? (NodeNext는 .js 필요)
grep -rn "from '.*\.ts'" features/{name} --include="*.ts"

# 출력이 없어야 정상
```

### 3. fitness suite 실행

```bash
node features/fitness/run-ui-fitness.mjs
```

fitness 파일이 없으면 다음을 수동 확인한다:
- domain/index.ts가 모든 도메인 요소를 export하는가?
- index.ts가 adapter를 export하지 않는가?
- engine.ts가 SDK 어댑터만 공개하는가?

### 4. 구현 완료 체크리스트

```
도메인:
  [ ] 모든 AR, Entity, VO가 구현되었는가?
  [ ] README의 export 함수 목록과 실제 구현이 일치하는가?
  [ ] domain 파일이 외부 라이브러리를 import하지 않는가?

애플리케이션:
  [ ] 모든 inbound port 인터페이스가 있는가?
  [ ] 모든 outbound port 인터페이스가 있는가?
  [ ] 각 port에 대응하는 use case 팩토리가 있는가?

어댑터:
  [ ] SDK 런타임 타입이 types.ts에 정의되었는가?
  [ ] engine.ts가 SDK를 추상화하는가?

진입점:
  [ ] index.ts가 adapter를 직접 export하지 않는가?
  [ ] engine.ts가 domain/application 타입을 export하지 않는가?
```

---

## 단계별 자율 판단 기준

각 단계에서 AI가 멈추지 않고 진행할 수 있는 결정:

| 단계 | 자율 판단 가능 | 멈추고 확인 필요 |
|---|---|---|
| Phase 1 | 어떤 파일을 먼저 읽을지 | 외부 MCP 추가 필요 여부 |
| Phase 2 | 타입 이름, 파일명 | feature 경계, 상류 주입 여부 |
| Phase 3 | 어떤 스킬 문서에 추가할지 | 기존 원칙과 충돌 여부 |
| Phase 4 | 디렉터리 구조 | README와 다른 구조가 필요한 경우 |
| Phase 5 | VO 구현 순서, 함수 시그니처 | 새 AR 경계 결정 필요 시 |
| Phase 6 | use case 구현 세부사항 | 포트 인터페이스 설계 변경 |
| Phase 7 | SDK 어댑터 구현 방식 | SDK 미설치 → 스텁 여부 결정 |
| Phase 8 | 의존성 grep 방법 | fitness 오류 해결 방향 |

---

## 자주 하는 실수

### 구현 시작을 너무 일찍 하는 경우

설계 질문이 남아있는 상태에서 구현하면 나중에 대규모 수정이 발생한다.  
**기준:** "이 결정이 구현된 코드에 영향을 주는가?" → YES이면 먼저 확인한다.

### 도메인에 외부 의존을 추가하는 경우

```typescript
// ❌ domain 파일에서
import { nanoid } from 'nanoid';
const agentDefined = (name: string) => ({ id: nanoid(), name });

// ✅ application use case에서 ID 생성
const agent = agentDefined(ids.agentId, 'team', name, role);
```

### index.ts에 adapter를 포함하는 경우

```typescript
// ❌ index.ts — adapter 공개
export { createOpenAIWorkflowEngine } from './adapters/...';

// ✅ engine.ts에서만 공개
export { createOpenAIWorkflowEngine } from './adapters/...';
```

### SDK 미설치 상태에서 어댑터 구현 시도

SDK가 설치되어 있지 않으면 어댑터 구현 대신 **types.ts** (타입 정의)와 **스텁 주석**으로 처리한다.  
도메인·애플리케이션 레이어는 SDK와 무관하게 완성할 수 있다.

### NodeNext에서 .ts 확장자 사용

```typescript
// ❌ NodeNext 오류
import type { X } from '../ports/inbound/x.ts';

// ✅
import type { X } from '../ports/inbound/x.js';
```
