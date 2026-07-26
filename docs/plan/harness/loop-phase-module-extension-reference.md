# Loop Phase Module Extension Reference

## Purpose

이 문서는 현재 AI response flow 위에 Loop/Phase framework를 확장할 때 사용할 모듈별 기준을 정리한다.

여기서 framework는 현재 작업을 길게 운영하기 위한 외부 작업 운영 프레임워크가 아니다. `chat-gateway`, `conversation`, `agent-runtime` 애플리케이션 비즈니스 로직이 필요할 때 의존하거나 투영할 수 있는 Loop/Phase 계약과 책임 경계를 뜻한다.

핵심 원칙:

- Loop는 애플리케이션 비즈니스 흐름이 재사용할 수 있는 실행/협력 계약이다.
- Phase는 loop 안의 상태이자 실행 계약이다.
- Phase 내부는 architecture pattern, agent role, capability binding, communication policy, governance, validation, interruption, observation으로 표현한다.
- Phase보다 작은 외부 실행 개념은 만들지 않는다.
- 계획 문서 front matter는 Loop registry 포인터만 가지며, Loop/Agent/Skill 구성은 artifact package와 module projection으로 해석한다.

## Current Baseline

현재 baseline은 다음과 같다.

```text
conversation
  route meaning / coordination meaning
      |
      v
chat-gateway
  prompt-run mediation / route projection / socket publication
      |
      v
agent-runtime
  runtime preparation / manifest / guardrail / driver contract
      |
      v
chat-gateway
  stream consumption / status / reply publication
```

Phase framework는 이 흐름을 대체하지 않는다.
먼저 이 흐름에서 생성되는 evidence를 Phase 관점으로 투영한다. 특히 `chat-gateway`에 적용할 때는 현재 Codex 작업 루프의 운영 규칙이 아니라, prompt-run mediation, route projection, readiness, socket/CLI publication 같은 gateway 비즈니스 흐름이 소비할 수 있는 framework dependency로 해석한다.

## Module Ownership

| Concern | Owner | Non-owner rule |
|---|---|---|
| Route meaning | `conversation` | `chat-gateway` must not recalculate route meaning. |
| Coordination meaning | `conversation` | `agent-runtime` must not own user-facing coordination settlement. |
| Prompt-run mediation | `chat-gateway` | `conversation` and `agent-runtime` must not publish socket payloads. |
| Runtime preparation | `agent-runtime` | `conversation` must not construct context packages. |
| Agent role and capability binding | `agent-runtime` | `chat-gateway` may project only diagnostic evidence. |
| Skill/tool/hook interpretation | `agent-runtime` | `conversation` may express route allowance only. |
| A2A runtime policy | `agent-runtime` | Arbitrary agent message exchange outside policy is not allowed. |
| Framework refs and Loop registry binding | `conversation`, `chat-gateway`, `agent-runtime` by projection level | Registry refs must not become direct execution commands. |
| Artifact package reference | `resources/artifacts` and `harness-phase-contract / harness-engineering` | Module-specific runtime rules stay in project harness or runtime module. |
| Observation and improvement evidence | `agent-runtime` primarily, `chat-gateway` and `conversation` as projections | Observation must not become a hard gate without acceptance. |

## Framework Priority

Configuration and policy resolution follows:

```text
Framework harness
  > Project harness
  > Personal harness settings
```

Personal settings may:

- choose defaults;
- narrow behavior;
- prefer an allowed model tier;
- prefer an allowed local tool profile.

Personal settings may not:

- weaken framework hard guardrails;
- bypass project ownership boundaries;
- widen approval policy;
- widen sandbox policy;
- widen tool grants.

## Extension Slice 1. Resource-Only Foundation

Goal:

- stabilize vocabulary and examples without behavior change.

Use:

- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-pattern-selection-vocabulary.json`;
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-agent-capability-vocabulary.json`;
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json`;
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-interruption-vocabulary.json`;
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-artifact-integration-vocabulary.json`;
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-observation-vocabulary.json`;
- report scripts under `artifacts/loop-architecture/package/harness-engineering/scripts`.
- artifact Loop packages and skill packages under `resources/artifacts`.

Output:

- report-only evidence;
- candidate examples;
- advisory findings.
- Loop registry binding context.

Forbidden:

- persisted lifecycle roots;
- socket payload changes;
- hard gate behavior;
- public inbound contract changes.

## Extension Slice 1A. Loop Registry Binding Projection

Goal:

- connect plan front matter, artifact Loop packages, fixed agents, fixed skills, framework refs, phase inference policy, and dynamic discovery policy without changing runtime behavior.

Plan front matter may contain:

- `loop.schema`;
- `loop.ref` or `loop.discover`;
- `loop.status`;
- `loop.profile`.

Plan front matter must not contain:

- `kind`;
- `area`;
- `agentRoles`;
- `skills`;
- `phaseInference`;
- `dynamicDiscovery`;
- concrete implementation or provider details.

Artifact package owns:

- Loop registry entry;
- fixed agent set;
- agent fixed skill set;
- local package skills;
- package governance and guardrails.

Module split:

| Concern | `conversation` | `chat-gateway` | `agent-runtime` |
|---|---|---|---|
| `frameworkRefs` | expose route evidence and matching confidence | project internal prompt-run diagnostics | interpret runtime-owned framework material as read-model evidence |
| `phaseInference.defaultCommunicationMode` | may say inference is required | may display diagnostic status | owns default communication mode policy |
| `phaseInference.a2a` | may expose A2A may be needed as coordination evidence | may project waiting/interruption state | owns A2A eligibility and communication policy |
| `phaseInference.profileDetail` | does not infer detailed profiles | may project profile availability | owns inferred Phase profile read model |
| `dynamicDiscovery.allowedAt` | may expose route/coordination boundary | may project boundary waiting state | owns discovery boundary check |
| `dynamicDiscovery.agentDiscovery` | must not choose concrete runtime agents | must not choose runtime agents | owns registered agent discovery |
| `dynamicDiscovery.skillDiscovery` | may expose skill need as route allowance | may project missing capability | owns registered skill discovery |
| `dynamicDiscovery.constraints` | preserves coordination guardrails | preserves client-visible guardrails | enforces runtime-owned guardrail interpretation when hardened |

Stop conditions:

- stop if a module treats registry refs as executable commands.
- stop if `conversation` or `chat-gateway` chooses concrete runtime agents or skills.
- stop if dynamic discovery can happen outside `loop_start`, `phase_boundary`, `boundary_uncertain`, or `missing_capability`.
- stop if the resolver output becomes a hard gate before lifecycle hardening.

## Extension Slice 2. Conversation Read Model

Goal:

- expose route and coordination evidence that Phase contracts can reference.

Allowed shape:

- read model;
- immutable snapshot;
- route expectation projection;
- coordination evidence projection.

Current anchors:

- `AgentWorkflowRouteContract`;
- `WorkflowRoutingRequest`;
- `RouteExecutionExpectation`;
- `CoordinationRequest`;
- `CoordinationSettlementState`;
- `ExecutionPlanReadiness`.

Recommended outputs:

- route id;
- route kind;
- topology;
- selected agent ids;
- model tier;
- missing context kinds;
- approval requirement;
- conversation-facing tool allowance;
- coordination status;
- resume evidence refs.

Stop condition:

- stop if conversation must create runtime context packages, choose concrete runtime agents, or evaluate runtime tool grants.

## Extension Slice 3. Agent Runtime Read Model

Goal:

- expose runtime-owned Phase evidence without changing execution behavior.

Allowed shape:

- type-only vocabulary;
- read-only projection;
- report-to-snapshot projector;
- runtime observation projection.

Current anchors:

- `RuntimeExecutionPreparation`;
- `RuntimePreparation`;
- `RuntimePreparationReview`;
- `RuntimePackageReadiness`;
- runtime policy hooks;
- runtime trace;
- runtime quality observation;
- dynamic workflow material.

Recommended outputs:

- `PhaseArchitecturePattern`;
- phase pattern hint;
- role requirement and capability binding;
- skill binding;
- tool grant;
- hook binding;
- configuration resolution;
- artifact integration;
- structured interruption and resume material;
- observation and improvement routing;
- telemetry observation.

Stop condition:

- stop if runtime read model needs to publish socket payloads, classify user intent, or mutate prompt-run lifecycle.

## Extension Slice 4. Chat Gateway Projection

Goal:

- make Phase evidence visible through prompt-run projections without changing public socket contracts.

Allowed shape:

- prompt-run diagnostic projection;
- internal status view;
- interruption waiting projection;
- route expectation projection;
- capability and observation summary projection.

Current anchors:

- prompt-run route projection;
- prompt-run runtime preparation projection;
- pre-execution interruption projection;
- run status publication;
- approval and coordination mediation;
- session continuation and handoff reload mediation.

Recommended outputs:

- phase id;
- phase name;
- selected architecture pattern;
- prompt-run phase status;
- interruption summary;
- resume material refs;
- capability summary counts;
- observation summary status;
- route expectation status.

Stop condition:

- stop if implementation requires new socket event names, changed payload shape, or prompt-run lifecycle migration.

## Extension Slice 5. Pre-Execution Interruption And Resume

Goal:

- convert runtime preparation blockage into structured Phase interruption material.

Interruption material must include:

- kind;
- owner;
- summary;
- required next action;
- resume material;
- evidence refs.

Candidate interruption kinds:

- `missing_evidence`;
- `approval_required`;
- `coordination_required`;
- `validation_failed`;
- `boundary_uncertain`;
- `model_change_required`;
- `tool_policy_blocked`;
- `budget_exhausted`;
- `user_redirected`;
- `user_cancelled`.

Owner split:

- `agent-runtime` owns runtime interruption cause and resume material.
- `conversation` owns coordination or approval meaning when user decision is required.
- `chat-gateway` owns client-visible waiting and resume mediation.

Stop condition:

- stop if resume depends on hidden memory or an informal person-in-the-loop note.

## Extension Slice 6. A2A Communication Policy

Goal:

- support multi-agent collaboration through structured runtime policy when local Phase execution is not enough.

A2A is not the default Phase execution mode.
It should be introduced only when the Phase needs role-separated evidence, independent review, bounded delegation, or explicit disagreement resolution.

Prefer local Phase execution when:

- one agent or one execution context can preserve evidence;
- the Phase is mostly ordered local work;
- validation is deterministic;
- role separation would only increase cost or latency;
- no aggregation, disagreement, or revision policy exists.

Communication policy must define:

- source agent role;
- target agent role or group;
- phase ref;
- purpose;
- evidence refs;
- expected response contract;
- deadline or budget when relevant;
- aggregation or disagreement rule when relevant.

Decision evidence must define:

- why A2A is needed;
- why local execution is not enough;
- which consistency, cost, or complexity risk is accepted;
- which budget, worker cap, revision cap, aggregation rule, or stop condition controls that risk.

Allowed methods:

- direct handoff;
- orchestrator delegation;
- parallel report aggregation;
- evaluator feedback;
- quorum decision;
- route mediation;
- context request;
- approval request;
- coordination negotiation;
- final synthesis.

Pattern alignment:

| Architecture pattern | Communication policy focus |
|---|---|
| `pipeline` | ordered evidence handoff and gate condition |
| `fan_out_fan_in` | independent role outputs and aggregation rule |
| `expert_pool` | router decision and specialist contract |
| `generator_validator` | bounded revision and validation feedback |
| `supervisor` | delegation budget, worker cap, synthesis rule |
| `hierarchical_delegation` | lead boundaries and evidence-preserving summaries |

Stop condition:

- stop if agents can exchange arbitrary messages outside phase communication policy.
- stop if A2A is selected without distinct role output contracts.
- stop if A2A is selected to compensate for unclear ownership, missing validation, or missing stop conditions.

## Extension Slice 7. Observation And Improvement

Goal:

- leave reusable evidence after Phase execution so the Phase can be improved.

Observation categories:

- result quality;
- validation outcome;
- tool use quality;
- communication quality;
- interruption frequency;
- resume success;
- agent role fit;
- skill usefulness;
- governance violation;
- cost and latency.

Improvement routes:

- skill improvement phase;
- loop package improvement phase;
- module projection improvement;
- model-change proposal.

Rule:

- if Phase execution cannot leave reusable observation evidence, do not promote it as reusable Phase behavior.

## Lifecycle Hardening Boundary

Lifecycle hardening is not part of the first behavior-preserving slice.

Deferred until explicit acceptance:

- transient execution envelope beyond diagnostic evidence;
- persisted lifecycle storage;
- `LoopRun` root;
- `PhaseRun` root;
- prompt-run lifecycle migration;
- socket event or payload changes;
- public inbound contract changes;
- hard gate promotion.

Minimum safe acceptance, if approved later:

- transient loop execution envelope;
- phase lifecycle status vocabulary;
- transition decision projection;
- read-only or diagnostic projection use;
- report-only transition evidence.

## Practical Implementation Order

Recommended order:

1. Keep resource-only evidence current.
2. Keep module ownership notes aligned with actual code anchors.
3. Stabilize public read-model exports.
4. Add module-local projection tests.
5. Connect projection evidence to internal diagnostic views only.
6. Prepare lifecycle hardening proposal before control behavior changes.
7. Introduce A2A policy only after interruption and observation evidence are stable.

## Review Checklist

Before adding a new Phase-related feature, answer:

- Which module owns the meaning?
- Which module is only projecting the meaning?
- Is the output a value object, snapshot, read model, projection, policy, or domain service?
- Does it change persistence?
- Does it change socket payloads?
- Does it change public inbound contracts?
- Does it make report-only evidence blocking?
- Does it require hidden state to resume?
- Does it import another module's domain or application internals?
- Does it preserve framework > project > personal priority?
