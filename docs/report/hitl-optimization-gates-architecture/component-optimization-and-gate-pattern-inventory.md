# Loop Architecture Component Optimization And Gate Pattern Inventory

## 1. 문서 메타데이터

- Snapshot date: `2026-08-20`
- Frozen base: `origin/integration@3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- Inventory scope: `artifacts/loop-architecture/**`
- Authority effect: `none`
- Runtime/hard-gate activation: `not performed`
- Primary knowledge:
  `knowledge:architecture:multi-objective-engineering-optimization`,
  `knowledge:architecture:personalized-rubric-preference-evidence`,
  `knowledge:operation:agentic-engineering-gates-harness-admission`
- Candidate counts: `493 files`, `165 public/operational entry units`

## 2. 결론

현재 loop architecture에는 최적화 가능성이 없는 구성요소가 거의 없다. 다만
구성요소별 속도를 개별적으로 높이는 방식은 적절하지 않다. 모든 최적화는 먼저
권한·안전·privacy·provenance·recoverability hard constraint와 품질/reliability
floor를 통과해야 하고, 그 다음 accepted outcome을 기준으로 비교해야 한다.

개인화 가중치는 기존 engineering decision rubric 안에 넣지 않는다. 그 계약은
mandatory 실패를 합산 점수가 가리는 것을 막기 위해 weight/total을 거부한다. 대신
eligible/Pareto 후보에만 적용되는 별도 pilot preference projection을 참조한다.
역량은 사람 전체에 대한 고정 label이 아니라 task/knowledge/observable skill/context/
freshness evidence로 표현한다. 관심사와 선호는 권한이나 역량으로 승격하지 않는다.

Preference importance와 그 preference를 뒷받침하는 evidence confidence를 분리한다.
Scope/purpose/impact가 일치하는 강한 evidence는 compatible preference range를
좁히지만 weight를 자동 확대하지 않는다. opposing-characteristic pair는 switch point와
necessary/possible preference를 공개하며, 불안정하면 한 winner를 만들지 않는다.

Gate는 exact workflow edge, protected resource 또는 effect 하나를 통제한다. 여러
gate는 named set과 dependency DAG로 구성하고 dependency/evaluation/schedule/conflict
order와 priority를 분리한다. Node completion, pass count 또는 priority만으로 mandatory
gate나 authority를 우회하지 않는다.

## 3. 인벤토리 범위와 완전성 규칙

`rg --files artifacts/loop-architecture` 기준 candidate의 493개 파일을 확인했다. 아래 165개
entry unit은 owner document 또는 operational entrypoint다. `package/**`와 `skill/**`
하위의 schema, vocabulary, example, fixture, checker, test, reference는 해당 entry
unit의 구현/증거 구성요소로 함께 분석했으며 별도 제품 component로 중복 계산하지
않았다. Root/category README는 navigation surface라 count에서 제외했다.

### 3.1 Core governance — 37

```text
agent-composition-governance
agent-configuration-governance
agent-knowledge-role-governance
agent-loop-extraction-governance
ai-execution-governance
ai-execution-mode-operation-governance
branch-operation-governance
completion-and-successor-governance
distributed-work-coordination-governance
engineering-calibration-and-review-governance
engineering-gate-governance
engineering-optimization-governance
execution-provenance-governance
github-work-item-governance
governance-fitness-management
human-in-the-loop-governance
knowledge-contextualization-governance
knowledge-governance
loop-composition-guide
loop-execution-guardrails
loop-governance
model-cost-routing-governance
operational-observability-governance
phase-acceptance-gate-governance
plan-execution-efficiency-governance
pre-route-workflow-resolution
runtime-artifact-governance
runtime-work-session-governance
semantic-contribution-integration-governance
shared-document-publication-governance
slice-delivery-observability-governance
source-control-governance
tool-integration-governance
ubiquitous-language-governance
workflow-loop-agent-responsibility-governance
workspace-memory-operation-governance
worktree-lifecycle-governance
```

### 3.2 Package/contract/catalog roots — 65

```text
active-work-change-impact-contract
agent-capability-package
agent-composition-binding-contract
agent-responsibility-catalog.json
agent-review-architecture-contract
agent-role-profile-contract
ai-execution-envelope-contract
ai-execution-mode-catalog.json
ai-execution-mode-operation-catalog.json
ai-execution-mode-transition-contract
ai-execution-routing-policy-catalog.json
assurance-agent-authority-contract
assurance-authority-transition-contract
assurance-control-transition-contract
context-documentation-governance
dynamic-agent-composition-contract
dynamic-loop-composition-contract
engineering-calibration-readiness-contract
engineering-decision-rubric-contract
engineering-gate-contract
engineering-optimization-contract
engineering-ubiquitous-language-vocabulary.json
execution-supervision-contract
github-work-item-contract
harness-engineering
harness-phase-contract
human-decision-loop-contract
successor-activation-contract
instruction-execution-admission-contract
knowledge-context-contract
lifecycle-ledger-reconciliation-contract
loop-context-contract
loop-fitness-checks
loop-package-standard
loop-phase-workflow-candidate
model-execution-cost-policy-contract
model-execution-policy-catalog.json
openai-gpt-5-6-provider-catalog.json
operation-modeling-framework-contract
operational-observability-contract
prompt-engineering-contract
reasoning-evidence-retention-contract
reviewer-competence-evaluation-contract
runtime-artifact-bundle-contract
runtime-capability-catalog.json
runtime-evidence-policy-catalog.json
runtime-operation-convergence-contract
semantic-contribution-reconciliation
session-handoff-resume-contract
shared-worktree-coordination-contract
six-mode-follow-up-loop-routing-contract
six-mode-hitl-feedback-contract
six-mode-offline-evaluation-contract
team-work-admission-contract
tool-adapter-contract
work-coordination-graph-contract
work-coordination-promotion-readiness-contract
work-coordination-tool-boundary-contract
work-execution-binding-contract
work-history-checkpoint-recovery-catalog.json
work-history-checkpoint-recovery-contract
work-objective-change-contract
workspace-memory-operation-contract
worktree-lifecycle-recovery-contract
worktree-request-coordination-contract
```

### 3.3 Hook protocols — 33

```text
active-work-change-impact-review
agent-composition
checkpoint-recovery
composition-improvement-review
context-selection
execution-supervision-review
github-work-item-reconciliation
harness-post-hook
harness-pre-hook
knowledge-change-publication
knowledge-discovery
lifecycle-ledger-reconciliation
lifecycle-transition
loop-start
model-cost-selection
operational-observability-review
package-review
phase-acceptance-gate
plan-readiness-review
pre-route-workflow-resolution
semantic-contribution-reconciliation
session-checkpoint
session-execution-supervision
session-handoff
session-resume-acceptance
shared-worktree-preflight
skill-improvement
slice-delivery-checkpoint
slice-execution
validation
work-objective-change-propagation
workspace-memory-operation
worktree-settlement
```

### 3.4 Skills, lifecycle, registry, and deterministic scripts — 30

```text
skill/loop-operation
skill/loop-plan-generation
skill/loop-skill-improvement
skill/skill-extraction
lifecycle/loop-lifecycle
registry/loop-artifact-index
scripts/_loop_checks.py
scripts/check_agent_composition.cjs
scripts/check_ai_execution_contract.cjs
scripts/check_completion_successor_reconciliation.py
scripts/check_engineering_ubiquitous_language.py
scripts/check_git_operation.py
scripts/check_loop_architecture.py
scripts/check_loop_links.py
scripts/check_loop_package.py
scripts/check_loop_registry.py
scripts/check_loop_skills.py
scripts/check_runtime_operation_convergence.py
scripts/check_semantic_contribution_reconciliation.py
scripts/check_work_history_contract.py
scripts/loop_fitness.py
scripts/review_plan_readiness.py
scripts/test_check_agent_composition.cjs
scripts/test_check_ai_execution_contract.cjs
scripts/test_check_completion_successor_reconciliation.py
scripts/test_check_engineering_ubiquitous_language.py
scripts/test_check_git_operation.py
scripts/test_check_runtime_operation_convergence.py
scripts/test_check_semantic_contribution_reconciliation.py
scripts/test_review_plan_readiness.py
```

### 3.5 Cross-boundary calibration responsibility extension

The 165-unit count intentionally covers only `artifacts/loop-architecture/**`.
The current architecture analysis also identified four responsibilities that
must be reusable but must not be absorbed by a core governance document or the
canonical calibration run:

| Component                                                 | Added responsibility                                                                           | Preserved owner boundary                                                                    |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `artifacts/agents/evidence-governance/`                   | exact-plan collection-readiness curation and content-free custody verification                 | owner authorization, data stewardship, reviewer eligibility, and acceptance remain separate |
| `artifacts/agent-loop/operation/engineering-calibration/` | ordered readiness → custody → HITL owner decision → canonical run → freeze → assurance handoff | coordination has no collection, review, runtime, or successor effect                        |
| `artifacts/agents/successor-governance/`                  | explicit successor classification, persona projection and actual-response facilitation         | identity, consent, effect authority, review and acceptance remain separate                  |
| `artifacts/agent-loop/operation/successor-activation/`    | deterministic intent router and bounded collection/review/delivery/later-effect handoffs       | coordinator has no participant, effect or acceptance authority                              |

These components reuse the existing
`engineering-representative-calibration-plan/v1` and
`engineering-representative-calibration-run/v1` identities. They do not create
a competing data catalog or authorization schema. The curator optimizes scope
by eliminating unnecessary items; the verifier protects evidence quality and
reversibility. Their separation trades additional handoff cost for lower
self-approval, payload-leakage, and false-readiness risk.

## 4. 모든 구성요소가 준수할 최적화 특성

| Tier | 특성                                                               | 판단 규칙                                                                      |
| ---- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| T0   | authority, safety, privacy, provenance, recoverability             | fail/required-unknown이면 후보 제외; 어떤 weight도 상쇄하지 못함               |
| T1   | outcome quality, reliability, compatibility, evidence freshness    | owner가 정한 minimum floor를 통과해야 comparative evaluation 가능              |
| T2   | latency, cost, token, flow, cognitive load, maintainability, reuse | eligible 후보의 Pareto frontier에서만 pilot/context weight로 비교              |
| T3   | learning, satisfaction, exploration, optionality observations      | calibration과 다음 실험을 지원하며 단독으로 promotion/acceptance를 만들지 않음 |

공통 측정 특성은 exact subject/outcome join, scope/denominator, count/coverage,
p50/p95/p99/max/oldest-pending, shifted cost, uncertainty, invalidation,
rollback이다. 활동량·Task 수·agent 수·평균 latency·token만으로 최적화를 주장하지
않는다.

## 5. 기능 계열별 최적화 crosswalk

아래 계열은 관계 분석을 위해 일부 중첩된다. 완전성의 기준은 3절 manifest이고,
하위 schema/checker/example은 owning package의 특성을 상속한다.

| 기능 계열                    | 주요 구성요소                                                                       | 최적화 lever                                                            | 반드시 보존할 특성                                                | 상반 특성/위험                                           | 조합으로 생기는 가치                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| loop/lifecycle/fitness       | loop governance, guardrails, package standard, lifecycle, registry, fitness scripts | reusable invariant, incremental validation, dead rule retirement        | deterministic closure, lifecycle truth, report/enforce 분리       | rule count/strictness vs usability/change speed          | small vocabulary + executable fitness = evolvable governance            |
| six-mode/routing/plan        | pre-route, AI execution, mode catalogs/transitions, plan efficiency                 | smallest mode, context partition, reassessment, critical-path slicing   | missing/conflicting fact 보존, no authority inference             | early routing vs discovery; simplicity vs adaptability   | mode fit + bounded plan + reassessment = low-rework execution           |
| model/tool/capability        | model-cost route, provider/policy catalogs, tool integration/adapter                | least cost per accepted outcome, compatibility filtering, fallback      | capability/effect/authority 분리, current provider evidence       | cost/latency vs quality; abstraction vs provider fit     | workload fit + typed adapter + fallback = efficient portability         |
| agent/composition/review     | agent composition/configuration/role, dynamic composition, review/competence        | task-specific capability match, role packet compression, independence   | exact output/authority, competence freshness, no self-approval    | specialization vs handoff; independence vs review cost   | competence + diversity + aggregation = defensible assurance             |
| knowledge/context/prompt     | knowledge governance/contextualization, context/prompt contracts, skills            | relevance/delta, provenance-aware compression, progressive disclosure   | source identity, omission visibility, privacy, prompt boundary    | completeness vs cognitive/token load; reuse vs staleness | relevant delta + provenance + accessibility = comprehensible capsule    |
| coordination/session/runtime | distributed work, graph, supervision, session, provenance, convergence              | WIP limits, event wait, dedup fingerprint, bounded parallelism          | exact ownership/revision, ack, terminal settlement                | concurrency/utilization vs queue/conflict/recovery       | backpressure + event flow + settlement = stable delivery flow           |
| source/worktree/integration  | source/branch/worktree, semantic reconciliation, shared publication                 | isolated writes, changed-scope validation, semantic reuse, safe cleanup | base/target/ownership, recoverability, provider reread            | cleanup/speed vs evidence retention; reuse vs conflict   | isolation + exact settlement + semantic fan-in = safe integration       |
| HITL/rubric/assurance/gate   | phase gate, rubric, six-mode HITL, reviewer/assurance transitions                   | timely last-responsible-point review, typed decision, exact reuse       | decision type, candidate, authority, accessibility, correction    | automation vs control; assurance vs queue/human load     | usable evidence + eligible owner + exact successor = meaningful control |
| harness/hook/gate-set        | harness engineering/phase, hook protocols, instruction admission                    | precise trigger, edge binding, report-only shadow, async hold/resume    | hook/check/rubric/gate/set/orchestrator responsibility separation | set reuse vs graph complexity; inline safety vs latency  | stable binding + explicit DAG/order + receipts = interoperable control  |
| artifact/memory/history      | runtime artifact, workspace memory, history/checkpoint/handoff/recovery             | retention tier, content-safe projection, delta checkpoint, dedup        | namespace, privacy, non-authority, accepted fact identity         | observability/recovery vs storage/privacy/cognitive load | sanitized projection + checkpoint + recovery = durable resumability     |
| observability/improvement    | operational/slice observability, improvement hooks, experiment records              | exact joins, tail/queue metrics, causal design, metric retirement       | scope/coverage, no lifecycle mutation, anti-gaming                | instrumentation vs privacy/cost; measure vs Goodhart     | causal evidence + guardrails + rollback = trustworthy learning velocity |

## 6. 세부 최적화 후보 장부

| ID    | 구성요소/운영 경계       | 후보 변경                                                                   | 기대 효과                               | 반대 기준/guardrail                                 | 최소 증거                                                    |
| ----- | ------------------------ | --------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| O-C01 | pre-route/mode           | objective change 전까지 normalized routing packet과 rejected reasons 재사용 | 중복 discovery/context read 감소        | stale route, hidden missing fact                    | packet digest, invalidation/reassessment receipt             |
| O-C02 | plan/slice               | full roadmap 대신 accepted active slice와 critical path만 실행              | WIP/token/wall time 감소                | omitted dependency                                  | slice boundary, dependency and completion coverage           |
| O-C03 | knowledge/context        | canonical source capsule + per-role delta + profile-aware 표현 밀도         | token/reread/cognitive load 감소        | lossy compression, accessibility mismatch           | source/exclusion refs, comprehension/correction observation  |
| O-C04 | prompt/skill             | reusable method refs와 bounded budgets; repeated prompt prose 제거          | consistency와 context 비용 개선         | premature abstraction, prompt drift                 | two-consumer reuse, prompt evaluation classes                |
| O-C05 | agent composition        | task/knowledge/skill evidence에 맞춘 role 선택                              | rework와 over/under-assignment 감소     | profiling bias, stale competence                    | exact task scope, evidence freshness, correction             |
| O-C06 | review                   | independent lens만 병렬화하고 correlation/fan-in을 명시                     | defect discovery와 wall time 균형       | duplicated review, fan-in queue                     | reviewer correlation, accepted/rejected finding ledger       |
| O-C07 | model route              | quality floor를 만족하는 최소 expected cost-per-success 후보 선택           | token/compute/cost 감소                 | repeated cheap failure, capability drift            | same-criteria accepted cohort, current catalog               |
| O-C08 | tool adapter             | capability probe, typed failure, idempotency와 bounded fallback             | 불필요한 shell/tool retry 감소          | adapter overhead, false capability confidence       | version probe, unavailable/alternate-provider fixtures       |
| O-C09 | orchestration            | polling을 event/ack/reconciliation로 바꾸고 같은 fingerprint를 dedup        | token/queue/duplicate Task 감소         | missed event, provider outage                       | send/ack/canonical settlement/fallback chain                 |
| O-C10 | parallel work            | reviewer/integration capacity 기반 WIP/backpressure                         | queue age/conflict/rework 감소          | 낮은 nominal utilization                            | oldest pending, queue depth, accepted throughput             |
| O-C11 | phase/gate               | independent checks 병렬 평가, mandatory graph는 `all_of` 유지               | critical path 단축                      | correlated evidence, arbitrary `any_of`             | DAG/correlation/partial-result fixtures                      |
| O-C12 | gate cache               | full exact key에서만 evaluation/evidence 재사용                             | 반복 평가 latency/cost 감소             | stale policy/base/authority/environment             | invalidation mutation tests and reuse receipt                |
| O-C13 | gate edge/set placement  | node/edge/stage/phase/resource/effect 중 exact target과 set binding 명시    | direct-successor 안전성과 재사용        | graph 복잡도, binding drift, broad activation       | edge/applicability/DAG/owner fixtures                        |
| O-C14 | gate order and priority  | dependency/evaluation/schedule/conflict order 분리와 safe short-circuit     | 낮은 비용/latency와 policy 보존 균형    | deny override, starvation, coverage loss            | order/priority/lock/coverage/fairness receipts               |
| O-C15 | HITL packet              | discoverable facts 제거, alternatives/consequences를 한 packet으로 통합     | avoidable human wait와 재질문 감소      | overload, coercion, too-late decision               | request size, comprehension, reversal, queue age             |
| O-C16 | personalized assistance  | task/context profile로 explanation/autonomy/context density 조절            | pilot fit, learning, accessibility 개선 | stereotype, filter bubble, privacy, team legibility | consent, profile correction, sensitivity, outcome guardrails |
| O-C17 | validation               | changed scope→package→cross-boundary validation ladder                      | 빠른 feedback                           | broad regression escape                             | boundary map, escalation triggers, periodic broad cohort     |
| O-C18 | worktree/source          | isolated claim, semantic contribution reuse, exact settlement 후 cleanup    | write conflict와 clutter 감소           | evidence/rollback 상실, destructive cleanup         | ownership/retention/recovery and settlement receipts         |
| O-C19 | runtime artifact/memory  | immutable accepted evidence와 mutable state, shared/local projection 분리   | resume/recovery 비용 감소               | privacy/storage/stale projection                    | namespace, sanitization, expiry and source-of-truth proof    |
| O-C20 | observability/experiment | exact accepted-outcome join + predeclared causal/tail evaluation            | 신뢰 가능한 optimization learning       | instrumentation cost, Goodhart, weak sample         | design/evidence strength/coverage/rollback                   |

## 7. Pilot preference projection과 rubric

### 7.1 적용 순서

```text
T0 mandatory rubric
  -> T1 project floor + pilot가 올린 floor
    -> dominated 후보 제거
      -> T2 candidate performance + measurement uncertainty
        -> scope/purpose/impact-bound preference evidence
          -> compatible preference model set
            -> necessary/possible preference + sensitivity
              -> stable selection, equivalent set, experiment, or HITL
```

Profile scope는 `pilot × task × optimization scope × purpose × impact × risk tier ×
environment × time window`다. 필수 필드는 profile/revision/consent/expiry,
task-specific TKS evidence, interests, accessibility/interaction needs, autonomy ceiling,
budget/time horizon, objective importance, evidence class/source/independence/contextual
match/recency/consistency, compatible ranges, default source, privacy/retention,
correction/reset/withdrawal, sensitivity result다. Inferred preference는 provisional이며
자동으로 hard route를 바꾸지 않는다.

`criterionPerformance`, `preferenceImportance`, `preferenceEvidenceConfidence`,
`recommendationStability`를 분리한다. Evidence의 기본 검토 순서는 current explicit
correction, applicable explicit profile, repeated consented pair/swing, calibrated model,
consented implicit pattern, declared project default다. Strong evidence는 importance를
늘리는 multiplier가 아니라 compatible interval/distribution을 좁히는 정보다.

### 7.2 시작용 weight 예시

아래 수치는 calibration fixture용 예시일 뿐 repository default나 실제 pilot 평가가
아니다. 각 열은 eligible comparative objective 안에서만 100으로 normalize된다.

| Comparative dimension       | guided learning | independent delivery | assurance review | bounded exploration | accessibility adapted |
| --------------------------- | --------------: | -------------------: | ---------------: | ------------------: | --------------------: |
| outcome quality             |              15 |                   20 |               20 |                  15 |                    15 |
| accepted-outcome latency    |               5 |                   25 |                5 |                  10 |                     5 |
| resource cost               |               5 |                   10 |                5 |                  10 |                     5 |
| cognitive/accessibility fit |              20 |                   10 |               10 |                  10 |                    35 |
| capability learning         |              25 |                    5 |                5 |                  25 |                    10 |
| bounded autonomy            |               5 |                   15 |                5 |                  10 |                     5 |
| maintainability/optionality |              10 |                   10 |               10 |                  15 |                    10 |
| assurance/recovery depth    |              15 |                    5 |               40 |                   5 |                    15 |

Pilot는 template을 선택하지 않고 직접 weight/range를 제공할 수 있다. 시작 template을
쓰더라도 설명 깊이, 자율성, 검토 빈도, context 밀도는 독립적으로 수정할 수 있어야
한다. Weight 범위 안에서 winner가 바뀌면 한 후보를 자동 선택하지 않고 equivalent
set, necessary/possible relation, 추가 정보, bounded experiment 또는 typed HITL로
보낸다. Template 수치는 evidence class나 confidence가 아니다.

### 7.3 개인화 금지와 교정

- project hard constraint와 floor를 낮추거나 authority/capability를 넓히지 않는다.
- dynamic personalized criterion은 comparative/observational extension admission만
  가능하고 canonical criterion을 shadow/delete/weaken하지 않는다.
- identity, 직책, 활동량, 한 번의 행동으로 competence/interest를 고정 추론하지 않는다.
- 고비용/고위험 route를 숨은 preference로 선택하지 않는다.
- 학습 profile이 영구적인 낮은 자율성으로, delivery profile이 설명/검증 생략으로
  굳어지지 않게 expiry와 recalibration을 둔다.
- pilot가 profile, source, effective weight, 바뀌는 결과를 보고 수정·reset·withdraw할
  수 있어야 한다.
- speed–assurance, automation–control, compression–completeness 같은 opposing pair는
  양쪽 swing, indifference/unacceptable region, evidence, switch point와 cost bearer를
  기록한다.

## 8. Engineering gate pattern 적용 지도

### 8.1 Gate binding과 set contract 후보

| 후보 fragment              | 책임                                                                                    | Owner 후보                  |
| -------------------------- | --------------------------------------------------------------------------------------- | --------------------------- |
| `gateDefinition`           | subject/evaluator/policy/outcome/controlled target와 invalidation                       | policy/gate owner           |
| `gateBinding`              | loop/component/mode/pattern/lifecycle edge/environment/risk-effect tier binding         | workflow/component owner    |
| `gateSetDefinition`        | members, DAG, applicability, composition, order/priority, failure, coverage와 successor | gate-set/workflow owner     |
| `gateEvaluationReceipt`    | exact candidate, member/aggregate results, unknown/unavailable/not-evaluated와 evidence | evaluator/set owner         |
| `gateAuthorityReceipt`     | eligible delegation과 permitted effect envelope                                         | authority/effect owner      |
| `gateActivationReceipt`    | fresh fence와 direct edge/resource/effect attempt                                       | activation owner            |
| `gatePostconditionReceipt` | observed result, divergence, containment, reconciliation                                | effect/reconciliation owner |
| `gateExceptionRecord`      | bounded authority, scope, expiry, compensating control, usage와 review                  | policy/risk owner           |

Phase 10은 이 fragment들이 기존 workflow, tool adapter, harness hook, phase gate,
instruction admission 안에서 composition 가능한지 먼저 검증한다. 최소 두 consumer와
distinct invariant가 없으면 새 package를 만들지 않는다.

### 8.2 Mode별 gate placement

| Mode            | Gate 적용                                                                       |
| --------------- | ------------------------------------------------------------------------------- |
| communication   | evidence redaction/decision packet routing만; execution effect 없음             |
| investigation   | read source/tool/privacy admission과 evidence capture                           |
| single_task     | write/tool/effect/validation/delivery boundary                                  |
| loop            | ordered phase entry/acceptance/transition, HITL async hold/resume               |
| orchestration   | lane admission/WIP/capability, fan-in/integration/settlement composite          |
| session_control | exact session/assignment/revision pause/resume/cancel/transfer/archive boundary |

### 8.3 Agent architecture별 gate set

| Pattern                 | Gate-set 규칙                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| pipeline                | stage output digest가 다음 stage route의 exact input; direct successor 하나만 open       |
| fan_out_fan_in          | lane-local gate와 aggregate gate 분리; partial/correlation policy 명시                   |
| expert_pool             | capability/competence admission과 output acceptance 분리; 선택이 authority를 만들지 않음 |
| generator_validator     | immutable attempt + independent validator + revision/stop limit                          |
| supervisor              | worker/WIP/capability admission; Task/worker_done을 acceptance로 사용하지 않음           |
| hierarchical_delegation | subtree local receipt를 parent가 소비하되 approval/authority를 확대 상속하지 않음        |

### 8.4 Gate set 운영 필수 특성

- exact edge/resource/effect binding, applicability와 direct successor;
- acyclic dependency, mandatory `all_of`, lifecycle `ordered`, policy-owned equivalent
  `any_of`, independence/dissent가 명시된 quorum과 progressive wave;
- dependency order, evaluation order, schedule priority, conflict precedence의 분리;
- priority가 mandatory deny/authority/expiry/lock을 덮지 않는 불변조건;
- safe short-circuit의 미평가 coverage, cancellation, timeout/retry, backpressure/WIP;
- resource fence/lock의 fairness, maximum wait, deadlock/priority-inversion recovery;
- candidate/base/policy/rubric/evidence/authority/environment/settlement fence key;
- effect tier별 fail-closed, hold/escalate, 또는 명시적 audited fail-open;
- evaluation/authority/activation/postcondition correlation과 privacy/redaction;
- durable HITL request/resume, partial activation containment, reconciliation.

## 9. 수용 기준과 다음 phase handoff

| 대상                  | 계획에 반영할 수용 기준                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| inventory             | 165 entry unit과 493-file candidate scope가 재생성 가능하고 새 component가 family/owner에 매핑됨          |
| personalized rubric   | hard/floor 이후 scope/purpose/impact, importance/evidence, robust preference/correction을 검증함          |
| value composition     | reinforcing/enabling/interfering/independent 관계와 end-to-end consumer evidence를 가짐                   |
| optimization rollout  | baseline, experiment strength, accepted outcome, tail/queue, rollback을 가짐                              |
| gate binding/set      | exact edge/member/DAG/applicability/composition/order/priority와 owner/non-owner가 분리됨                 |
| mode/pattern mapping  | six modes와 6 agent patterns의 binding/failure/successor behavior가 fixture로 검증됨                      |
| operations            | short-circuit/quorum/wave/lock/HITL/failure/reconciliation negative cases가 통과함                        |
| calibration readiness | deterministic/representative/independent evidence, exact freeze, source/later-effect disposition이 분리됨 |
| adoption              | report-only cohort, independent review, exact owner transition 없이는 hard effect 없음                    |

이 문서는 구현 상태나 phase acceptance를 표현하지 않는다. Roadmap과 각 phase plan은
이 inventory를 input으로 참조하고, mutable execution state는 `.collab/memory/**`의
별도 digest-bound transition/receipt에서만 진행한다.
