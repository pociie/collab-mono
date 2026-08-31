# Agent Workflow Loop Quality RSI Implementation Plan

## Purpose

이 문서는 `loop-architecture` 원칙 아래에서 `conversation`, `chat-gateway`, `agent-runtime`의 agent workflow 기반 작업을 실행 계약, 품질 관찰, 개선 제안, 제한적 RSI 루프로 확장하기 위한 계획이다.

목표는 다음 흐름을 명시적으로 만들고 검증하는 것이다.

```text
user request
  -> conversation route contract
  -> governance outcome
  -> gateway pre-execution gate
  -> agent-runtime readiness and dynamic workflow planning
  -> route-specific execution or interruption
  -> quality observation
  -> improvement proposal
  -> approved policy or declaration update
```

이 계획은 첫 구현에서 public socket payload, persisted LoopRun/PhaseRun, hard gate, runtime A2A execution을 추가하지 않는다.

## Source Evidence

- [Loop Architecture](../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [Pre Route Agent Workflow Framework Reference](./pre-route-agent-workflow-framework-reference.md)
- [Chat AI Response Flow Reference](./chat-ai-response-flow-reference.md)
- [Route Workflow Expectation Slice](./route-workflow-expectation-slice.md)
- [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md)
- [`conversation` responsibility boundary](../conversation/conversation-responsibility-boundary.md)
- [`chat-gateway` responsibility boundary](../chat-gateway/chat-gateway-responsibility-boundary.md)
- [`agent-runtime` responsibility boundary](../agent-runtime/agent-runtime-responsibility-boundary.md)

## Context Boundary

대상 모듈:

- [`core-domain/conversation`](../../../core-domain/conversation)
- [`apps/components/generic-sub-domain/chat-gateway`](../../../apps/components/generic-sub-domain/chat-gateway)
- [`core-domain/agent-runtime`](../../../core-domain/agent-runtime)

대상 기능 경계:

- route governance와 route contract;
- prompt-run route projection과 pre-execution interruption;
- runtime preparation, dynamic workflow planning, handoff readiness;
- run-quality observation과 workflow quality recommendation;
- 승인 가능한 improvement proposal과 제한적 RSI 적용.

비대상:

- socket event name 변경;
- public payload top-level field 추가;
- persisted `LoopRun` 또는 `PhaseRun` aggregate 추가;
- report-only finding의 즉시 hard gate 승격;
- concrete agent provider, SDK driver, storage adapter를 phase definition에 직접 바인딩;
- personal settings로 project/framework policy를 넓히는 변경.

## Current Findings

| Finding                                                                                                                     | Impact                                                                                                                              | Required Response                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `conversation` governance가 `allowed`와 `blockedReason`을 만들 수 있지만 route contract에 보존되지 않는다.                  | 정책상 차단과 승인/컨텍스트 요청이 gateway에서 같은 projection 계층으로 섞일 수 있다.                                               | route contract에 governance outcome을 추가하고 read-model compatibility를 검증한다.                     |
| `chat-gateway` runtime route가 `status_query`, `workspace_edit_plan`, `model_response`로 축약된다.                          | `workflow_management`, `agent_configuration`, `failure_recovery`, `context_request`, `approval_flow` 의미가 실행 분기에서 약해진다. | route-specific answer target을 확장하거나 interruption/negotiation path를 명시한다.                     |
| `agent-runtime` phase architecture selection이 planning evidence로는 존재하지만 실행 제약으로는 제한적이다.                 | loop/phase architecture가 품질 개선 설명에는 쓰이지만 runtime readiness와 RSI 판단에 충분히 연결되지 않는다.                        | planning-only boundary를 유지하면서 phase aggregation, quality signal, improvement proposal로 연결한다. |
| 품질 관찰이 route governance status, repeated stop condition, validation evidence gap을 일관된 RSI 입력으로 묶지 못한다.    | 반복 문제를 개선 proposal로 만들기 어렵다.                                                                                          | observation schema와 recommendation policy를 확장한다.                                                  |
| loop skill package refs가 planning hint로 쓰이지만 source evidence discovery와 lifecycle hardening 경계가 더 명확해야 한다. | skill reference가 hidden runtime permission처럼 오해될 수 있다.                                                                     | `planning_only_no_runtime_permission`과 approval gate를 observation/proposal에 보존한다.                |

## Target Contract

### Conversation Route Governance Outcome

`AgentWorkflowRouteContract`는 route meaning과 함께 governance decision을 보존해야 한다.

Candidate shape:

```ts
interface RouteGovernanceOutcome {
  readonly allowed: boolean;
  readonly status: 'ready' | 'needs_context' | 'needs_approval' | 'review_required' | 'blocked';
  readonly blockedReason?: string;
  readonly stopCondition?: string;
  readonly requiredActions: readonly string[];
  readonly policyRuleIds: readonly string[];
}
```

Ownership:

- `conversation` owns route meaning, route policy, coordination requirement, governance outcome.
- `chat-gateway` may project the outcome into prompt-run readiness and interruption material.
- `agent-runtime` may consume the outcome only as runtime preparation evidence.

Compatibility rule:

- Add the field as optional or compatibility-preserving read-model output first.
- Do not remove existing `approvalPolicy`, `toolPolicy`, `contextPlan`, or `trace.policyRuleIds`.

### Gateway Route Execution Status

Gateway projection should distinguish:

```text
ready
needs_context
needs_approval
review_required
blocked
```

Required behavior:

| Status            | Gateway Behavior                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `ready`           | Continue to runtime material readiness and route execution preparation.                                |
| `needs_context`   | Publish or record clarification/context request negotiation; do not start model execution as if ready. |
| `needs_approval`  | Move into approval or permission gate flow.                                                            |
| `review_required` | Keep report-only review or human decision path; do not silently execute.                               |
| `blocked`         | Publish structured interruption or failure response with stop condition; do not run runtime driver.    |

### Runtime Route Vocabulary

The gateway should not collapse workflow-control route meanings too early.

Candidate runtime route expansion:

```ts
type PromptRuntimeRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';
```

Candidate answer target expansion:

| Conversation route    | Target                         |
| --------------------- | ------------------------------ |
| `context_request`     | `context_negotiation`          |
| `approval_flow`       | `approval_resolution`          |
| `agent_configuration` | `agent_configuration_proposal` |
| `workflow_management` | `workflow_control_response`    |
| `failure_recovery`    | `failure_recovery_response`    |

The first implementation may keep public socket payloads unchanged by publishing these as diagnostic trace or existing reply/error channels.

## Agent Architecture Selection

Use the classification order from [Pre Route Agent Workflow Framework Reference](./pre-route-agent-workflow-framework-reference.md):

```text
source evidence
  -> loop or workflow boundary
  -> phase candidate extraction
  -> evidence signal detection
  -> primary and nested pattern selection
  -> role, communication, hook, skill, tool, validation binding
  -> report-only workflow candidate
```

### Architecture Patterns

| Evidence Signal                   | Primary Pattern           | When To Use                                                                                               |
| --------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Ordered dependency handoff        | `pipeline`                | Route governance must be resolved before runtime readiness or execution.                                  |
| Independent checks across modules | `fan_out_fan_in`          | `conversation`, `chat-gateway`, and `agent-runtime` can be reviewed in parallel with bounded findings.    |
| Capability-specific selection     | `expert_pool`             | Runtime capability, context sufficiency, tool policy, or quality profile needs specialist interpretation. |
| Produce, validate, revise         | `generator_validator`     | Contract shape, projection, or observation schema needs a validator before acceptance.                    |
| Dynamic worker assignment         | `supervisor`              | Later hardening may assign bounded workers, but this plan keeps it planning-only.                         |
| Multi-level ownership             | `hierarchical_delegation` | Use only if each module has a separate owner synthesis path.                                              |

### Recommended Workflow For This Plan

Use a hybrid architecture:

```text
pipeline
  1. contract elevation
  2. gateway execution gate
  3. runtime phase architecture and readiness
  4. quality observation
  5. RSI proposal and controlled application

fan_out_fan_in
  - conversation reviewer
  - gateway reviewer
  - runtime reviewer
  - quality/RSI reviewer

generator_validator
  - generator proposes TypeScript contract/projection changes
  - validator checks boundary, compatibility, validation evidence, and public surface risk
```

Parallel review is appropriate after each pipeline slice has a clear artifact contract. It is not appropriate before route governance status and module ownership are named.

### Parallel Role Contracts

| Role                                  | Owner Lens               | Output Contract                                                                                             |
| ------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `conversation_route_policy_reviewer`  | `conversation`           | Route governance outcome, route contract/read-model compatibility, policy downgrade/blocked tests.          |
| `gateway_execution_gate_reviewer`     | `chat-gateway`           | Prompt route projection, pre-execution interruption, answer target mapping, no route meaning recalculation. |
| `runtime_phase_architecture_reviewer` | `agent-runtime`          | Dynamic workflow planning, phase aggregation, readiness evidence, no hard gate before lifecycle hardening.  |
| `quality_rsi_reviewer`                | cross-module observation | Observation schema, quality profile input, proposal safety, approval and rollback path.                     |
| `synthesis_validator`                 | plan owner               | Accepted findings, rejected findings, next slice, validation commands, stop conditions.                     |

Communication policy:

- use `parallel_report_aggregation` for independent module review;
- use `route_mediation` when route vocabulary changes cross module boundaries;
- use `evaluator_feedback` for generator-validator contract changes;
- use `approval_request` before any hard gate, public payload, or automatic application behavior.

## Harness Operation Controls

하네스 운영 중 실제 루프 반복이나 작업 실행에서 문제가 발견되면, 기능 구현은 다음 제어 계약을 따라야 한다.

### Control States

| State             | Meaning                                                                                                             | Required Owner Action                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `ready`           | 필요한 route governance, context, approval, runtime readiness evidence가 충족됨.                                    | 다음 실행 단계로 진행한다.                                                                          |
| `needs_context`   | 필요한 파일, 문서, 이전 실행 결과, task state, 또는 사용자 설명이 부족함.                                           | `chat-gateway`가 context request 또는 coordination material을 만들고 실행을 멈춘다.                 |
| `needs_approval`  | workspace edit, agent configuration, external tool, high-risk action, 또는 hardening 승인이 필요함.                 | `chat-gateway`가 approval request를 만들고 승인 settlement 전에는 runtime driver를 시작하지 않는다. |
| `review_required` | report-only finding, reviewer disagreement, ownership 불명확, validation gap, 또는 hard gate 승격 후보가 있음.      | reviewer/human decision material을 만들고 broad retry 대신 targeted question으로 좁힌다.            |
| `blocked`         | policy, boundary, budget, repeated fingerprint, validation failure, 또는 tool grant conflict 때문에 진행할 수 없음. | structured stop/interruption을 기록하고, 재개 조건 또는 model-change proposal을 요구한다.           |

### Stop And Ask Conditions

구현 중 아래 조건이 발생하면 작업자는 기능 실행을 계속하지 않고 사용자 판단 또는 governance proposal을 요청해야 한다.

- public route/runtime/socket contract 변경이 필요함;
- report-only evidence를 hard gate로 승격해야 함;
- route meaning owner가 불명확하거나 `chat-gateway`가 route meaning을 재계산해야 함;
- `conversation`이 runtime package를 만들거나 `agent-runtime`이 socket event를 발행해야 함;
- tool, MCP, hook, skill, runtime policy grant가 넓어짐;
- validation 실패가 반복되거나 validation evidence가 없음;
- 동일 decision fingerprint가 policy limit 이상 반복됨;
- worker cap, review round, token/time budget, revision cap을 초과함;
- reviewer disagreement가 ownership, runtime behavior, public surface, rollback owner에 걸림;
- 자동 개선 적용이 code, public payload, approval requirement, runtime driver, 또는 persisted lifecycle root를 바꾸려 함.

### Resume Material

중단 또는 사용자 판단 요청은 다음 재개 정보를 남겨야 한다.

```text
status
stopCondition
requiredNextAction
owner
evidenceRefs
policyRefs
resumeRefs
missingEvidenceRefs
rollbackNote
validationRefs
```

Ownership:

- `conversation` records route governance status, blocked reason, coordination requirement, and policy refs.
- `chat-gateway` publishes or records pre-execution interruption material and user-facing request text.
- `agent-runtime` records phase interruption, lifecycle hardening, budget, repeated fingerprint, rollback, and improvement proposal material.

### Report-Only To Hard Gate Promotion

Every new control starts as report-only unless an accepted lifecycle hardening or model-change document explicitly promotes it.

Promotion requires:

- owner module;
- target public/internal contract;
- enforcement point;
- stop condition;
- rollback path;
- validation command;
- compatibility statement;
- user or owner approval evidence.

## Implementation Slices

### Slice 1. Route Governance Contract Elevation

Owner: `conversation`

Purpose:

- preserve route governance decision in route contract or read-model projection;
- distinguish `blocked`, `review_required`, `needs_context`, `needs_approval`, `ready`;
- keep existing fields compatible.

Expected code targets:

- `core-domain/conversation/domain/execution/agent-workflow-route-contract.ts`
- `core-domain/conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
- `core-domain/conversation/read-model.ts`
- focused route contract tests.

Acceptance:

- workspace write denied emits `blocked` or plan-only downgrade with explicit reason;
- high-risk route emits `needs_approval` or `review_required`;
- missing context remains visible as `needs_context`;
- governance outcome includes `stopCondition`, `requiredActions`, and policy refs when execution must stop or ask;
- no runtime package or socket payload is introduced in `conversation`.

### Slice 2. Gateway Pre-Execution Gate Projection

Owner: `chat-gateway`

Purpose:

- consume route governance outcome;
- prevent blocked/review-required routes from silently continuing to model execution;
- preserve route expectation diagnostic trace.

Expected code targets:

- prompt-run route expectation projection;
- route collaboration readiness;
- pre-execution interruption projection;
- route answering branch tests.

Acceptance:

- `blocked` route produces structured interruption/failure response before runtime driver;
- `review_required` route opens report-only or human decision material;
- `needs_context` route opens clarification/context request path;
- `needs_approval` route opens approval material and does not execute before settlement;
- interruption output includes required next action, evidence refs, resume refs, and owner;
- existing public socket event names remain unchanged.

### Slice 3. Runtime Route Vocabulary And Answer Target Expansion

Owner: `chat-gateway`, with `conversation` read-model input

Purpose:

- stop collapsing workflow-control routes into generic `model_response`;
- provide bounded answer target branches for context, approval, configuration, workflow management, and failure recovery.

Expected code targets:

- `PromptRoute`
- `PromptRouteAnswerTarget`
- route-specific handoff/answering collaborators.

Acceptance:

- `context_request` no longer looks like a normal model reply in route execution projection;
- `agent_configuration` does not imply direct configuration mutation;
- `workflow_management` and `failure_recovery` remain controlled responses with evidence and stop conditions.

### Slice 4. Runtime Phase Architecture Aggregation

Owner: `agent-runtime`

Purpose:

- aggregate phase requirement evidence instead of relying on the first selected phase only;
- keep `runtimeBehaviorBoundary: planning_output_only`;
- expose trade-off, parallelism, aggregation, conflict, synthesis owner, and guardrail evidence.

Expected code targets:

- dynamic workflow planning policy;
- dynamic workflow plan architecture selection;
- runtime preparation trace/read-model tests.

Acceptance:

- multiple phase requirements affect architecture selection evidence;
- selected parallelism is bounded by spawn budget;
- `fan_out_fan_in`, `generator_validator`, and `expert_pool` decisions include aggregation and conflict rules;
- budget, review-round, disagreement, and repeated-fingerprint stop evidence can be projected as phase interruption or lifecycle hardening material;
- no runtime worker execution or A2A behavior is introduced.

### Slice 5. Quality Observation Schema

Owner: `chat-gateway` projection with `agent-runtime` quality model

Purpose:

- collect route governance and loop-readiness signals into workflow observation.

Observation fields:

```text
routeGovernanceStatus
blockedReason
stopCondition
requiredNextAction
policyRuleIds
missingContextKinds
approvalRequired
runtimePreparationReadiness
handoffReadiness
guardrailFailureCount
guardrailWarningCount
validationEvidencePresent
fallbackRouteKind
repeatedStopFingerprint
budgetStopReason
reviewerDisagreementCount
resumeEvidenceRefs
rollbackNote
planningOnlySkillPackageRefs
```

Acceptance:

- run-quality snapshot can explain why execution stopped, asked for context, asked for approval, or fell back;
- repeated validation or route fallback gaps can be counted;
- repeated fingerprint, budget exhaustion, reviewer disagreement, and missing resume material can become quality signals;
- observation remains internal/read-model material, not public socket contract.

### Slice 6. Improvement Proposal And RSI Safety Loop

Owner: `agent-runtime` quality/improvement domain, consumed by `chat-gateway` status/projection

Purpose:

- turn repeated quality signals into improvement proposals;
- keep automatic application limited and reversible.

RSI loop:

```text
observe
  -> diagnose repeated gap
  -> propose improvement
  -> classify risk
  -> require approval or lifecycle hardening
  -> apply only accepted low-risk changes
  -> record rollback material
```

Initial proposal types:

| Proposal Type                         |           Auto Apply? | Approval                     |
| ------------------------------------- | --------------------: | ---------------------------- |
| required context strengthening        |                    no | required                     |
| route policy default lowering         |                    no | required                     |
| workflow topology recommendation      |                    no | required                     |
| validation depth recommendation       |                    no | required                     |
| loop skill package recommendation     |                    no | required                     |
| observation schema/report improvement | maybe after hardening | required first               |
| public payload or runtime hard gate   |                    no | lifecycle hardening required |

Acceptance:

- proposal includes evidence refs, repeated count, confidence, risk, owner module, rollback note, and validation command;
- no proposal mutates code, public payloads, tool grants, or hard gates without accepted approval;
- proposals that require user or owner judgment preserve the required question and block automatic application;
- auto apply is disabled until repeated evidence and rollback path are proven.

## RSI Guardrails

The first RSI implementation is not autonomous code rewriting.

Allowed:

- create improvement proposals;
- recommend route policy or workflow declaration adjustments;
- recommend context requirements or validation depth;
- recommend skill package usage as planning evidence;
- record accepted/dismissed proposal state;
- expose proposal status through internal quality/read-model snapshots.

Disallowed:

- directly editing source code from quality signal;
- widening tool grants;
- lowering approval requirements;
- changing socket payloads;
- turning report-only findings into hard gates;
- changing runtime driver selection;
- persisting new lifecycle roots without accepted model change;
- applying personal settings that weaken framework or project policy.

## Validation Matrix

| Slice                      | Required Validation                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route governance contract  | `conversation` route contract, governance, read-model tests; typecheck when available.                                                                          |
| Gateway pre-execution gate | prompt-run route projection, route execution preparation, interruption, and answering tests.                                                                    |
| Runtime route vocabulary   | gateway route mapping and answer target tests; socket envelope parity check if trace output changes.                                                            |
| Runtime phase architecture | `agent-runtime` dynamic workflow planning and runtime preparation trace tests.                                                                                  |
| Quality observation        | run-quality observation/projection/snapshot tests.                                                                                                              |
| RSI proposal               | quality recommendation, proposal acceptance/dismissal, no-auto-apply guard tests.                                                                               |
| Harness operation controls | route governance blocked/review tests, pre-execution interruption tests, phase interruption/resume material tests, lifecycle repeated-fingerprint/budget tests. |
| Documentation              | loop link check and package/architecture report-only checks.                                                                                                    |

Suggested commands:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/agent-workflow-loop-quality-rsi-implementation-plan.md
npm --prefix core-domain/conversation test -- agent-workflow-route-contract.test.ts route-instruction-request-use-case.test.ts
npm --prefix core-domain/agent-runtime test -- dynamic-workflow-planning-policy.test.ts runtime-preparation.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-workflow-expectation.test.ts prompt-run-submission-workflow.test.ts
```

## Stop Conditions

Stop and write a model-change proposal before implementation if a slice requires:

- public socket event or payload changes;
- new persisted loop/phase aggregate root;
- report-only finding becoming a hard gate;
- automatic code modification;
- concrete provider, SDK, storage, or filesystem binding inside domain policy;
- `conversation` constructing runtime packages;
- `chat-gateway` recalculating route meaning;
- `agent-runtime` publishing websocket events;
- personal settings widening project or framework policy.

Stop and ask the user for a decision before continuing if a slice encounters:

- ambiguous owner or conflicting module boundary evidence;
- a blocked route with no safe downgrade path;
- a review-required route where the next action changes product/runtime behavior;
- repeated validation failure with the same failure fingerprint;
- missing context that cannot be inferred from supplied evidence;
- reviewer disagreement that cannot be resolved by existing governance refs.

## Work Order

1. Implement route governance outcome as compatibility-preserving route contract/read-model material.
2. Project governance status into gateway route expectation and pre-execution gate.
3. Expand gateway runtime route and answer target vocabulary for workflow-control routes.
4. Improve agent-runtime phase architecture aggregation while preserving planning-only boundary.
5. Add route governance and readiness fields to run-quality observation.
6. Add harness operation control projection for stop/ask/resume material across route, gateway, and phase snapshots.
7. Add improvement proposal generation from repeated observation signals.
8. Add accepted/dismissed proposal lifecycle and rollback metadata.
9. Consider limited auto-apply only after report-only evidence and approval workflow hardening.

## Completion Criteria

This workstream is complete when:

- route governance outcome is visible from `conversation` to `chat-gateway`;
- blocked/review-required routes do not silently execute as model replies;
- workflow-control routes retain their route meaning through gateway execution planning;
- phase architecture selection can explain parallel and generator-validator choices from evidence;
- quality observation records stop, fallback, approval, missing context, validation, and readiness signals;
- stopped work leaves required next action, evidence refs, resume refs, and rollback note when applicable;
- repeated loop failures stop by fingerprint, budget, or disagreement policy instead of broad retry;
- RSI produces evidence-backed proposals without unauthorized runtime mutation;
- validation evidence or limitation is recorded for every slice.
