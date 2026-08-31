# Agent Runtime Application Structure Refactor Plan

## 목적

이 문서는 `features/agent-runtime/application/` 구조를 단순히 파일 이동으로 정리하는 계획이 아니다.
`domain-collaboration-refactor` skill의 절차에 따라 `agent-runtime`이 외부에 제공하는 runtime capability를 먼저 확인하고, 그 capability를 만족하기 위해 application 계층이 어떤 협력을 조립해야 하는지 드러내는 구조로 리팩토링하기 위한 계획이다.

기준 문서는 다음이다.

- [agent-runtime-responsibility-boundary.md](./agent-runtime-responsibility-boundary.md)
- [agent-runtime-domain-collaboration-refactor-plan.md](./agent-runtime-domain-collaboration-refactor-plan.md)
- [agent-runtime-domain-collaboration-refactor-operating-plan.md](./agent-runtime-domain-collaboration-refactor-operating-plan.md)
- [agent-runtime-domain-collaboration-interface-draft.md](./agent-runtime-domain-collaboration-interface-draft.md)
- [domain-collaboration-refactor skill](../../skills/domain-collaboration-refactor/SKILL.md)
- [domain-collaboration-refactor process](../../../artifacts/agents/refactor/skill/domain-collaboration-refactor/references/process.md)

이 계획의 목표는 다음이다.

- 현재 기능과 public contract를 유지한다.
- `application/` 구조가 use-case capability와 domain collaboration boundary를 표현하도록 만든다.
- application use-case가 다시 procedural coordinator로 비대해지지 않도록 프로젝트 구조와 governance를 세운다.
- `agent-runtime` 외부 소비자가 `application/**` 내부 구현에 의존하지 않도록 public facade를 유지한다.

## 모듈 경계

`agent-runtime`은 AI agent 실행을 준비하고 통제하는 runtime domain이다.

소유하는 책임:

- agent definition과 runtime-facing profile 해석
- runtime execution 준비
- context package와 context sufficiency
- handoff package와 continuation/reload
- tool, skill, MCP, hook, filesystem sandbox capability
- dynamic workflow planning/materialization/preparation
- execution confidence와 consensus
- runtime trace normalization
- quality, harness metric, improvement proposal/apply/rollback

소유하지 않는 책임:

- conversation intent classification
- chat websocket delivery
- workspace approval UI publication
- chat-gateway run registry
- NestJS provider wiring
- provider SDK, CLI process, MCP process 구현 세부사항을 domain에 노출하는 것
- `conversation` 또는 `chat-gateway` 내부 모델에 의존하는 것

## 현재 application 구조 문제

현재 `application/`에는 `ports/`, `use-cases/`, `model-execution/`, `tool-runtime/` 디렉터리가 있지만, 많은 helper가 최상위에 놓여 있다.

```text
application/
  agent-capability-matcher.ts
  chat-runtime-assembly.ts
  chat-runtime-confidence.ts
  chat-runtime-context.ts
  chat-runtime-manifest.ts
  chat-runtime-policy.ts
  context-budget.ts
  context-load-planning.ts
  dynamic-workflow-evidence-compiler.ts
  dynamic-workflow-expected-output.ts
  dynamic-workflow-planning.ts
  execution-confidence-evaluation.ts
  handoff-package-planning.ts
  runtime-agent-profile.ts
  runtime-capability-load-planning.ts
  runtime-clock.ts
  runtime-driver-session.ts
  runtime-filesystem-sandbox.ts
  runtime-output-contract.ts
  runtime-policy-hooks.ts
  runtime-preparation-lifecycle.ts
  runtime-preparation-trace-projector.ts
  runtime-preparation-trace-section.ts
  runtime-task-profile-deriver.ts
  runtime-tool-projection.ts
  workflow-plan-generation-attempt-delay.ts
```

문제는 파일이 많다는 것이 아니다.
문제는 서로 다른 application capability가 같은 최상위 위치에 있어 협력 경계가 보이지 않는다는 점이다.

드러나는 안티패턴:

- runtime preparation, runtime execution, dynamic workflow, handoff, tooling, quality 협력 파일이 같은 레벨에 놓인다.
- `application/use-cases/`가 모든 runner, assembler, projector, requirement helper를 평면적으로 담는다.
- helper와 그것을 사용하는 use-case runner의 응집 관계가 구조에서 보이지 않는다.
- 새 파일을 추가할 때 capability 기준이 아니라 기존 이름과 위치를 보고 따라가기 쉽다.
- `application/**/*.test.ts`가 생겨 production code tree와 test tree가 섞인다.
- `model-execution/`, `tool-runtime/`은 별도 디렉터리지만 다른 capability는 최상위에 있어 구조 기준이 일관되지 않다.

## 리팩토링 관점

`domain-collaboration-refactor` skill에 따라 이 작업은 다음 순서로 진행한다.

1. 외부 use-case capability를 기준으로 application 경계를 정한다.
2. 현재 파일을 이름이 아니라 협력 역할로 분류한다.
3. application capability가 조립해야 하는 domain collaboration을 명시한다.
4. use-case runner, assembler, projector, requirement helper를 같은 capability 안에 둔다.
5. domain decision을 application으로 되돌리지 않는다.
6. public facade와 composition entry를 유지한다.
7. 구조가 다시 무너지지 않도록 fitness rule을 추가한다.

## Application Capability 분류

application capability는 domain 디렉터리 복사본이 아니다.
외부 소비자가 `agent-runtime`에 요청하는 runtime lifecycle 능력을 기준으로 나눈다.

| Application capability | 외부 use case                                                                                          | 조합하는 domain collaboration                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Agent Definition       | agent를 정의하고 runtime-facing 설정을 동기화한다.                                                     | `agent-definition`, `runtime-session`                                                                                             |
| Workflow Declaration   | agent workflow 선언, 조정, artifact refresh, plan generation을 수행한다.                               | `workflow-declaration`, `agent-definition`, `quality`                                                                             |
| Runtime Preparation    | 요청 실행 전 context, handoff, capability, manifest, confidence, trace 준비를 수행한다.                | `runtime-preparation`, `context-package`, `handoff`, `tooling`, `execution-configuration`, `decision-gate`, `confidence`, `trace` |
| Runtime Execution      | 준비된 runtime package를 provider-neutral execution으로 실행하고 결과를 projection한다.                | `runtime-session`, `execution-configuration`, `trace`, `tooling`                                                                  |
| Dynamic Workflow       | 단일 agent로 충분한지, multi-agent workflow가 필요한지, 어떤 agent 후보와 handoff가 필요한지 계획한다. | `runtime-collaboration`, `workflow-declaration`, `confidence`, `context-package`, `handoff`, `decision-gate`                      |
| Handoff                | 이전 context/session을 이어받고 handoff package/evidence gate/reload request를 구성한다.               | `handoff`, `context-package`, `trace`, `decision-gate`                                                                            |
| Tooling                | tool/skill/MCP/hook/sandbox capability를 runtime execution surface로 투영한다.                         | `tooling`, `execution-configuration`, `decision-gate`                                                                             |
| Confidence             | execution confidence, context sufficiency, consensus를 평가한다.                                       | `confidence`, `context-package`, `decision-gate`                                                                                  |
| Quality                | observation, trace retrieval, heatmap, harness metric dashboard를 다룬다.                              | `quality`, `trace`, `preset`                                                                                                      |
| Improvement            | improvement proposal, auto apply, apply, rollback을 다룬다.                                            | `quality`, `workflow-declaration`, `agent-definition`, `tooling`                                                                  |
| Negotiation            | runtime negotiation session을 연다.                                                                    | `runtime-session`, `decision-gate`, `handoff`                                                                                     |

## 목표 프로젝트 구조

최종 구조는 다음과 같다.

```text
features/agent-runtime/application/
  ports/
    inbound/
    outbound/

  shared/
    runtime-clock.ts

  use-cases/
    agent-definition/
    workflow-declaration/
    runtime-preparation/
    runtime-execution/
    dynamic-workflow/
    handoff/
    tooling/
    confidence/
    quality/
    improvement/
    negotiation/
```

규칙:

- `application/` 최상위에는 구현 `.ts` 파일을 두지 않는다.
- `application/use-cases/` 바로 아래에도 구현 `.ts` 파일을 두지 않는다.
- `application/ports/**`는 inbound/outbound contract만 둔다.
- `application/shared/**`에는 여러 capability가 사용하는 기술 독립 application utility만 둔다.
- 특정 capability에서만 쓰는 helper는 해당 capability 디렉터리에 둔다.
- provider SDK, CLI, filesystem, NestJS, websocket detail은 adapters 또는 outbound port 뒤에 둔다.

## Public Facade 유지

외부 모듈은 다음 entry만 사용한다.

```text
features/agent-runtime/index.ts
features/agent-runtime/inbound.ts
features/agent-runtime/outbound.ts
features/agent-runtime/read-model.ts
features/agent-runtime/runtime-orchestration.ts
features/agent-runtime/composition/index.ts
```

정책:

- `inbound.ts`는 inbound port contract만 공개한다.
- `outbound.ts`는 외부 orchestrator가 구현하거나 주입해야 하는 outbound contract만 공개한다.
- `read-model.ts`는 immutable read/projection contract만 공개한다.
- `runtime-orchestration.ts`는 runtime driver selection/execution contract처럼 orchestrator-facing contract만 공개한다.
- `composition/index.ts`는 concrete use-case 조립 entry만 공개한다.
- 외부 모듈은 `features/agent-runtime/application/**`을 직접 import하지 않는다.

## Capability별 이동 계획

### 1. Runtime Preparation

역할:

- runtime execution을 시작하기 전 필요한 material을 모은다.
- context assembly, handoff material, capability material, manifest, confidence, trace 준비를 조립한다.
- business decision은 domain policy/root/value object에 위임한다.

이동 대상:

```text
application/chat-runtime-assembly.ts
application/chat-runtime-context.ts
application/chat-runtime-manifest.ts
application/chat-runtime-policy.ts
application/context-budget.ts
application/context-load-planning.ts
application/runtime-agent-profile.ts
application/runtime-capability-load-planning.ts
application/runtime-preparation-lifecycle.ts
application/runtime-preparation-trace-projector.ts
application/runtime-preparation-trace-section.ts
application/runtime-task-profile-deriver.ts
application/use-cases/prepare-runtime-execution-use-case.ts
application/use-cases/prepare-companion-agent-turn-use-case.ts
application/use-cases/prepare-dynamic-workflow-execution-use-case.ts
```

목표 위치:

```text
application/use-cases/runtime-preparation/
```

주의:

- `RuntimePreparation` aggregate가 모든 객체를 직접 소유하는 구조로 확대하면 안 된다.
- cross-aggregate 관계는 refs, snapshots, material value objects로 유지한다.
- trace 관련 코드는 domain trace를 public preparation trace로 변환하는 projector 역할을 넘지 않는다.

### 2. Runtime Execution

역할:

- provider-neutral runtime driver session을 실행한다.
- SDK/CLI event를 공통 runtime event/result/output으로 projection한다.
- model selection과 output contract를 execution input에 맞춘다.

이동 대상:

```text
application/runtime-driver-session.ts
application/runtime-output-contract.ts
application/model-execution/*
application/use-cases/execute-workflow-use-case.ts
application/use-cases/generate-agent-reply-use-case.ts
application/use-cases/generate-structured-output-use-case.ts
```

목표 위치:

```text
application/use-cases/runtime-execution/
  model-execution/
```

주의:

- provider SDK/CLI 구현은 adapters에 남긴다.
- application runtime execution은 provider-neutral contract만 다룬다.
- domain은 concrete driver, process, SDK option을 알면 안 된다.

### 3. Dynamic Workflow

역할:

- evidence 기반으로 단일 agent, registered agent workflow, dynamic agent workflow 필요성을 판단한다.
- workflow plan/materialization/consensus projection을 수행한다.

이동 대상:

```text
application/agent-capability-matcher.ts
application/dynamic-workflow-evidence-compiler.ts
application/dynamic-workflow-expected-output.ts
application/dynamic-workflow-planning.ts
application/use-cases/plan-dynamic-workflow-use-case.ts
application/use-cases/materialize-dynamic-workflow-use-case.ts
application/use-cases/merge-dynamic-workflow-consensus-use-case.ts
application/use-cases/project-agent-consensus-outputs-use-case.ts
```

목표 위치:

```text
application/use-cases/dynamic-workflow/
```

주의:

- keyword/문장 구조 기반 판단을 되살리지 않는다.
- evidence threshold 판단은 domain policy로 유지한다.
- application은 role need evidence와 public output projection을 조립한다.

### 4. Handoff

역할:

- handoff context package plan을 만들고, evidence gate 결과를 평가한다.
- missing evidence, reload request, revision request material을 domain에 위임한다.

이동 대상:

```text
application/handoff-package-planning.ts
application/use-cases/build-handoff-context-package-use-case.ts
application/use-cases/evaluate-handoff-evidence-gate-use-case.ts
```

목표 위치:

```text
application/use-cases/handoff/
```

주의:

- application assembly input을 domain open input으로 변환하는 경계 판단은 application에 남길 수 있다.
- handoff readiness, reload/revision 판단은 domain에 남긴다.

### 5. Tooling

역할:

- tool, skill, MCP, hook, sandbox capability를 runtime execution surface로 projection한다.
- builtin guardrail/hook dispatch를 runtime policy hook으로 조립한다.

이동 대상:

```text
application/tool-runtime/*
application/runtime-tool-projection.ts
application/runtime-policy-hooks.ts
application/runtime-filesystem-sandbox.ts
```

목표 위치:

```text
application/use-cases/tooling/
```

주의:

- SDK native tool descriptor, CLI env, MCP command/transport projection은 domain으로 올리지 않는다.
- domain은 provider-neutral capability material과 policy만 표현한다.

### 6. Confidence

역할:

- execution confidence, context sufficiency, consensus validation을 수행한다.

이동 대상:

```text
application/chat-runtime-confidence.ts
application/execution-confidence-evaluation.ts
application/use-cases/evaluate-execution-confidence-use-case.ts
application/use-cases/evaluate-context-sufficiency-use-case.ts
application/use-cases/validate-agent-consensus-use-case.ts
```

목표 위치:

```text
application/use-cases/confidence/
```

주의:

- confidence dimension, risk/verifiability/context sufficiency 판단은 domain policy로 유지한다.
- LLM reviewer 호출 여부는 context sufficiency review plan/domain decision을 따른다.

### 7. Workflow Declaration

역할:

- workflow declaration lifecycle과 artifact refresh를 use-case로 제공한다.
- workflow generation retry/delay는 workflow declaration material로 표현한다.

이동 대상:

```text
application/workflow-plan-generation-attempt-delay.ts
application/use-cases/declare-workflow-use-case.ts
application/use-cases/adjust-workflow-spec-use-case.ts
application/use-cases/adjust-workflow-policy-use-case.ts
application/use-cases/refresh-workflow-artifacts-use-case.ts
application/use-cases/generate-workflow-plan-use-case.ts
application/use-cases/workflow-declaration-requirement.ts
```

목표 위치:

```text
application/use-cases/workflow-declaration/
```

주의:

- `WorkflowDeclarationDraft`, retry delay material처럼 이미 domain으로 옮긴 판단을 application으로 되돌리지 않는다.

### 8. Agent Definition

역할:

- agent definition과 runtime configuration sync를 use-case로 제공한다.

이동 대상:

```text
application/use-cases/define-agent-use-case.ts
application/use-cases/sync-agent-configuration-use-case.ts
application/use-cases/agent-definition-requirement.ts
```

목표 위치:

```text
application/use-cases/agent-definition/
```

### 9. Quality

역할:

- harness metric config, workflow observation, trace record/retrieve, heatmap을 제공한다.

이동 대상:

```text
application/use-cases/configure-harness-metrics-use-case.ts
application/use-cases/compute-quality-heatmap-use-case.ts
application/use-cases/record-workflow-observation-use-case.ts
application/use-cases/record-execution-trace-use-case.ts
application/use-cases/retrieve-execution-trace-use-case.ts
```

목표 위치:

```text
application/use-cases/quality/
```

### 10. Improvement

역할:

- improvement proposal, auto-apply, apply, rollback lifecycle을 제공한다.

이동 대상:

```text
application/use-cases/propose-improvement-use-case.ts
application/use-cases/apply-improvement-use-case.ts
application/use-cases/auto-apply-improvement-use-case.ts
application/use-cases/rollback-improvement-use-case.ts
application/use-cases/quality-profile-requirement.ts
```

목표 위치:

```text
application/use-cases/improvement/
```

### 11. Negotiation

역할:

- runtime negotiation session을 연다.

이동 대상:

```text
application/use-cases/run-negotiation-session-use-case.ts
```

목표 위치:

```text
application/use-cases/negotiation/
```

주의:

- `input.opener` 선택은 DI/composition convenience다.
- domain negotiation이 application 조립 방식을 알도록 옮기지 않는다.

## 테스트 구조 정리

현재 production application tree 안의 테스트:

```text
application/runtime-preparation-trace-section.test.ts
application/model-execution/model-settings-resolver.test.ts
```

목표:

```text
features/agent-runtime/test/runtime-preparation-trace-section.test.ts
features/agent-runtime/test/model-settings-resolver.test.ts
```

규칙:

- `features/agent-runtime/application/**/*.test.ts` 금지
- application use-case test는 `features/agent-runtime/test/`에 둔다.
- domain aggregate/value/policy test는 기존 domain-local test 또는 `features/agent-runtime/test/` 중 현재 패턴에 맞춘다.

## 실행 순서

한 번에 모든 파일을 옮기지 않는다.
각 phase는 한 capability만 이동하고, import 정리와 검증까지 포함한다.

### Phase 1. Runtime Preparation

가장 먼저 진행한다.
열린 파일인 `runtime-preparation-trace-projector.ts`, `runtime-preparation-trace-section.test.ts`와 직접 연결되고, 최상위 helper가 가장 많이 모인 영역이다.

검증:

```sh
npm --prefix features/agent-runtime test -- prepare-runtime-execution-use-case.test.ts prepare-runtime-execution-materials.test.ts runtime-preparation-trace-section.test.ts runtime-preparation-trace.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm run fitness
```

### Phase 2. Runtime Execution

검증:

```sh
npm --prefix features/agent-runtime test -- agent-runtime-driver.test.ts agent-execution-selection.test.ts model-settings-resolver.test.ts generate-agent-reply-use-case.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm run fitness
```

### Phase 3. Dynamic Workflow

검증:

```sh
npm --prefix features/agent-runtime test -- plan-dynamic-workflow-use-case.test.ts materialize-dynamic-workflow-use-case.test.ts merge-dynamic-workflow-consensus-use-case.test.ts consensus-candidate.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm run fitness
```

### Phase 4. Handoff

검증:

```sh
npm --prefix features/agent-runtime test -- build-handoff-context-package-use-case.test.ts evaluate-handoff-evidence-gate-use-case.test.ts handoff-package.test.ts handoff-evidence-gate.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm run fitness
```

### Phase 5. Tooling

검증:

```sh
npm --prefix features/agent-runtime test -- tool-capability-set.test.ts runtime-tool-projection.test.ts runtime-filesystem-sandbox.test.ts
npm --prefix features/agent-runtime run typecheck
npm --prefix features/agent-runtime test
npm run fitness
```

### Phase 6. Remaining Capabilities

Agent Definition, Workflow Declaration, Confidence, Quality, Improvement, Negotiation 순서로 정리한다.

검증:

```sh
npm --prefix features/agent-runtime test
npm --prefix features/agent-runtime run typecheck
npm run fitness
```

### Phase 7. Governance Fitness

구조 이동이 안정화되면 다음 fitness rule을 추가한다.

- `features/agent-runtime/application/*.ts` 금지
- `features/agent-runtime/application/use-cases/*.ts` 금지
- `features/agent-runtime/application/**/*.test.ts` 금지
- 외부 모듈의 `features/agent-runtime/application/**` 직접 import 금지
- domain에서 `application`, `adapters`, `ports`, provider/framework dependency import 금지
- `*Factory`는 aggregate root create/rehydrate만 허용

## Slice 작업 규칙

각 slice는 다음 순서를 따른다.

1. 이동할 capability 하나를 선택한다.
2. 해당 capability가 조합하는 domain collaboration을 다시 확인한다.
3. 파일을 이동한다.
4. import 경로를 갱신한다.
5. compatibility re-export를 만들지 않는 것을 우선한다.
6. 필요하면 임시 re-export를 만들되 제거 계획을 같은 phase에 기록한다.
7. focused test를 실행한다.
8. typecheck, full test, fitness를 실행한다.
9. 이 문서 또는 operating plan에 완료 기록을 남긴다.

## 중단 조건

다음 상황이 발생하면 코드를 수정하지 않고 설계 변경안을 먼저 작성한다.

- inbound port input/output shape 변경이 필요한 경우
- read-model export 변경이 필요한 경우
- composition public API 변경이 필요한 경우
- domain에 application/adapters/provider detail을 넣어야 하는 경우
- application capability 이동만으로 해결되지 않고 새 bounded context가 필요한 경우
- import cycle이 생겨 domain/application 책임 재조정이 필요한 경우
- compatibility re-export 없이는 기존 public surface를 유지할 수 없는 경우
- 단순 이동 중 application이 다시 business judgment를 직접 계산하게 되는 경우

## 완료 기준

이 계획은 다음 상태가 되면 완료된다.

- `features/agent-runtime/application/` 최상위에 구현 `.ts` 파일이 없다.
- `features/agent-runtime/application/use-cases/` 바로 아래에 구현 `.ts` 파일이 없다.
- application helper와 use-case runner가 capability 디렉터리 안에 함께 위치한다.
- `features/agent-runtime/application/**/*.test.ts`가 없다.
- public facade 계약이 유지된다.
- composition은 이동된 use-case factory를 명시적으로 조립한다.
- 외부 모듈은 `application/**`을 직접 import하지 않는다.
- domain에는 provider/framework/storage/websocket/application dependency가 없다.
- `npm --prefix features/agent-runtime run typecheck`가 통과한다.
- `npm --prefix features/agent-runtime test`가 통과한다.
- `npm run fitness`가 통과한다.
