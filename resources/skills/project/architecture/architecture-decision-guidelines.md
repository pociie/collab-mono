# Architecture Decision Guidelines

이 문서는 Collab 프로젝트에서 반복적으로 마주치는 아키텍처 결정 유형과 각 유형에서 올바른 선택을 내리기 위한 기준을 기록한다.

아키텍처 결정의 핵심은 **트레이드오프 분석**이다. 정답은 없고, 어떤 특성을 우선시할 것인지의 선택이 있을 뿐이다.  
결정을 내릴 때는 항상 "이 결정이 어떤 특성을 강화하고, 어떤 특성을 약화시키는가"를 묻는다.

---

## 1. 결합도 분석 도구 — Connascence

결합 강도를 판단할 때 **Connascence** 프레임워크를 사용한다.  
두 요소가 함께 변경되어야 하는 의존 관계를 표현하며, 강도가 약할수록 좋은 설계다.

### Static Connascence (소스 코드 레벨, 약함 → 강함)

| 종류 | 의미 | 예시 |
|---|---|---|
| 이름(Name) | 같은 이름을 함께 바꿔야 함 | 함수 이름 변경 |
| 타입(Type) | 같은 타입을 공유함 | 파라미터 타입 |
| 의미(Meaning) | 같은 값의 의미를 공유함 | 매직 넘버, 상수 |
| 알고리즘(Algorithm) | 같은 알고리즘을 구현해야 함 | 해시 계산 공유 |

### Dynamic Connascence (런타임 레벨, 더 강함 → 가장 강함)

| 종류 | 의미 | 예시 |
|---|---|---|
| 실행 순서(Execution) | 특정 순서로 실행되어야 함 | init() 먼저, run() 나중 |
| 타이밍(Timing) | 동시에 실행되어야 함 | 경쟁 조건 |
| 값(Value) | 여러 값이 함께 변경되어야 함 | 상태 동기화 |
| ID(Identity) | 같은 인스턴스를 참조해야 함 | 싱글턴 의존 |

**설계 원칙:** Static Connascence를 선호한다. Dynamic은 최대한 Static으로 변환한다.  
강한 결합(Value, Identity)이 필요하면 같은 Aggregate 안에 두는 것이 맞다는 신호다.

### 결합도 특성

- **강도(Strength)**: 얼마나 쉽게 리팩터링할 수 있는가. 강할수록 변경 비용이 크다.
- **지역성(Locality)**: 두 요소가 물리적으로 가까울수록 강한 결합이 허용된다. (같은 파일 > 같은 모듈 > 다른 feature)
- **차수(Degree)**: 영향을 받는 요소의 수. 적을수록 좋다.

---

## 2. 응집도 목표 — 기능적 응집

각 컴포넌트(AR, use case, adapter)는 **기능적 응집(Functional Cohesion)**을 목표로 한다.  
모든 구성 요소가 단 하나의 기능을 수행하기 위해 협력한다.

| 응집도 종류 | 강도 | 판단 |
|---|---|---|
| 기능적 (Functional) | 가장 강함 | ✅ 목표 |
| 순차적 (Sequential) | 강함 | ✅ 허용 |
| 소통적 (Communicational) | 보통 | ⚠️ 재검토 고려 |
| 절차적 (Procedural) | 약함 | ❌ 분리 검토 |
| 시간적 (Temporal) | 약함 | ❌ 분리 검토 |
| 논리적 (Logical) | 매우 약함 | ❌ 분리 필요 |
| 우연적 (Coincidental) | 없음 | ❌ 즉시 분리 |

---

## 3. 계층 배치 결정

### "이 코드는 어느 레이어에 두어야 하는가?"

```
domain/          — 비즈니스 규칙·불변식·도메인 계산 (외부 의존 없음)
application/     — 포트 인터페이스 + 유스케이스 조합 (adapter 미참조)
adapters/        — 외부 시스템 연결 (SDK, React, engine)
composition/     — feature 간 조합 (단방향)
```

**결정 트리:**

```
이 코드가 비즈니스 규칙을 표현하는가?
  YES → domain/
  NO  → 외부 시스템(SDK, DB, UI)에 의존하는가?
          YES → adapters/
          NO  → 여러 domain AR을 조합하는가?
                  YES → application/use-cases/
                  NO  → application/ports/
```

**자주 틀리는 배치:**

| 잘못된 위치 | 올바른 위치 | 이유 |
|---|---|---|
| domain에서 `nanoid()` 사용 | application use case에서 ID 생성 후 domain 함수에 전달 | domain은 외부 라이브러리 금지 |
| repository에서 도메인 규칙 검증 | domain 함수에서 검증, repository는 저장만 | 규칙이 repository에 갇히면 재사용 불가 |
| use case에서 도메인 계산 직접 구현 | domain 함수를 호출 | 규칙 변경 시 use case가 오염됨 |

---

## 4. Feature 범위 결정

### "이 책임이 이 feature에 속하는가?"

**판단 기준:**

| 질문 | YES | NO |
|---|---|---|
| 이 feature만의 비즈니스 지식이 필요한가? | 이 feature에 둔다 | 상류에서 주입받는다 |
| 이 데이터의 생명주기를 이 feature가 관리해야 하는가? | 이 feature에 둔다 | 다른 feature가 관리한다 |
| 이 feature 없이도 존재할 수 있는 개념인가? | 다른 feature에 둔다 | 이 feature에 둔다 |
| 이미 다른 파이프라인이 수집·관리하는 데이터인가? | outbound port로 읽는다 | 이 feature에서 수집한다 |

**경계 패턴:**
- **상류 주입**: 모델 라이선스(API 키), MCP 연결 정보 — feature 밖에서 결정
- **outbound port 읽기**: 기존 파이프라인 신호 — `HarnessSignalGateway` 패턴
- **ACL 변환**: 다른 feature 타입을 이 feature 타입으로 투영 — `createAgentWorkflowRegistry()`

---

## 5. Feature 간 통합 패턴 결정

### "두 feature가 어떻게 연결되어야 하는가?"

**결합 강도에 따른 패턴 선택:**

| 상황 | 패턴 | 이유 |
|---|---|---|
| 다른 feature의 뷰 모델을 이 feature 도메인에서 사용 | ACL (Anti-Corruption Layer) | 다른 feature 타입 변경이 이 feature에 전파되지 않게 |
| 두 feature를 조합하는 외부 진입점 필요 | Composition Layer | 단방향 의존 유지 |
| 기존 파이프라인 데이터를 읽기만 함 | Outbound Port (Gateway) | 파이프라인 내부 변경과 격리 |
| 두 feature가 같은 이벤트에 반응 | 이벤트/포트를 통해 | 직접 참조 금지 |

**의존 방향 원칙 (절대 위반 금지):**
```
domain ← application ← adapters
feature-A → (composition) → feature-B  // 단방향
```

---

## 6. Outbound Port 타입 결정

### "어떤 종류의 outbound port가 필요한가?"

| Port 역할 | 이름 패턴 | 예시 |
|---|---|---|
| 도메인 AR 저장·조회 | `XxxRepository` | `WorkflowDeclarationRepository` |
| 외부 실행 요청 | `XxxProcessor` / `XxxRunner` | `InstructionProcessor` |
| 외부 목록·등록 | `XxxRegistry` | `WorkflowRegistry` |
| 기존 파이프라인 읽기 전용 | `XxxGateway` | `HarnessSignalGateway` |
| 외부 알림·전송 | `XxxPublisher` | (이벤트 발행) |

**Repository 메서드 명명:** CRUD 동사(`insert`, `update`, `delete`) 대신 도메인 동작으로 명명한다.

```typescript
// ✅ 도메인 동작
findByDeclaration(declarationId: string): WorkflowQualityProfile
observationRecorded(declarationId: string, obs: WorkflowObservation): void

// ❌ CRUD
insert(profile: WorkflowQualityProfile): void
update(id: string, data: Partial<WorkflowQualityProfile>): void
```

---

## 7. Aggregate 경계 결정

### "이 두 개념은 같은 AR인가, 다른 AR인가?"

**같은 AR에 두어야 하는 기준 (Connascence of Value — 값이 함께 변해야 함):**
- 항상 함께 일관성이 유지되어야 하는가?
- 하나가 변하면 다른 하나도 반드시 변해야 하는가?

**다른 AR로 분리해야 하는 기준:**
- 독립적인 생명주기를 가지는가?
- ID로 참조해도 충분한가?
- 독립적으로 조회·변경되는가?
- 하나가 무한정 커질 수 있는가? (예: Conversation AR과 Channel AR 분리)

---

## 8. 자동화 범위 결정

### "이 작업을 자동화할 수 있는가?"

**자동화 가능 기준 (모두 충족해야 함):**
1. 결과가 되돌릴 수 있는가? (`rollbackSnapshot` 저장 가능)
2. Safety 게이트와 무관한가?
3. 충분한 관찰 데이터가 쌓였는가? (`requiredObservationCount` 충족)
4. Cooling period가 지났는가?
5. 일별 자동 적용 한도 이내인가?

**자동화 불가 기준 (하나라도 해당하면 사람이 결정):**
- Safety 게이트 관련 도메인 변경
- 롤백 경로가 없는 변경
- 충분한 데이터 없이 확신도만으로 판단하는 변경
