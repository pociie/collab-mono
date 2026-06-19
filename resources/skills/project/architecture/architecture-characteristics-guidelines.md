# Architecture Characteristics Guidelines

이 문서는 Collab 프로젝트의 아키텍처 품질 속성(architectural characteristics)과 각 속성이 설계 결정에 미치는 영향을 기록한다.

아키텍처 특성은 세 가지 기준을 충족한다:
1. 도메인 기능이 아닌 비기능 설계 관심사를 다룬다
2. 특정 아키텍처 구조나 패턴을 요구한다
3. 이 특성이 없으면 시스템이 목표를 달성할 수 없다

> **선택 원칙:** "완벽한 아키텍처를 추구하지 않는다. 가장 나쁘지 않은 아키텍처를 선택한다."  
> 특성들은 서로 충돌한다. 우선순위를 정하고 트레이드오프를 명시한다.

---

## 1. 이 프로젝트의 특성 우선순위

특성이 충돌할 때 다음 순서로 판단한다.

```
도메인 순수성 (Domain Purity)     — 최우선. 다른 모든 특성의 기반.
     ↓
유지보수성 (Maintainability)      — 변경 비용이 낮아야 한다.
테스트 가능성 (Testability)       — 외부 의존 없이 검증할 수 있어야 한다.
     ↓
이식성 (Portability)             — SDK·프레임워크를 교체할 수 있어야 한다.
     ↓
신뢰성 (Reliability)             — 자동화된 변경은 되돌릴 수 있어야 한다.
관찰 가능성 (Observability)       — 무슨 일이 왜 일어났는지 알 수 있어야 한다.
     ↓
안전성 (Safety)                  — Safety 게이트 결정은 항상 사람이 한다.
```

---

## 2. 각 특성의 의미와 설계 함의

### 도메인 순수성 (Domain Purity) — 최우선

**의미:** `domain/` 레이어는 TypeScript 순수 타입과 함수만 포함한다. React, SDK, engine을 import하지 않는다.

**설계 함의:**
- 새 도메인 개념을 추가할 때 외부 라이브러리 import가 필요하면 → adapter 레이어에 둔다
- 도메인 함수의 파라미터·반환 타입은 모두 도메인 타입이어야 한다
- ID 생성(`nanoid`)처럼 사소한 외부 의존도 application use case로 이동한다

**충돌 시 판단:**
- 도메인 순수성 vs 표현력: 도메인 순수성 우선. SDK 타입이 더 표현력이 있어도 도메인 타입으로 추상화한다.
- 도메인 순수성 vs 편의: 항상 도메인 순수성 우선.

---

### 구조적 특성 (Structural Characteristics)

#### 유지보수성 (Maintainability)

**의미:** 비즈니스 규칙 변경이 하나의 파일 또는 하나의 레이어에만 영향을 준다.

**설계 함의:**
- 비즈니스 규칙 → `domain/` 함수에만 존재한다. use case에 같은 규칙을 쓰지 않는다.
- feature 간 결합은 `composition/` 또는 ACL adapter를 통해서만 허용한다.
- SDK 업그레이드 → `adapters/outbound/framework/`만 수정하면 된다.

**측정 기준:** 하나의 비즈니스 규칙 변경이 수정해야 하는 파일 수. 2개 초과면 설계 재검토 신호.

#### 테스트 가능성 (Testability)

**의미:** 도메인 함수는 외부 의존 없이 단위 테스트할 수 있다.

**설계 함의:**
- 도메인 함수는 순수 함수여야 한다 — 같은 입력에 같은 출력.
- side effect(저장, 네트워크)는 use case에서 발생하고, 도메인 함수는 값만 반환한다.
- 테스트에서 Repository는 in-memory 구현으로 대체할 수 있다.

#### 이식성 (Portability)

**의미:** AI SDK를 OpenAI에서 다른 프레임워크로 교체할 수 있다.

**설계 함의:**
- SDK 타입은 `engine.ts`를 통해서만 외부에 노출된다.
- 도메인 타입(`WorkflowSpec.trigger`)이 SDK 타입(`input_filter`)을 직접 참조하지 않는다.
- 프레임워크 교체 시 `adapters/outbound/framework/` 디렉터리만 수정하면 된다.

---

### 운영적 특성 (Operational Characteristics)

#### 신뢰성 (Reliability)

**의미:** 자동화된 변경이 잘못됐을 때 시스템을 이전 상태로 돌릴 수 있다.

**설계 함의:**
- 자동 적용되는 모든 변경은 `rollbackSnapshot`을 저장한다.
- Rollback 경로가 없는 자동화는 허용하지 않는다.
- Cooling period를 통해 같은 필드가 반복 변경되는 것을 방지한다.

#### 관찰 가능성 (Observability)

**의미:** 시스템이 무엇을 했고, 왜 했는지 사용자가 알 수 있다.

**설계 함의:**
- SDK 실행은 `TracingProcessor`를 통해 자동으로 `WorkflowObservation`을 생성한다.
- 자동 적용된 모든 변경은 `AppliedImprovement` 이력으로 남는다.
- 품질 신호는 `HarnessQualityDashboard`에서 언제든 조회 가능해야 한다.
- 스트리밍 이벤트는 도메인 언어(`WorkflowStreamEvent`)로 변환해 소비자에게 전달한다.

---

### 횡단 관심사 (Cross-Cutting Characteristics)

#### 안전성 (Safety)

**의미:** Safety 게이트와 관련된 도메인 결정은 자동화할 수 없다.

**설계 함의:**
- Safety gate 신호 기반 `WorkflowDeclaration` 수정 → 자동 적용 구조적 불가.
- `ImprovementPolicy.safetyGateAutoApply: false` — `boolean`이 아닌 literal type으로 컴파일 타임 강제.
- Safety 관련 QualityGate(자동 차단)는 예외 — 차단은 가능, 수정은 불가.

#### 도메인 언어 일관성 (Ubiquitous Language)

**의미:** 코드·문서·대화에서 같은 개념을 같은 이름으로 부른다.

**설계 함의:**
- 새 개념을 도입하면 `features/*/README.md`의 도메인 언어 지침 섹션에 먼저 추가한다.
- 기술 용어(`callback`, `store`, `input`)를 도메인 어휘로 변환하는 규칙은 `concept-modeling.md`에 있다.
- feature 간 같은 개념을 다른 이름으로 부르면 ACL에서 변환한다.

---

## 3. 특성 충돌 시 트레이드오프 판단표

| 충돌 상황 | 우선 선택 | 이유 |
|---|---|---|
| 도메인 순수성 vs SDK 표현력 | 도메인 순수성 | SDK는 교체 가능, 도메인은 불변 |
| 유지보수성 vs 파일 수 최소화 | 유지보수성 | 파일이 많아도 변경 비용이 낮은 게 낫다 |
| 이식성 vs 개발 속도 | 이식성 | adapter 없이 직접 쓰면 나중에 교체 비용이 크다 |
| 자동화 vs 안전성 | 안전성 | Safety 게이트는 어떤 이유로도 자동화하지 않는다 |
| 관찰 가능성 vs 성능 | 관찰 가능성 | 트레이싱 비용보다 버그 탐지 가치가 크다 |
| 완전한 기능 vs 단순성 | 단순성 | "지금 필요하지 않은 특성은 지원하지 않는다" |
