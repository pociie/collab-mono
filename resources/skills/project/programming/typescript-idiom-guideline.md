# TypeScript Idiom Guideline

이 문서는 Collab 프로젝트에서 TypeScript를 사용하는 방식과 언어 기능을 어떤 의도로 활용하는지를 기록한다.  
언어의 기능적 표현보다 **아키텍처 특성을 타입 시스템으로 강제하는 방법**에 초점을 둔다.

---

## 1. Value Object — 불변성 강제

모든 VO의 필드는 `readonly`로 선언한다.  
불변성을 관례가 아닌 타입 시스템으로 강제한다.

```typescript
// ✅ 불변 VO
type FlowLimits = {
  readonly trigger: TriggerCondition;
  readonly context: ContextStrategy;
  readonly maxSessionWait: SessionWait;
  readonly maxCoordination: CoordinationLimit;
};

// ❌ 변경 가능한 VO — 불변식을 관례에만 의존
type FlowLimits = {
  trigger: TriggerCondition;
  context: ContextStrategy;
};
```

**변환은 새 인스턴스를 반환한다:**

```typescript
// ✅ 새 인스턴스 반환
const flowSpecAdjusted = (
  decl: WorkflowDeclaration,
  spec: Partial<WorkflowSpec>,
): WorkflowDeclaration => ({ ...decl, spec: { ...decl.spec, ...spec } });

// ❌ 기존 인스턴스 수정
decl.spec.trigger = 'approval_required'; // readonly 위반
```

---

## 2. 구조적 불변식 — Literal Type

런타임 검증이 아닌 컴파일 타임에 특정 값을 강제할 때 literal type을 사용한다.

```typescript
// ✅ Safety 게이트 자동 적용 불가를 타입으로 강제
type ImprovementPolicy = {
  readonly safetyGateAutoApply: false; // false만 허용, true를 대입하면 컴파일 오류
};

// 잘못된 정책은 타입 오류로 발견됨
const badPolicy: ImprovementPolicy = {
  safetyGateAutoApply: true, // ❌ Type 'true' is not assignable to type 'false'
};
```

**언제 사용하는가:**
- 비즈니스 규칙상 절대 변경되면 안 되는 값
- Safety 게이트처럼 구조적으로 보장해야 하는 불변식

---

## 3. 판별 유니온 (Discriminated Union) — 변형 타입

하나의 개념이 여러 변형을 가질 때 `kind` 필드로 판별하는 유니온 타입을 사용한다.

```typescript
// ✅ 판별 유니온 — kind로 변형 구분
type ImprovementTarget =
  | { kind: 'workflow_spec';     declarationId: string; field: keyof WorkflowSpec; suggested: string }
  | { kind: 'execution_policy'; declarationId: string; field: keyof ExecutionPolicy; suggested: string }
  | { kind: 'agent_instruction'; agentId: string; appendix: string }
  | { kind: 'quality_gate';      agentId: string; gate: QualityGate };

// 타입 가드로 안전하게 분기
const applyTarget = (target: ImprovementTarget) => {
  switch (target.kind) {
    case 'workflow_spec':     return applySpecChange(target);
    case 'agent_instruction': return applyInstructionChange(target);
    // 새 kind 추가 시 switch가 exhaustive check를 강제함
  }
};
```

**도메인 이벤트에 적용:**

```typescript
type WorkflowStreamEvent =
  | { kind: 'agent_started';     agentId: string }
  | { kind: 'handoff_initiated'; fromAgentId: string; toAgentId: string }
  | { kind: 'policy_exceeded';   reason: 'max_coordination' | 'max_session_wait' }
  | { kind: 'workflow_completed'; finalOutput: string };
```

**언제 사용하는가:**
- 하나의 타입이 서로 다른 구조를 가지는 여러 상태를 표현할 때
- switch/if 분기에서 타입 안전성이 필요할 때
- 새 변형 추가 시 처리 누락을 컴파일러가 잡아야 할 때

---

## 4. 타입 가드 (Type Guard) — 이벤트 분기

도메인 이벤트 핸들러에서 분기할 때 타입 가드를 사용한다.  
`if (event.kind === 'x')` 직접 비교보다 재사용 가능한 가드 함수로 분리한다.

```typescript
// 타입 가드 정의
export const isHandoffInitiated = (
  e: WorkflowStreamEvent,
): e is Extract<WorkflowStreamEvent, { kind: 'handoff_initiated' }> =>
  e.kind === 'handoff_initiated';

export const isPolicyExceeded = (
  e: WorkflowStreamEvent,
): e is Extract<WorkflowStreamEvent, { kind: 'policy_exceeded' }> =>
  e.kind === 'policy_exceeded';

// 이벤트 핸들러에서 사용
for await (const event of streamWorkflow(...)) {
  if (isHandoffInitiated(event)) { /* 플로우 상태 업데이트 */ }
  if (isPolicyExceeded(event))   { /* 정책 초과 처리 */ }
}
```

---

## 5. 제네릭 컨텍스트 스레딩

SDK나 실행 레이어에서 컨텍스트 타입을 전체 호출 체인에 전파할 때 제네릭 타입 파라미터를 사용한다.

```typescript
// ✅ 컨텍스트 타입이 전체 체인에 전파됨
type AgentRuntimeContext = {
  missionId: string;
  workAreaIds: string[];
  contextItems: WorkflowContextItem[];
  coordinationCount: number;
  sessionStartedAt: Date;
};

// Agent, handoff, Runner 모두 같은 컨텍스트 타입을 공유
const agent = new Agent<AgentRuntimeContext>({ ... });
const result = await Runner.run(agent, input, { context: ctx });
// result.context는 AgentRuntimeContext 타입
```

**언제 사용하는가:**
- 실행 컨텍스트가 여러 계층을 통과해야 할 때
- 컨텍스트 타입 불일치를 컴파일 타임에 잡아야 할 때

---

## 6. AsyncIterable — 스트리밍 도메인 이벤트

스트리밍 실행 결과를 도메인 이벤트 타입으로 표현할 때 `AsyncIterable<T>`를 사용한다.

```typescript
// ✅ 스트리밍 결과를 도메인 이벤트로 표현
const streamWorkflow = async function* (
  workflow: CompiledWorkflow,
  input: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
): AsyncIterable<WorkflowStreamEvent> {
  // SDK 스트리밍 이벤트를 도메인 이벤트로 변환하며 yield
  for await (const sdkEvent of Runner.stream(workflow.entryAgent, input, { context: ctx })) {
    yield translateToStreamEvent(sdkEvent, ctx);
  }
};

// 소비자 — SDK를 직접 알지 못함
for await (const event of streamWorkflow(workflow, input, ctx, policy)) {
  if (isWorkflowCompleted(event)) { /* 완료 처리 */ }
}
```

**언제 사용하는가:**
- SDK 스트리밍 결과를 도메인 언어로 추상화할 때
- 소비자가 SDK 타입을 직접 다루지 않아야 할 때
- 실시간 UI 업데이트가 필요한 장기 실행 작업

---

## 7. Inbound Port 인터페이스 패턴

애플리케이션 진입점을 `conduct` 메서드를 가진 인터페이스로 표현한다.

```typescript
// ✅ Inbound Port 패턴 — 동사형 이름, conduct 메서드
export interface RecordWorkflowObservation {
  conduct(input: {
    declarationId: string;
    observation: WorkflowObservation;
  }): void;
}

export interface ProposeImprovement {
  conduct(input: {
    declarationId: string;
  }): ImprovementProposalOutcome;
}
```

**원칙:**
- 인터페이스 이름은 동사형 (무엇을 하는가)
- 입력은 단일 객체 파라미터로 묶는다 (확장 시 하위 호환)
- 반환 타입은 도메인 타입 (SDK 타입 금지)

---

## 8. 타입 안전한 도메인 상수

도메인 상수를 `as const`로 선언해 리터럴 타입 추론을 활용한다.

```typescript
// ✅ as const — 각 값이 string이 아닌 리터럴 타입으로 추론됨
const DEFAULT_FLOW_LIMITS = {
  trigger: 'approved_event_only',
  context: 'recent_outputs',
  autoRoute: true,
} as const;
// 타입: { trigger: 'approved_event_only'; context: 'recent_outputs'; autoRoute: true }

// ❌ as const 없이 — string으로 넓혀짐
const DEFAULT_FLOW_LIMITS = {
  trigger: 'approved_event_only', // 타입: string
};
```

**언제 사용하는가:**
- 도메인 기본값을 상수로 선언할 때
- 상수 값이 타입 검사에 활용되어야 할 때
