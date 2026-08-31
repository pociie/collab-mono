# Agent Runtime Domain Collaboration Refactor Start Plan

## Purpose

This document is the starting plan for refactoring `features/agent-runtime` while preserving the current behavior.

Use it with:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [agent-runtime-domain-collaboration-refactor-next-plan.md](./agent-runtime-domain-collaboration-refactor-next-plan.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)

The work should not begin as a broad rewrite.
It should proceed as small behavior-preserving slices that move procedural runtime decisions into reusable domain collaborations.

If the implementation requires a public contract change, aggregate ownership change, or bounded-context model change, stop the implementation and explain the model change before continuing.

## 2026-07-01 Working Agreement

이 문서는 `domain-collaboration-refactor` skill을 적용해 `features/agent-runtime` 리팩토링을 시작하기 위한 우선 계획 문서다.

리팩토링 작업자는 다음 합의를 지킨다.

- 현재 기능을 유지하는 범위에서만 코드를 변경한다.
- public inbound, read-model, composition, application port contract는 호환성을 유지한다.
- 설계 변경이 필요한 경우 즉시 구현을 멈추고 모델 변경안을 먼저 설명한다.
- 현재 application 계층에 흩어진 절차적 판단을 도메인 협력으로 옮긴다.
- 도메인 협력은 bounded context root, aggregate root, entity, value object, policy, domain service, factory의 역할로 구분한다.
- factory는 aggregate root 생성 또는 rehydrate만 담당한다.
- policy는 판단만 하고 상태를 변경하지 않는다.
- domain service는 여러 aggregate snapshot, ref, value object, policy decision을 조합하되 lifecycle state를 소유하지 않는다.
- application use-case는 load, delegate, persist, project 역할에 집중한다.
- SDK, CLI, MCP process, filesystem, storage, websocket, NestJS, provider detail은 domain 계층에 들어가지 않는다.

이 문서의 목적은 곧바로 대규모 구조 변경을 지시하는 것이 아니다.
먼저 현재 기능을 기준선으로 삼고, 작은 behavior-preserving slice를 통해 도메인 협력을 점진적으로 강화한다.

## Refactor Entry Protocol

작업을 시작할 때에는 다음 순서를 고정한다.

1. [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)을 읽는다.
2. [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)를 읽는다.
3. [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)에서 책임 경계와 bounded context 후보를 확인한다.
4. [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)에서 aggregate, policy, domain service, factory 코드 패턴을 확인한다.
5. 현재 변경하려는 application/use-case/helper가 어떤 externally visible runtime capability를 만족하는지 먼저 분류한다.
6. public contract 변화 없이 옮길 수 있는 가장 작은 slice만 선택한다.
7. focused test, typecheck, full feature test를 통해 기능 보존을 확인한다.

이 순서를 생략하고 파일 이름이나 현재 클래스 이름에서 바로 리팩토링 대상을 정하지 않는다.

## Externally Visible Runtime Capabilities

리팩토링 대상은 현재 source object와 1대1로 매핑하지 않는다.
먼저 `agent-runtime`이 외부에 제공해야 하는 runtime capability로 분류한다.

| Capability                        | Meaning                                                                                                         |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Determine execution readiness     | 현재 작업이 즉시 실행 가능한지, context, handoff, capability, trust, gate 측면에서 차단 요소가 있는지 판단한다. |
| Prepare runtime execution package | 모델, SDK, CLI, workflow executor가 사용할 provider-neutral execution package를 준비한다.                       |
| Resolve context deficiency        | 실행 전 부족하거나 위험하거나 stale한 context를 reload, revision, reuse 관점에서 설명한다.                      |
| Continue work across handoff      | 이전 세션, 이전 context, 다른 agent handoff를 runtime material로 이어받는다.                                    |
| Establish execution configuration | agent capability, tool, skill, MCP, hook, sandbox, approval, output contract를 실행 설정으로 정합화한다.        |
| Choose collaboration shape        | single-agent, companion-agent, dynamic multi-agent workflow 중 어떤 협력이 필요한지 evidence로 판단한다.        |
| Prepare workflow execution        | dynamic workflow materialization, companion turn, sub-agent work package를 준비한다.                            |
| Judge trust and governance        | confidence, consensus, approval, review, negotiation, revision, block 여부를 gate로 표현한다.                   |
| Execute provider-neutral run      | provider detail과 분리된 run lifecycle, result validation, failure, retry, completion을 표현한다.               |
| Record runtime observation        | SDK/CLI/driver event를 normalized timeline, trace, evidence trail로 기록한다.                                   |
| Evaluate quality                  | harness metric, heatmap, regression, finding, quality gate를 평가한다.                                          |
| Propose improvement               | observation과 quality result를 바탕으로 proposal, apply, reject, rollback lifecycle을 표현한다.                 |

작업자는 현재 application helper가 위 capability 중 무엇을 지원하는지 먼저 적고, 그 다음 DDD 요소를 선택한다.

## Current Module State To Respect

현재 `features/agent-runtime/domain/`에는 이미 다음 경계가 존재한다.
새 도메인 디렉터리를 추가하기 전에 이 경계를 재사용할 수 있는지 먼저 확인한다.

```text
agent-definition/
confidence/
context-package/
decision-gate/
execution-configuration/
handoff/
quality/
runtime-collaboration/
runtime-preparation/
runtime-session/
tooling/
trace/
workflow-declaration/
```

위 경계 안에서 해결할 수 없는 경우는 모델 변경 신호다.
이때에는 코드를 계속 수정하지 않고 다음 내용을 설명한다.

1. 현재 코드가 만족하지 못하는 runtime capability
2. 부족한 도메인 개념
3. 새 bounded context 또는 aggregate root가 필요한 이유
4. public contract 영향
5. 기존 기능 보존을 위한 migration path

## First Refactor Target Candidates

첫 구현 pass는 다음 application 파일군을 분류하는 것부터 시작한다.

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

분류 결과는 다음 중 하나여야 한다.

| Classification                                                  | Move direction                                  |
| --------------------------------------------------------------- | ----------------------------------------------- |
| Aggregate lifecycle or invariant                                | Aggregate root method                           |
| Owned entity behavior                                           | Aggregate root method delegating to entity      |
| Permission, sufficiency, compatibility, trust, quality judgment | Policy returning a decision value object        |
| Multiple aggregate snapshots or policy results coordination     | Domain service                                  |
| Root creation or rehydration                                    | Factory                                         |
| Domain state to public output conversion                        | Application projector or read model             |
| Provider, SDK, CLI, MCP, filesystem, framework detail           | Adapter, application projection, or composition |

분류가 애매하면 코드를 옮기지 않고 classification note를 먼저 남긴다.

## Slice Definition

하나의 slice는 다음 형식으로 정의한다.

```text
Move <specific reusable judgment, invariant, lifecycle transition, or read material>
from <current application/helper location>
to <aggregate root/value object/policy/domain service>
while preserving <public output shape or behavior>.
```

좋은 slice 예시는 다음과 같다.

- `runtime-tool-projection.ts`에 있는 provider-neutral capability access 판단을 `tooling` domain value object로 이동한다.
- `context-load-planning.ts`의 reusable missing-context 판단을 `ContextPackage` read decision 또는 material domain service로 이동한다.
- `dynamic-workflow-evidence-compiler.ts`의 특정 evidence family 하나를 `DecisionGate` policy decision으로 이동한다.
- `prepare-runtime-execution-use-case.ts`의 readiness 조건 하나를 `RuntimePreparation` 또는 `Gate` collaboration으로 이동한다.

나쁜 slice 예시는 다음과 같다.

- application 디렉터리 전체를 domain으로 이동한다.
- public inbound port를 동시에 바꾼다.
- provider driver 변경과 domain model 변경을 한 slice에서 처리한다.
- 여러 bounded context를 한 번에 병합한다.

## Stop Conditions

다음 조건이 하나라도 발생하면 코드를 중단하고 설계 변경 설명으로 전환한다.

- public inbound, read-model, composition export 변경이 필요하다.
- 기존 use-case input/output shape 변경이 필요하다.
- factory가 aggregate root가 아닌 decision, policy, service, adapter를 반환해야 한다.
- policy가 aggregate state를 변경해야 한다.
- domain service가 lifecycle state를 소유해야 한다.
- aggregate root가 다른 aggregate 내부 entity를 저장하거나 변경해야 한다.
- domain 계층이 SDK, CLI, MCP process, filesystem, storage, websocket, NestJS, provider 타입을 import해야 한다.
- `agent-runtime` domain/application이 `conversation` 또는 `chat-gateway` 내부 모델에 직접 의존해야 한다.
- compatibility wrapper 없이 현재 기능을 유지할 수 없다.

이 조건은 리팩토링 속도를 늦추기 위한 것이 아니라, 현재 기능을 보존하면서 모델을 선명하게 유지하기 위한 안전장치다.

## Refactor Goal

`agent-runtime` should provide the runtime domain for AI agent execution.

It should keep providing the existing capabilities:

- preparing runtime work;
- preparing context and continuation material;
- projecting tools, skills, MCP, hooks, sandbox, and output contracts into runtime configuration;
- planning single-agent, companion-agent, or multi-agent execution;
- evaluating execution confidence, readiness, and decision gates;
- normalizing runtime traces;
- evaluating quality and improvement signals;
- running through provider-neutral execution drivers.

The refactor goal is to make those capabilities easier to maintain by expressing them through:

- aggregate roots that own lifecycle transitions and invariants;
- entities that provide focused behavior inside an aggregate;
- value objects that carry reusable domain meaning;
- policies that judge without mutating state;
- domain services that coordinate aggregate snapshots, value objects, or policy decisions;
- factories that create or rehydrate aggregate roots only.

## Ownership Boundary

`agent-runtime` owns runtime preparation and governance.

It must not own:

- conversation intent classification;
- chat websocket publication;
- workspace approval UI delivery;
- chat service orchestration;
- concrete OpenAI, Strands, CLI, MCP, filesystem, storage, NestJS, or provider framework details inside domain code;
- imports from `conversation` or `chat-gateway` internals.

`chat-gateway` remains the orchestrator that combines feature modules.
`conversation` and `agent-runtime` must remain independently usable through public surfaces.

## Public Compatibility Boundary

These files are compatibility boundaries:

```text
features/agent-runtime/inbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/composition/index.ts
features/agent-runtime/application/ports/inbound/*
```

Do not casually change these files while refactoring.
If a change is required, stop and describe:

1. the current contract limitation;
2. the required model change;
3. affected consumers;
4. migration path;
5. test impact.

## Target Collaboration Contexts

The current responsibility design is expressed through these bounded-context targets.
They are ownership targets, not a command to move files mechanically.

| Bounded context       | Root aggregate       | Main collaboration                                                                                             |
| --------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------- |
| Runtime Preparation   | `RuntimePreparation` | Decide whether runtime work can become a prepared execution package.                                           |
| Runtime Material      | `ContextPackage`     | Load, inspect, reuse, reload, and revise runtime context or continuation material.                             |
| Runtime Capability    | `Configuration`      | Establish safe tools, skills, MCP, hooks, sandbox, approval, output contract, and provider-neutral projection. |
| Runtime Collaboration | `Collaboration`      | Shape single-agent, companion-agent, or multi-agent cooperation.                                               |
| Runtime Governance    | `Gate`               | Decide proceed, pause, approval, review, revision, negotiation, or block states.                               |
| Runtime Execution     | `Run`                | Represent provider-neutral execution lifecycle, result validation, failure, retry, and completion.             |
| Runtime Observation   | `Timeline`           | Normalize runtime events, trace records, evidence trails, and explanations.                                    |
| Runtime Quality       | `Assessment`         | Evaluate context engineering, workflow, tool use, output contract, handoff, and harness quality.               |
| Runtime Improvement   | `Proposal`           | Propose, review, apply, observe, reject, or roll back runtime engineering improvements.                        |

## Code Pattern Rules

### Aggregate Roots

Aggregate roots own state transitions and invariants.

Rules:

- public mutating methods return `void`;
- public read methods return domain-named value objects, snapshots, references, or decision objects;
- reusable read decisions should not be raw booleans only;
- existing boolean helpers may remain as compatibility wrappers;
- fields and owned collections stay private;
- owned entities are mutated only through their aggregate root;
- collection mechanics stay behind intention-revealing private methods.

Preferred:

```ts
requestReload(loadRequest: LoadRequest): void {
  this.ensureReloadTargetsLoadedItem(loadRequest);
  this.markRelatedFindingAsReloadRequested(loadRequest);
}

private ensureReloadTargetsLoadedItem(loadRequest: LoadRequest): void {
  if (!this.hasLoadedItem(loadRequest.itemRef())) {
    throw new DomainInvariantViolation('Reload request targets unknown context item.');
  }
}

private hasLoadedItem(itemRef: ContextItemRef): boolean {
  return this.items.some((item) => item.matches(itemRef));
}
```

Avoid:

```ts
if (!this.items.some(item => item.ref().equals(loadRequest.itemRef()))) {
  throw new Error('...');
}
```

### Policies

Policies judge and do not mutate aggregate state.

Policies should return decision value objects that explain:

- decision result;
- reasons;
- evidence or thresholds used;
- expected caller action.

### Domain Services

Domain services coordinate multiple aggregate snapshots, policy decisions, or value objects.

They may return:

- a domain value object;
- an aggregate create input;
- a domain command material object that an aggregate root can apply.

They must not own lifecycle state.

### Factories

Factories create or rehydrate aggregate roots only.

Allowed:

```ts
export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}
```

Avoid:

```ts
export interface ConfigurationFactory {
  assessCompatibility(input: CompatibilityInput): CompatibilityDecision;
}
```

Judgment belongs to policies or domain services.
Factory return values should be aggregate roots.

### Use Cases

Application use cases should become thin coordinators.

They may:

- load current data through ports or repositories;
- call factories, policies, domain services, and aggregate roots;
- persist or project domain state;
- call outbound ports.

They should not:

- own business invariants;
- make readiness, sufficiency, capability, confidence, quality, or collaboration decisions through inline branching;
- instantiate concrete domain collaborators directly;
- mutate aggregate-owned entities;
- pass provider or framework objects into domain code.

Use guard clauses instead of nested `else` blocks.

```ts
const validation = resultValidation.validate(input);

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run.snapshot();
}

run.complete(validation.result());
return run.snapshot();
```

## Initial Execution Plan

### Step 0. Baseline

Run and record the current baseline:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

Do not hide pre-existing failures inside refactor changes.

### Step 0-1. Read The Modeling Inputs

Before changing code, read the current modeling documents and use them as the refactor boundary:

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)

The refactor should start from externally visible runtime use cases, not from the current source file names.
When a current helper or application function is inspected, first ask which runtime capability it supports:

- determining whether work can execute;
- preparing a runtime package;
- resolving context deficiency;
- continuing previous work;
- establishing runtime capability;
- choosing single-agent or multi-agent execution;
- preparing workflow or companion work;
- judging trust, consensus, approval, review, or quality;
- executing and observing provider-neutral runtime work;
- proposing improvements.

Only after this capability is identified should the code be mapped to an aggregate root, value object, policy, domain service, factory, adapter, or projector.

### Step 1. Classify Current Procedural Logic

Inspect `features/agent-runtime/application` and `features/agent-runtime/domain` for behavior that still lives in the wrong layer.

Classify each candidate:

| Current behavior                                                                    | Target                                           |
| ----------------------------------------------------------------------------------- | ------------------------------------------------ |
| Owns lifecycle transition or invariant                                              | Aggregate root method                            |
| Mutates child state                                                                 | Aggregate root method delegating to owned entity |
| Judges sufficiency, compatibility, permission, risk, trust, quality, or eligibility | Policy                                           |
| Combines multiple aggregate snapshots or decisions                                  | Domain service                                   |
| Creates or rehydrates a root                                                        | Factory                                          |
| Converts application DTOs into domain input                                         | Application assembler                            |
| Converts domain state into public output                                            | Application projector/read model                 |
| Touches SDK, CLI, MCP, filesystem, storage, provider, or framework details          | Adapter or composition                           |

Current first-pass inspection should prioritize these files because they are known to contain runtime collaboration logic:

```text
features/agent-runtime/application/dynamic-workflow-planning.ts
features/agent-runtime/application/dynamic-workflow-expected-output.ts
features/agent-runtime/application/dynamic-workflow-evidence-compiler.ts
features/agent-runtime/application/context-load-planning.ts
features/agent-runtime/application/chat-runtime-policy.ts
features/agent-runtime/application/runtime-preparation-lifecycle.ts
features/agent-runtime/application/runtime-capability-load-planning.ts
features/agent-runtime/application/runtime-tool-projection.ts
features/agent-runtime/application/chat-runtime-assembly.ts
features/agent-runtime/application/chat-runtime-context.ts
features/agent-runtime/application/tool-runtime/*
features/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts
features/agent-runtime/application/use-cases/plan-dynamic-workflow-use-case.ts
features/agent-runtime/application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts
```

Do not assume that every line in these files belongs in the domain.
Provider-facing projection, DTO assembly, port calls, trace publication, and public read model mapping may remain in the application layer.

### Step 2. Pick Behavior-Preserving Slices

Start with local changes that do not require public contract changes.

Good first slices:

- raw reusable booleans into decision value objects;
- repeated status checks into root read value objects;
- policy methods that currently return primitives into decision objects;
- aggregate public methods with low-level collection checks into intention-revealing private methods;
- application helper decisions into domain policies or services while keeping wrapper functions.

Avoid starting with:

- large file moves;
- renaming public contracts;
- merging bounded contexts;
- changing driver, SDK, or CLI behavior;
- changing chat-gateway or conversation contracts.

Each slice should have one sentence in this form:

```text
Move <specific reusable judgment or invariant> from <current application/helper location>
to <aggregate root/value object/policy/domain service> while preserving <public output shape>.
```

Example:

```text
Move MCP projection instruction line composition from RuntimeMcpProjectionItem
to RuntimeMcpProjectionInstruction while preserving RuntimeToolProjection instruction output.
```

### Step 3. Strengthen Domain Collaboration

For each slice:

1. identify the domain meaning;
2. name the aggregate, entity, value object, policy, service, or factory that should own it;
3. add the smallest domain object that preserves current behavior;
4. keep old helper methods as compatibility wrappers if needed;
5. update only nearby application code to use the richer domain object;
6. add focused tests;
7. run feature typecheck and tests.

The preferred refactor order inside a slice is:

1. add or enrich the domain object;
2. add domain tests around the new behavior;
3. replace the application calculation with the domain read method;
4. keep compatibility wrappers if existing consumers still use them;
5. run focused tests;
6. run full `agent-runtime` typecheck and tests;
7. update this plan or the helper classification log with the result.

Use guard clauses for orchestration code.
Avoid adding `else` blocks when a failure or interruption path can return after applying the domain transition.

### Step 4. Review Whether A Model Change Is Needed

Stop and explain before continuing if any slice requires:

- changing a public inbound or read-model contract;
- making a factory return a non-root object;
- making a policy mutate aggregate state;
- making a domain service own lifecycle state;
- allowing one aggregate to mutate another aggregate's entity;
- importing provider/framework types into domain code;
- importing `conversation` or `chat-gateway` internals into `agent-runtime`.

When stopping for a model change, explain:

1. the current code path;
2. the domain concept that is missing or incorrectly owned;
3. the aggregate root or bounded context that should own it;
4. whether the public contract changes;
5. the smallest migration path that preserves current behavior.

### Step 5. Record Refactor Notes

After each accepted slice, record:

- changed files;
- moved responsibility;
- preserved compatibility wrapper, if any;
- added tests;
- commands run;
- remaining follow-up.

The working log can be kept in:

- [agent-runtime-application-helper-classification.md](./agent-runtime-application-helper-classification.md)

## Current Refactor Workstream

The next implementation pass should focus on behavior-preserving extraction from application helpers into existing domain areas.
This workstream should not introduce a broad directory restructure yet.

### Workstream A. Runtime Capability Projection

Goal:

- make skill, MCP, native tool, hook, sandbox, and approval projection behavior reusable domain language;
- keep provider-facing instruction and manifest output shapes compatible.

Likely domain targets:

- `Configuration`;
- `CapabilityManifest`;
- tooling value objects;
- projection status or instruction value objects.

Candidate slice types:

- move repeated instruction line formatting into domain value objects;
- move approval descriptor fallback decisions into value objects;
- move capability count or availability checks into aggregate read methods;
- keep final DTO/read-model projection in application.

### Workstream B. Runtime Material And Handoff

Goal:

- keep context loading, budget, sufficiency, reload, and handoff evidence logic in domain collaborations;
- make application use cases ask material objects for domain decisions instead of re-reading snapshots.

Likely domain targets:

- `ContextPackage`;
- `HandoffPackage`;
- context and handoff decision value objects;
- evidence gate policies.

Candidate slice types:

- replace application-side missing/default material normalization with context or handoff value objects;
- move reusable reload/revision decisions into policy or domain service results;
- ensure snapshot projection remains defensive and application-safe.

### Workstream C. Runtime Preparation And Governance

Goal:

- express whether work can proceed through `RuntimePreparation`, `Gate`, and `Clearance` collaboration;
- keep use cases as orchestration, not the place where readiness rules are assembled from primitive fields.

Likely domain targets:

- `RuntimePreparation`;
- `Gate`;
- `Clearance`;
- readiness decision value objects;
- approval, review, revision, and block policies.

Candidate slice types:

- replace raw status and boolean checks with domain-named readiness decisions;
- move material attachment and issue reporting decisions into root methods or domain services;
- keep interruption output assembly in application unless it becomes reusable domain material.

### Workstream D. Runtime Collaboration

Goal:

- keep single-agent, companion-agent, and multi-agent planning evidence-based;
- prevent keyword or route-specific logic from becoming the workflow planner's business model.

Likely domain targets:

- `Collaboration`;
- workflow-declaration roots and value objects;
- collaboration need policies;
- materialization value objects.

Candidate slice types:

- move id/ref derivation into domain value objects;
- move expected output interpretation into runtime-session or workflow value objects;
- keep chat-gateway route selection and conversation intent outside `agent-runtime`.

### Workstream E. Runtime Execution, Observation, Quality, And Improvement

Goal:

- keep provider-neutral execution lifecycle in `Run`;
- keep SDK, CLI, and provider event details outside domain objects;
- normalize trace and quality evidence through domain value objects.

Likely domain targets:

- `Run`;
- `Timeline`;
- `Assessment`;
- `Proposal`;
- trace, quality, and improvement value objects.

Candidate slice types:

- move repeated provider-neutral event selection into trace value objects;
- move quality threshold judgment into policies;
- keep concrete driver execution and adapter event conversion outside domain code.

## Suggested First Implementation Area

Start with areas that already have domain structure and tests.

Recommended order:

1. Runtime Collaboration policies and decision objects.
2. Runtime Session output, negotiation, and execution plan read models.
3. Context Package and Handoff read decisions.
4. Runtime Capability configuration and sandbox/tool projection decisions.
5. Runtime Preparation use-case thinning.
6. Runtime Governance gate and clearance decisions.
7. Runtime Observation and Quality assessment decisions.
8. Runtime Improvement proposal lifecycle.

This order keeps the blast radius low.
It also avoids changing provider execution and public contracts before the domain collaboration model is stable.

## Validation

At minimum, each implementation slice should run:

```sh
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
```

When a slice touches public surfaces or gateway integration, also run the relevant workspace or e2e checks before continuing.

## Completion Criteria

This refactor pass is complete when:

- existing feature behavior is preserved;
- public inbound and read-model contracts remain compatible;
- application use cases contain less reusable business judgment;
- aggregate roots expose collaboration methods in domain language;
- policies return decision value objects;
- domain services coordinate domain material without owning lifecycle state;
- factories only create or rehydrate aggregate roots;
- provider/framework details remain outside the domain layer;
- tests cover the newly introduced domain decisions and compatibility wrappers.
