# Component Design Guidelines

이 문서는 Collab 프로젝트에서 도메인 컴포넌트(AR, Entity, VO, 도메인 함수)를 설계할 때 따르는 구체적인 기준과 반복 패턴을 기록한다.

모든 컴포넌트는 **기능적 응집(Functional Cohesion)**을 목표로 한다.  
하나의 컴포넌트는 단 하나의 책임을 완전하게 담당한다.

---

## 1. 도메인 요소 타입 결정

### 판단 기준표

| 질문 | YES | NO |
|---|---|---|
| 독립적인 생명주기가 있는가? | Aggregate Root (AR) 후보 | — |
| 외부에서 ID로 직접 참조되는가? | AR 확정 | — |
| AR 내부에서 ID로 추적되어야 하는가? | Entity | — |
| 상태가 변하는가? | Entity | Value Object (VO) |
| 값으로 동등성을 판단하는가? | VO 확정 | — |

### AR 경계 결정 원칙

```
같은 AR에 두어야 하는 것:
  → 항상 함께 일관성이 유지되어야 하는 데이터
  → 하나의 트랜잭션으로 변경되어야 하는 데이터

다른 AR로 분리해야 하는 것:
  → 독립적으로 조회·변경되는 개념
  → ID 참조로 충분한 개념
  → 하나가 무한정 커질 수 있는 개념
  → 독립적으로 생성·삭제되는 개념
```

**AR 간 참조는 항상 ID로만 한다:**
```typescript
// ✅ ID 참조
type WorkflowDeclaration = {
  fromAgentId: string;   // AgentDefinition AR의 ID
  toAgentId: string;
};

// ❌ 직접 참조 — AR 경계 침범
type WorkflowDeclaration = {
  fromAgent: AgentDefinition;
};
```

---

## 2. Value Object 설계 패턴

### 기본 원칙

- 모든 필드를 `readonly`로 선언한다.
- 변환은 새 인스턴스를 반환한다. 기존 인스턴스를 수정하지 않는다.
- 동등성은 ID가 아닌 값으로 판단한다.

### VO 분리 패턴 — 관심사 충돌 시

하나의 VO가 서로 다른 두 가지 관심사를 담을 때 분리한다.

```
판단 기준:
  "이 VO의 필드 중 일부는 프레임워크가 해석하고,
   나머지는 이 도메인만 아는 비즈니스 제약이다"
  → 분리 신호
```

```typescript
// ❌ 관심사가 혼재된 VO
type FlowLimits = {
  triggerLimit: string;    // 프레임워크 라우팅 조건
  contextLimit: string;    // 프레임워크 컨텍스트 전략
  maxSessionWait: string;  // Collab 비즈니스 SLA
  maxCoordination: string; // Collab 비즈니스 SLA
};

// ✅ 분리된 VO
type WorkflowSpec = {       // 프레임워크가 해석하는 라우팅
  trigger: TriggerCondition;
  context: ContextStrategy;
  autoRoute: boolean;
};

type ExecutionPolicy = {    // Collab 고유 SLA 제약
  maxSessionWait: SessionWait;
  maxCoordination: CoordinationLimit;
};
```

### 구조적 불변식 패턴 — 값이 절대 바뀌면 안 될 때

타입 레벨에서 강제하면 런타임이 아닌 컴파일 타임에 보장된다.

```typescript
// ❌ 런타임 검증 — 컴파일러가 모름
type ImprovementPolicy = {
  safetyGateAutoApply: boolean; // 항상 false여야 하지만 boolean으로 선언
};

// ✅ 컴파일 타임 강제 — 다른 값은 타입 오류
type ImprovementPolicy = {
  safetyGateAutoApply: false; // literal type으로 고정
};
```

### 계산형 VO 패턴 — 저장하지 않고 매번 계산

데이터를 증분 저장하는 대신 필요할 때마다 소스에서 계산하는 패턴.

```
판단 기준:
  - 소스 데이터에서 결정적으로 계산 가능한가? (같은 입력 → 같은 출력)
  - 저장 비용보다 계산 비용이 낮은가?
  → 계산형 VO 적합
```

```typescript
// ✅ 계산형 VO — WorkflowQualityProfile[]에서 매번 계산
const computeHeatmap = (
  profiles: WorkflowQualityProfile[],
  gatewaySignals: QualitySignal[],
): QualityHeatmap

// ❌ 증분 저장 — 중간 집계를 별도 저장하면 일관성 유지가 어렵다
```

### 정책 VO 패턴 — 자동화 수준을 도메인으로 표현

자동화 임계값·제한·예외를 하나의 VO로 표현한다.

```typescript
// ✅ 정책 VO — 모든 자동화 제어 조건을 한 곳에
type ImprovementPolicy = {
  readonly autoApplyThreshold: number;       // 확신도 ≥ 이 값이면 자동 적용
  readonly proposeThreshold: number;         // 확신도 ≥ 이 값이면 사용자 제안
  readonly coolingPeriodHours: number;       // 같은 필드 재변경 금지 시간
  readonly maxAutoApplyPerDay: number;       // 일별 자동 적용 한도
  readonly requiredObservationCount: number; // 최소 관찰 수
  readonly safetyGateAutoApply: false;       // Safety 게이트는 항상 불가
};
```

---

## 3. 도메인 함수 설계

### 도메인 함수로 두어야 하는 것

| 기준 | 예시 | 이유 |
|---|---|---|
| 비즈니스 규칙(가드) | `canAccept`, `isBlocking`, `autoApplyEligible` | 규칙이 여러 곳에서 반복됨 |
| 도메인 계산 | `progressOf`, `assessQuality`, `computeHeatmap` | 계산 로직이 비즈니스 지식을 포함 |
| 불변식 포함 변환 | `replyDelivered`, `improvementAccepted` | "이 상태여야만" 규칙이 있음 |
| 의미 있는 팩토리 | `flowDeclared`, `agentDefined` | 생성 시점·조건이 도메인 지식 |
| 복합 가드 | `autoApplyEligible(proposal, policy, count, date)` | 여러 불변식 조합이 비즈니스 정책 |

### 제거해야 하는 것 (일차 함수)

단순히 상태 필드 하나를 바꾸는 함수는 도메인 함수가 아니다.

```typescript
// ❌ 일차 함수 — use case에서 직접 처리
const setAutoShare = (decl: WorkflowDeclaration, value: boolean) =>
  ({ ...decl, autoShare: value })

// ✅ 도메인 함수 — 비즈니스 이벤트와 불변식
const improvementAccepted = (proposal: ImprovementProposal): ImprovementProposal => {
  if (proposal.status !== 'pending') throw new ProposalAlreadySettledError();
  return { ...proposal, status: 'accepted' };
}
```

### 함수 이름 기준

함수 이름은 "어떻게 상태를 바꾸는가"가 아니라 "비즈니스에서 무슨 일이 일어났는가"를 표현한다.

| ❌ 기술 동작 | ✅ 비즈니스 이벤트 |
|---|---|
| `createFlow` | `flowDeclared` |
| `updateSpec` | `flowSpecAdjusted` |
| `addObservation` | `observationRecorded` |
| `applyChange` | `improvementAccepted` |
| `regenerate` | `flowArtifactsRefreshed` |

---

## 4. AR 내 데이터 관리 패턴

### 슬라이딩 윈도우 패턴

무한정 증가하는 컬렉션을 AR 내부에서 제한하는 패턴.

```typescript
// ✅ 슬라이딩 윈도우 — 최근 N개만 유지
const observationRecorded = (
  profile: WorkflowQualityProfile,
  obs: WorkflowObservation,
  windowSize = 20,
): WorkflowQualityProfile => ({
  ...profile,
  observations: [...profile.observations, obs].slice(-windowSize),
});
```

적용 기준:
- 전체 이력이 아닌 "최근 경향"이 중요한 데이터
- AR이 무한정 커지면 안 되는 경우
- 과거 데이터가 소급 계산에 필요하지 않은 경우

### Rollback Snapshot 패턴

자동 변경 전 상태를 저장해 복원 가능하게 하는 패턴.

```typescript
type AppliedImprovement = {
  readonly rollbackSnapshot: {
    declarationSnapshot?: WorkflowDeclaration; // 변경 전 선언
    agentSnapshot?: AgentDefinition;           // 변경 전 에이전트
  };
};
```

적용 기준:
- 자동으로 도메인 상태를 변경하는 모든 경우
- 변경 결과가 예상과 다를 수 있는 경우

---

## 5. Repository 설계

### 메서드 명명 원칙

CRUD 동사 대신 도메인 동작으로 명명한다.

```typescript
// ✅ 도메인 동작으로 명명
interface WorkflowQualityProfileRepository {
  findByDeclaration(declarationId: string): WorkflowQualityProfile;
  findAll(): WorkflowQualityProfile[];
  save(profile: WorkflowQualityProfile): void;
}

// ❌ CRUD 동사
interface WorkflowQualityProfileRepository {
  get(id: string): WorkflowQualityProfile;
  insert(profile: WorkflowQualityProfile): void;
  update(id: string, data: Partial<WorkflowQualityProfile>): void;
}
```

### 책임 원칙

Repository는 저장과 조회만 담당한다. 도메인 규칙을 검증하지 않는다.

```typescript
// ❌ Repository가 도메인 규칙을 알고 있음
save(profile: WorkflowQualityProfile): void {
  if (profile.observations.length > 20) throw new Error('Too many observations');
  this.db.upsert(profile);
}

// ✅ 도메인 함수에서 검증, Repository는 저장만
// use case에서:
const updated = observationRecorded(profile, obs); // 슬라이딩 윈도우: domain 함수
repository.save(updated);                          // 저장만: repository
```
