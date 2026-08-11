# Runtime Capability Progressive Disclosure Work Order

## Purpose

이 문서는 `apps/components/generic-sub-domain/chat-gateway`의 런타임이
agent, skill, MCP 정보를 처음부터 모두 prompt에 넣는 방식에서 벗어나,
저장소 증거를 발견하고 모델이 후보를 추천한 뒤 결정론적 정책이 필요한
자료만 단계적으로 공개하도록 만드는 실행 계획이다.

기존 prompt 제출, runtime artifact 소비, tool 승인, manifest 생성 결과는
effective 경로에서 그대로 보존한다. 새 경로는 `report_only` 계약과 shadow
관측으로 시작하며, parity와 안전성 증거가 확보되기 전에는 실행 권한이나
tool grant를 바꾸지 않는다.

이 문서는 기존 장기 로드맵인
[`context-runtime-workflow-tools-plan.md`](./context-runtime-workflow-tools-plan.md)를
대체하지 않는다. 그 로드맵 중 repository-driven capability discovery와
progressive load를 구현 가능한 슬라이스로 한정하는 활성 work order다.

## Source Documents And Skills

Repository and architecture evidence:

- `AGENTS.md`
- `config/project-structure/module-boundary-map.mjs`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `apps/components/generic-sub-domain/chat-gateway/README.md`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/agent-artifact/file-runtime-artifact-reader.ts`
- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-settings.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/context-reviewer/context-reviewer-client.ts`
- `apps/components/core-domain/agent-runtime/domain/tooling/tool-capability-provisioning.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-skill-context.ts`
- `apps/components/core-domain/agent-runtime/application/use-cases/evaluate-context-sufficiency-use-case.ts`

Loop architecture evidence:

- `artifacts/loop-architecture/README.md`
- `artifacts/loop-architecture/package/loop-package-standard.md`
- `artifacts/loop-architecture/package/agent-composition-binding-contract.md`
- `artifacts/loop-architecture/core/ai-execution-governance.md`
- `artifacts/loop-architecture/core/model-cost-routing-governance.md`
- `artifacts/loop-architecture/hooks/plan-readiness-review.md`
- `artifacts/loop-architecture/hooks/context-selection.md`
- `artifacts/loop-architecture/skill/loop-operation/SKILL.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md`

Refactor skills applied to code slices:

- `artifacts/agents/refactor/skill/hexagonal-project-structure/SKILL.md`
- `artifacts/agents/refactor/skill/domain-collaboration-refactor/SKILL.md`
- `artifacts/agents/refactor/skill/behavior-preserving-test-design/SKILL.md`

## Module Role

`@collab/feature-agent-runtime` owns provider-neutral runtime capability
language and the collaboration that discovers, admits, materializes, and
evaluates context. It decides whether a model recommendation is admissible;
the model does not own that decision.

`@collab/app-chat-gateway` owns request/run coordination and concrete adapter
wiring. It may invoke repository discovery and shadow comparison through Agent
Runtime public contracts, then publish sanitized trace/manifest projections.

`artifacts/agent-loop/operation/runtime-context-discovery` owns the reusable,
task-neutral operating protocol for repository-evidence discovery and
progressive disclosure. It does not contain current branch status, live run
state, or product source code.

## Non-Responsibilities

- Chat Gateway does not own capability admission policy, context sufficiency
  judgment, or reusable discovery vocabulary.
- Agent Runtime domain code does not import filesystem, YAML/JSON parsers,
  model SDKs, Chat Gateway, MCP SDK runtime objects, or concrete adapters.
- The model does not grant agent authority, tool capability, MCP execution,
  workspace access, approval bypass, delegation, commit, or external effects.
- Repository source files are runtime evidence; their bodies are not copied
  permanently into reusable loop packages.
- MCP `command`, environment values, credentials, authorization headers, and
  executable initialization scripts are never placed in model selection
  context.
- This work does not rename package exports, move the module roots, change root
  workspaces, or replace the compiled `.collab.artifact` compatibility path.

## Current Pressure

현재 `file-runtime-artifact-reader.ts`는 selected agent의 `agent.json`, 전체
instructions, skill manifest, MCP manifest, initialization script를 한 번에
읽어 flattened bundle을 만든다. `loadMode` vocabulary는 존재하지만 Agent
Runtime provisioning에서 선택된 skill/MCP가 사실상 즉시 selected가 되므로,
inventory와 body 공개 사이의 실제 상태 전이가 없다.

`local-skill-context.ts`에는 descriptor inventory와 최대 2개 skill excerpt를
고르는 로컬 휴리스틱이 있지만, capability 종류 전체에 공통인 저장소 index,
모델 후보 계약, 결정론적 admission, round budget, provenance가 없다. 이
결과 agent/skill/MCP마다 선택 규칙과 노출 안전성이 달라질 수 있다.

기존 context sufficiency review는 runtime preparation 뒤 trace 목적으로
호출되며, 부족한 context를 발견해도 bounded reload와 manifest 재조립을
수행하는 loop contract가 없다.

Underlying collaboration problem:

> 런타임은 “무엇이 저장소에 존재하는가”, “모델이 무엇을 필요하다고
> 추천하는가”, “정책상 무엇을 공개할 수 있는가”, “실제로 무엇을 prompt에
> 넣었는가”를 서로 다른 결정과 증거로 표현하지 못한다.

## Target State

```text
request + workspace boundary
  -> bounded repository discovery
  -> sanitized capability descriptor index (D0/D1)
  -> model candidate recommendation (opaque ids only)
  -> deterministic admission and budget policy
  -> selected materialization (D2)
  -> context sufficiency evaluation
  -> bounded retry or settle
  -> immutable context capsule + provenance
  -> existing runtime preparation / execution
```

Disclosure levels:

| Level        | Meaning          | Model-visible material                                    | Authority effect          |
| ------------ | ---------------- | --------------------------------------------------------- | ------------------------- |
| `inventory`  | 존재와 종류      | opaque id, kind, display name                             | none                      |
| `descriptor` | 선택 판단 정보   | sanitized summary, tags, declared purpose, source digest  | none                      |
| `body`       | 실제 추론 자료   | admitted instruction excerpt or schema summary            | none                      |
| `execution`  | 도구 사용 가능성 | prompt material이 아니라 별도 effective policy projection | deterministic policy only |

`execution`은 disclosure level을 요청한 모델 출력으로 활성화되지 않는다.
기존 approval/tool policy가 별도로 허용한 capability만 실행 가능하다.

## Capability Classification And Collaboration

| Collaboration                | External capability                       | Domain participants                               | State authority                        | Outbound dependency    |
| ---------------------------- | ----------------------------------------- | ------------------------------------------------- | -------------------------------------- | ---------------------- |
| Discover capability evidence | bounded workspace에서 후보 inventory 생성 | `RuntimeCapabilityDescriptor`, `CapabilityIndex`  | 없음, immutable snapshot               | repository index port  |
| Recommend disclosure         | 요청과 descriptor에서 후보 추천           | `DisclosureCandidate`                             | 없음, advisory only                    | model selector port    |
| Admit disclosure             | 알려진 id, level, budget, safety를 판정   | `DisclosureAdmissionPolicy`, `DisclosureDecision` | policy decision                        | none                   |
| Materialize context          | admitted ref의 body를 안전하게 읽음       | `DisclosureRequest`, `ContextMaterial`            | context package root가 attachment 소유 | materializer port      |
| Settle sufficiency           | 충분/부족/중단을 판단하고 round 제한      | `DisclosureSession`, `SufficiencyDecision`        | session root                           | existing reviewer port |

하나의 broad “context manager”를 만들지 않는다. Discover, recommend, admit,
materialize, settle은 서로 다른 핵심 동사이며 port와 테스트 경계를 분리한다.

## Contract Placement And Ownership

Agent Runtime domain:

- capability kind, disclosure level, immutable descriptor/index snapshot
- recommendation과 admission을 구분하는 decision value object
- budget, rejection reason, session settlement invariant
- source body나 SDK 객체가 없는 pure TypeScript

Agent Runtime application:

- inbound use case command/result: runtime context discovery를 준비하고
  report-only 결과를 반환하는 capability
- outbound ports: repository inventory discovery, model candidate selection,
  selected content materialization, sufficiency review
- orchestration만 수행하며 concrete filesystem/model adapter를 생성하지 않음

Agent Runtime adapters:

- symlink/root escape를 거부하는 bounded filesystem scanner
- YAML/JSON/Markdown을 sanitized descriptor로 변환하는 parser
- structured-output model selector와 safe fallback

Agent Runtime composition/public surface:

- concrete adapter 선택과 limits/feature flag wiring
- 외부 runtime orchestrator가 필요로 하는 타입만 explicit public subpath로
  노출
- mutable domain object와 concrete adapter는 export하지 않음

Chat Gateway:

- Agent Runtime composition API 호출
- 기존 eager artifact result와 새 report-only result를 비교
- prompt response/public socket payload를 바꾸지 않고 trace만 기록

Forbidden placement:

- `shared/contracts`, `common/types`, `utils`, `managers` 같은 소유권 없는
  contract warehouse
- Gateway에서 Agent Runtime `domain/**`, `application/use-cases/**`,
  `adapters/**` deep import
- application에서 concrete adapter 또는 composition import

## Refactor And Compatibility Rules

- 기존 effective artifact reader와 prompt execution을 characterization
  baseline으로 유지한다.
- 새 domain policy는 accepted/rejected/budget-exhausted/unknown-id/level
  escalation을 직접 테스트한다.
- snapshot과 collection은 입력/출력 양방향 mutation isolation을 보장한다.
- shadow 오류는 기존 실행을 실패시키지 않고 sanitized warning trace로만
  남긴다.
- 기존 public response, socket event, manifest schema를 바꿔야 한다면 즉시
  중단하고 별도 model-change proposal을 작성한다.
- report-only parity가 확보되기 전에는 기존 eager path를 제거하거나 새
  경로를 effective로 승격하지 않는다.

## Runtime Context Discovery Loop Package

새 reusable package는 다음 shape를 갖는다.

```text
artifacts/agent-loop/operation/runtime-context-discovery/
  loop.yaml
  runtime-context-discovery-governance-structure.md
  skill/
    runtime-context-discovery-loop-operation/
      SKILL.md
      references/
        discovery-and-disclosure-protocol.md
```

Package rules:

- framework responsibility catalog와 project authority map을 참조한다.
- `context-curator`는 descriptor/context boundary를 제안하는 advisory 역할,
  `source-evidence-reviewer`는 source/digest/sanitization을 독립 검증하는
  validator 역할이다.
- 두 역할 모두 write, tool grant, activation, commit authority가 없다.
- source evidence는 매 run 발견하고 artifact package에 복제하지 않는다.
- initial status는 `report_only`; hardening 없이 effective prompt mutation을
  허용하지 않는다.

## Agent Workflow Architecture

### Execution Policy Candidate

- Work purpose: `refactor` followed by `implement` and `validate`
- High-level AI execution mode: `single_task` for the active slice; future
  runtime discovery itself is a bounded `loop` candidate
- Capability requests: `workspace_read`, `artifact_write`, `workspace_write`,
  `validation_execute`
- Owner policy refs: root `AGENTS.md`, loop package binding contract, module
  boundary map
- Evidence tier: E3 for implementation acceptance; E4 only for promotion to an
  authority- or public-contract-affecting path
- Coordinator mode: `local_owner`
- Execution surface: local coordinator only; no worker/subagent dispatch in
  the active slice
- Human gates: `public_contract_break`, `security_exception`,
  `destructive_operation`, effective MCP/tool activation
- Unresolved alternatives: effective replacement of eager artifact loading,
  remote repository index, runtime MCP execution

These fields are planning evidence and do not grant authority.

### Phase Candidate Extraction

| Phase | Source evidence                             | Signal                                    | Boundary                         | Output contract                  |
| ----- | ------------------------------------------- | ----------------------------------------- | -------------------------------- | -------------------------------- |
| A     | loop package standard, current eager reader | reusable operation is missing             | artifacts only                   | report-only loop package         |
| B     | Agent Runtime tooling/context domain        | admission vocabulary is procedural/absent | Agent Runtime domain/application | pure decision + inbound contract |
| C     | artifact and skill readers                  | provider-specific scanners differ         | adapters/composition             | sanitized repository index       |
| D     | structured AI client, current heuristic     | selection needs advisory model reasoning  | adapter                          | candidate recommendation report  |
| E     | sufficiency reviewer and manifest prep      | review cannot trigger bounded reload      | application/Gateway composition  | shadow progressive loop report   |
| F     | trace/parity evidence                       | promotion must be evidence-driven         | composition/governance           | rollout decision                 |

### Pattern And Communication

Primary pattern is `pipeline`: discovery must precede recommendation,
recommendation precedes admission, and admission precedes materialization.
The future source review step may use nested `generator_validator`, but this
active slice stays coordinator-only because file ownership and domain decisions
are shared and parallel fan-in would add cost without distinct outputs.

| Binding                  | Responsibility                            | Source/profile                                                      | Activation             | Authority              | Output                            | Commit boundary |
| ------------------------ | ----------------------------------------- | ------------------------------------------------------------------- | ---------------------- | ---------------------- | --------------------------------- | --------------- |
| local coordinator        | plan, implement, validate, synthesize     | current runtime selection narrowed by repository policy             | fixed for active slice | local owner            | changed files + validation record | integration     |
| context-curator          | minimal descriptor capsule recommendation | `artifacts/agents/agent-operation/agents/context-curator.yaml`      | future conditional     | advisory               | context-selection-report          | none            |
| source-evidence-reviewer | source/digest/sanitization review         | `artifacts/agents/engineering/agents/source-evidence-reviewer.yaml` | future conditional     | independent validation | source-evidence-review-report     | none            |
| quality-reviewer         | parity/security/architecture review       | `artifacts/agents/engineering/agents/quality-reviewer.yaml`         | future conditional     | independent validation | quality-review-report             | none            |

Communication is through versioned descriptor, candidate, admission, and
materialization reports. Private reasoning and full conversation history are
not part of any output contract. The local coordinator owns final synthesis and
conflict resolution; validator findings cannot activate tools or modify source.

Improvement targets:

| Dimension         | Baseline                                    | Target measurement                                                                   |
| ----------------- | ------------------------------------------- | ------------------------------------------------------------------------------------ |
| Token use         | selected artifact bodies are eagerly loaded | descriptor count, selected body count, estimated materialized tokens                 |
| Governance safety | recommendation and activation are conflated | zero model-generated grants; every materialized item has admission reason and digest |
| Quality           | sufficiency review is post-hoc              | bounded rounds, terminal reason, missing-evidence report, parity coverage            |

## Model Cost Policy For Model-Backed Selection

Phase D is the only newly introduced model-backed phase.

- Workload facts: short user request summary plus sanitized descriptors; no
  source bodies in the first recommendation call
- Quality class: balanced/default, provider-neutral
- Reasoning effort: medium by default; one bounded high-effort escalation only
  when the selector reports low confidence and remaining budget exists
- Service class: standard/default; no priority tier requirement
- Provider/model catalog: resolved at composition/runtime from the current
  provider catalog, never hard-coded in the domain or artifact package
- Price snapshot: runtime-selected provider catalog snapshot; if unavailable,
  record usage without claiming currency cost
- Cost envelope: maximum 2 recommendation rounds, maximum 80 descriptors,
  maximum 8 candidates per round, maximum 2 body materializations per round
- Required observation: input/output tokens, descriptor count, admitted and
  rejected count, body bytes/tokens, terminal reason, cost per successful
  sufficient-context settlement when price data exists
- Direct human input: required if higher limits, paid-service escalation,
  authority expansion, or external/private repository access is needed
- Rollback: disable the dedicated progressive-disclosure shadow flag and keep
  the existing eager artifact path

## Phase Plan

### Phase A. Report-Only Loop Contract

Intent:

- reusable progressive-disclosure operation and authority boundaries를 먼저
  고정한다.

Work:

1. `runtime-context-discovery` loop package를 추가한다.
2. descriptor, source evidence, model recommendation, deterministic admission,
   materialization, sufficiency, settlement 순서를 문서화한다.
3. package manifest에 advisory/validator composition과 report-only policy를
   선언한다.

Risk:

- manifest vocabulary가 common contract와 불일치할 수 있다.

Stop if:

- 필요한 agent profile이 authority map에 없거나 write/activation 권한을
  암묵적으로 부여해야 한다.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agent-loop/operation/runtime-context-discovery
node artifacts/loop-architecture/scripts/check_agent_composition.cjs
```

### Phase B. Pure Admission Domain And Application Contract

Intent:

- model recommendation과 effective disclosure를 분리하는 pure policy를
  Agent Runtime에 추가한다.

Work:

1. immutable descriptor/index, disclosure candidate, budget, decision을 domain
   language로 추가한다.
2. unknown id, unsupported level, duplicate, item/body/round budget을
   결정론적으로 판정한다.
3. snapshot mutation isolation과 policy edge tests를 추가한다.
4. outbound dependency contract와 report-only inbound contract를 capability
   단위로 추가하되 concrete adapter는 만들지 않는다.

Risk:

- 기존 `context-package` 또는 `tooling` vocabulary와 중복될 수 있다.

Stop if:

- 새 aggregate가 기존 bounded context lifecycle과 충돌하거나 public facade
  변경이 additive하지 않다.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- domain/runtime-context-discovery
npm --prefix apps/components/core-domain/agent-runtime run typecheck
python3 artifacts/agents/refactor/skill/hexagonal-project-structure/scripts/check_hexagonal_structure.py apps/components/core-domain/agent-runtime
```

### Phase C. Bounded Repository Discovery Adapter

Intent:

- agent, skill, MCP source를 body 없이 동일 descriptor index로 발견한다.

Work:

1. workspace root 내부만 순회하고 `.git`, `node_modules`, generated output,
   symlink escape를 제외한다.
2. bounded file/depth/byte limits와 stable source digest를 적용한다.
3. Markdown/YAML/JSON에서 allowlisted metadata만 추출한다.
4. MCP command/env/secret-like values가 descriptor에 포함되지 않는 테스트를
   추가한다.

Risk:

- 대규모 저장소의 scan 비용과 parser ambiguity.

Stop if:

- source format을 추정해 executable content를 읽어야 하거나 root containment를
  증명할 수 없다.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- test/repository-runtime-capability-index.test.ts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

### Phase D. Model Candidate Selector

Intent:

- sanitized descriptor에서 opaque id와 요청 level만 추천받는다.

Work:

1. strict structured schema와 candidate-only system instruction을 추가한다.
2. unknown id, path, command, grant, unsupported level을 deterministic admission이
   거부하도록 contract test를 추가한다.
3. model failure 시 no-selection fallback과 lexical comparison report를 남긴다.

Risk:

- prompt injection이 descriptor summary를 통해 유입될 수 있다.

Stop if:

- 모델 output이 authority나 executable parameters를 포함해야만 동작한다.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- test/model-runtime-context-selector.test.ts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

### Phase E. Gateway Shadow Progressive Loop

Intent:

- public behavior를 바꾸지 않고 실제 request에서 discovery, model candidate,
  deterministic admission까지 한 round를 관측한다.

Work:

1. Agent Runtime composition factory를 explicit public subpath에 노출한다.
2. Chat Gateway에 별도 progressive-disclosure shadow flag를 추가한다.
3. 기존 runtime preparation과 병렬적인 non-blocking shadow observer로 연결한다.
4. trace에는 aggregate counts, digest, selector, rejection categories,
   estimated tokens, stable failure reason만 기록한다.
5. dedicated disable rollback을 테스트한다.

Risk:

- request latency 증가, trace leakage, shadow error propagation.

Stop if:

- shadow failure가 effective execution을 실패시키거나 public payload를 바꾼다.

Validation:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway test -- runtime-context-discovery
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/core-domain/agent-runtime test
```

### Phase F. Parity, Rollout, And Hardening

Intent:

- report-only evidence로 effective promotion 여부를 별도로 결정한다.

Work:

1. eager vs progressive selected capability/body/token/latency/sufficiency parity
   report를 축적한다.
2. false-negative, unsafe descriptor, budget exhaustion 기준을 정한다.
3. opt-in canary 후에만 effective use를 검토한다.
4. eager path removal은 별도 승인 슬라이스로 분리한다.

Risk:

- parity 수치가 semantic answer quality를 과대 대표할 수 있다.

Stop if:

- security, correctness, approval, or public contract regression이 하나라도
  unresolved 상태다.

Validation:

```sh
npm run typecheck
npm run fitness
```

## Active Slice

Accepted execution candidate for this work order:

- Slice id: `phase-e-gateway-shadow-observation`
- One outcome: default-off Gateway shadow가 Agent Runtime의 bounded discovery,
  advisory model recommendation, deterministic admission을 non-blocking으로
  실행하고 sanitized aggregate trace만 남긴다.
- Owner: local coordinator/integration owner
- Scope: Agent Runtime composition facade, Gateway observer port/adapter,
  composition-private flag/provider, route preparation observation, tests and
  operator documentation
- Non-scope: selected body materialization, sufficiency reload, prompt/manifest
  mutation, tool/MCP activation, eager artifact replacement, effective rollout
- Compatibility: flag is disabled by default; existing runtime path and public
  Socket/CLI/RSC payloads remain unchanged
- Dependencies: Phase A-D delivery evidence, valid public composition allowlist,
  package test runner
- Delivery boundary: current dedicated worktree and branch; no commit, push, or
  PR without an explicit user request
- Correction retry: failed observer/provider test만 먼저 재실행하고 public
  facade나 DI wiring이 바뀐 경우 package/full root validation으로 확대
- Status: completed; delivery evidence:
  [`phase-e-gateway-shadow-delivery.md`](./runtime-capability-progressive-disclosure/delivery/phase-e-gateway-shadow-delivery.md)

## Slice Rules

- Phase A artifact changes와 Phase B source changes는 의미상 분리해 검토한다.
- 파일 이동과 semantic change를 같은 slice에 섞지 않는다.
- 기존 helper를 제거하지 않는다.
- 새로운 check는 report-only로 시작한다.
- generated output은 source/document directory에 기록하지 않는다.
- active slice 완료 뒤 다음 phase는 별도 minimal phase-entry/readiness 결정을
  거친다.

## Stop Conditions

- public response, socket event, manifest schema, package name, or existing
  inbound behavior를 깨야 하는 경우
- Chat Gateway가 Agent Runtime internal path를 import해야 하는 경우
- model recommendation이 capability grant 또는 approval decision으로 사용되는
  경우
- MCP secret/command/env가 prompt, trace, fixture, readiness artifact에 포함되는
  경우
- workspace root escape, symlink escape, unbounded scan/materialization을 막을 수
  없는 경우
- focused test가 기존 behavior와 target collaboration의 충돌을 드러내는 경우
- root workspace/reference 변경이 필요해지는 경우
- baseline failure의 원인을 현재 slice와 구분할 수 없는 경우

## Validation Commands

Focused and owner checks:

```sh
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agent-loop/operation/runtime-context-discovery
node artifacts/loop-architecture/scripts/check_agent_composition.cjs
npm --prefix apps/components/core-domain/agent-runtime test -- domain/runtime-context-discovery
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Architecture searches:

```sh
rg "from ['\"].*(application|adapters|composition)" apps/components/core-domain/agent-runtime/domain/runtime-context-discovery
rg "from ['\"].*(adapters|composition)" apps/components/core-domain/agent-runtime/application
rg "@collab/feature-agent-runtime/(domain|application|adapters)" apps/components/generic-sub-domain/chat-gateway --glob '*.ts'
```

Broader checks after a cross-boundary or public-facade slice:

```sh
npm --prefix apps/components/core-domain/agent-runtime test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run typecheck
npm run fitness
```

### Validation Retry Policy

- domain policy를 수정한 경우 해당 focused test만 먼저 다시 실행한다.
- public export 또는 shared application contract가 바뀐 경우 Agent Runtime
  typecheck와 full package test를 다시 실행한다.
- loop manifest/profile binding을 수정한 경우 loop package fitness와 agent
  composition check를 다시 실행한다.
- Gateway wiring이나 cross-module import가 바뀌는 후속 slice에서는 양쪽
  package typecheck를 재실행한 다음 root typecheck/fitness로 확대한다.
- 기존 baseline과 attribution이 불명확한 실패는 반복 실행으로 덮지 않고
  active slice를 중단해 원인을 분류한다.

## Baseline, Context Capsule, And Evidence Ledger

Preflight baseline at plan creation:

- repository: dedicated worktree, clean worktree
- base: `origin/main` exists and is an ancestor
- warnings: branch `judangs/implement-issue-42` does not match configured prefix;
  branch has no upstream
- containment: no commit/push/PR in this work order; warnings do not affect local
  source validation

Active context capsule `runtime-context-disclosure-shadow-v1` contains this work
order, all Phase A-E readiness/delivery records, root/module architecture
instructions, current eager reader, Agent Runtime context/tooling code, loop
package standard, and the three refactor skills. It excludes historical plan
bodies not linked above, unrelated modules, raw runtime secrets, and full
conversation history.

Canonical evidence is the source diff plus exact validation command output in
the final delivery report. `.collab/memory` may hold live run/checkpoint state,
but generated runtime state is not committed as architecture documentation.

Advisory budgets for the active slice:

- one local owner, no subagents
- one readiness revision cycle
- no live provider, network, or external tool dependency in validation
- focused validation first, package validation second

## Plan Generation And Execution Readiness

- Plan status: `implemented_through_phase_e_with_warnings`
- Document role: `work_order`
- Generation evidence refs: Source Documents And Skills section and Git
  preflight in Baseline section
- Document-validation refs: `git diff --check`; readiness analyzer contract
  coverage 12/12
- Readiness analyzer ref:
  `python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/context/runtime-capability-progressive-disclosure-work-order.md`
- Review path: `full` because Phase E crosses Agent Runtime/Chat Gateway
  composition boundaries; implementation remained coordinator-only
- Revision cycle: `1`
- Prior readiness review ref: none
- Latest readiness review ref:
  [`phase-e-gateway-shadow.md`](./runtime-capability-progressive-disclosure/readiness/phase-e-gateway-shadow.md)
- Accepted active slice: `phase-e-gateway-shadow-observation` (completed; Phase
  F is not activated)
- Warning owners and containment: local coordinator owns branch/upstream
  warnings; no delivery mutation is authorized
- Blocker or re-review trigger: public/schema/authority change, baseline
  attribution failure, active-slice expansion

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `judangs/implement-issue-42`
- Source-control mode: `continue_current_branch`
- Worktree policy: current dedicated worktree
- Branch scope: one bounded active slice at a time
- PR target: `main`
- Update policy: do not rebase or merge without explicit user direction
- Commit policy: no commit in the current request; if later requested, split
  artifact contract and source implementation by reviewable meaning
- Required checks: affected package tests/typecheck, loop fitness, architecture
  fitness when boundaries cross
- PR evidence if later requested: plan/readiness refs, changed artifacts,
  validation, compatibility, residual risk
- Merge policy: PR merge only; no direct push to `main`

## Governance And Fitness Rules

- domain -> no application/adapters/composition/framework/filesystem imports
- application -> domain and ports only; no concrete adapter construction
- adapters -> implement outbound ports and sanitize external formats
- composition -> concrete selection, feature flag, budgets, environment
- Gateway -> public Agent Runtime subpaths only
- model outputs -> candidate ids/levels/rationales only; authority effect `none`
- source/trace -> secret-safe, digest-backed, bounded, no private reasoning
- report-only findings must complete lifecycle hardening before hard enforcement

## Completion Criteria

The active slice is complete only when:

- the default-off flag, disabled no-op, enabled success, and failure isolation
  paths have focused tests;
- the observer emits aggregate sanitized evidence without source refs, bodies,
  model rationale, exception messages, or authority grants;
- Agent Runtime and Gateway full tests/typechecks pass;
- no forbidden domain/application/Gateway deep imports are introduced;
- existing runtime behavior and public outputs remain unchanged;
- loop, composition surface, Gateway port boundary, root typecheck, and root
  fitness checks pass;
- delivery evidence and residual Phase F scope are recorded.

The overall roadmap is complete only after Phase F produces accepted parity and
an explicit rollout decision. Writing this plan or completing the foundation
slice does not by itself complete the feature.
