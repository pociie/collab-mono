# Harness Gate Policy Rebootstrap Implementation Plan

## Purpose

이 문서는 현재 harness engineering의 P1-P4 개발 승격 게이트와
`conversation`, `agent-runtime`, `chat-gateway`에 분산된 런타임 차단 지점을
다음 순서로 재구성하는 실행 로드맵이다.

1. 현재 증거 상태와 차단 정책을 분리한다.
2. 명시적인 개발 프로파일에서 차단된 개발 게이트를 연다.
3. 기존 정책 판단은 `wouldBlock` evidence로 계속 관측한다.
4. 사용자가 development campaign envelope에서 선택한 P1-P4 기능을 실제
   실행과 운영 가능한 수준까지 확장한다.
5. 누적된 실행 evidence를 사용해 새 정책을 `shadow -> warn -> approval -> block`
   순서로 도입한다.
6. 안정성과 마이그레이션 경로가 증명된 정책만 lifecycle hardening을 통해
   hard gate로 승격한다.

이 계획은 실행 로드맵이다. 이 문서 자체는 제품 코드, 런타임 권한, public
contract 변경, 외부 tool grant, A2A 실행을 허가하지 않는다. 구현은 이 문서가
정한 bounded slice, owner, evidence, validation, stop condition을 따라야 한다.

## Request Classification

- Primary classification: `execution_roadmap`
- Supporting classifications:
  - `governance_model_change`
  - `module_feature_slice`
  - `runtime_lifecycle_hardening`
  - `validation_loop`
- Current plan status: `active`
- Current execution position:
  `G1 passed; G0B developer-ready slice passed and formal gate conditional; G2 passed with A1/A2/A3/A4, Gateway posture mapping, rollback evidence, Option C owner-attestation correction review 123, and replacement final safety fan-in 124 passed; G3 development_open activation has not started and remains unavailable until a separate activation packet is accepted; positive provenance/source and Track B/P1-P4 remain unselected`
- Governance fit: `XL` because the roadmap crosses runtime policy, multiple
  modules, public-contract risk, lifecycle behavior, and staged rollout.
- Current executable slice: `G2 closure recorded; separate G3 activation packet not started`;
  packet-`62`'s strict-unavailable workspace-authority carrier is closed by
  report `80`. Review `111` returned the first A4 fan-in `110`; actual
  pre-execution interruption and composition-issued identity evidence passed
  review `112`, and corrected fan-in `113` closed A4. Gateway mapping and
  rollback then passed through the preserved `117`/`119`/`120`/`122` RETURN
  chain, ownership-correct Option C correction review `123`, and replacement
  G2 fan-in `124`. The next allowed work may materialize and review a separate
  G3 activation packet; it may not mutate runtime configuration, activate a
  relaxation, or add positive authority/public surface before that packet is
  accepted. Any positive provenance/source or capability activation requires
  its own explicit decision
- Default implementation authorization: Track A gate rebootstrap core only
- Default P1-P4 selection state: `not_selected`
- Current public surface impact: `approved additive TypeScript contracts only`;
  owner posture/session carriers and optional execution-local `AbortSignal` are
  implemented, while Socket/CLI payloads and export-map topology are unchanged
- Eventual public surface impact: 명시적인 `public_contract_gate`가 선택된
  slice에서만 결정

### Active Execution Record

| Gate or phase    | Status         | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G0 inventory     | `passed`       | `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/80-fan-in-report.md`                                                                                                                                                                                                                                                                                                                                                                                                             |
| G0B source slice | `passed`       | `tmp/harness/gate-policy-rebootstrap/20260727-g0b-developer-ready/{10-implementation-report.md,90-validation-report.md}`                                                                                                                                                                                                                                                                                                                                                                   |
| Formal G0B gate  | `conditional`  | source-managed strict/default command is proven; post-G3 scoped `development_open` start and rollback evidence remains                                                                                                                                                                                                                                                                                                                                                                     |
| Phase 1 / G1     | `passed`       | `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/{90-phase1-validation-report.md,91-phase1-scope-language-correction.md}`                                                                                                                                                                                                                                                                                                                                                         |
| Phase 2 / G2     | `passed`       | Conversation strict parity `94`; Agent Runtime strict parity `96`; workspace strict-unavailable fan-in `80`; A4 closure `109`/`112`/`113`/`114`; Gateway readiness `115`/`116`; preserved RETURN chain `117`/`119`/`120`/`122`; bounded correction `118`; Option C audit `121`; independent correction PASS `123` (`5e61f5ece340c351679ef98c1ccbc2eb598ebda2584a6d12d4eb6bc8f1903606`); replacement fan-in PASS `124` (`94d1661792a1ff5a7c88724072b9b85fec69c8a79634ae740326aa2d4d00b793`) |
| Phase 3 / G3     | `not_started`  | actual activation is blocked until a separate local/test activation packet defines and passes owner, scope, expiry, rollback, scenario, production-misuse rejection, and A1-A4 hard-floor validation                                                                                                                                                                                                                                                                                       |
| Track B P1-P4    | `not_selected` | support-lane or G2 availability explicitly does not select or authorize a product feature                                                                                                                                                                                                                                                                                                                                                                                                  |

G1의 explicit mode-aware 결과는
`support_lane_effectively_open_feature_not_selected`를 사용한다. Legacy
no-mode 결과와 `productCodeAllowed` 계산은 호환성을 위해 유지하지만,
support result는 제품 기능 선택, runtime grant 또는 dispatch 권한이 아니다.
Track B는 계속 G3.5의 명시적인 campaign capability 또는 named feature
selection을 요구한다.

G0B의 `passed`는 source-managed Chat Gateway 개발 경로만 뜻한다. 반복
developer-ready smoke, 운영환경 fail-closed guard, 실제 Socket.IO protocol,
request-ref continuity, 성공/실패 cleanup은 증명되었지만 이것이 scoped
`development_open` 활성화, runtime grant, G2 public contract 승인 또는 제품
기능 선택을 대신하지 않는다. 정식 G0B는 이후 승인된 G2/G3 범위에서 같은
명령으로 start와 rollback을 증명할 때만 닫힌다.

A2 secret-result admission은 실제 설치된 OpenAI SDK event compatibility,
adversarial material, value-free evidence, 전체 Agent Runtime/인접 Gateway,
fitness를 포함한 독립 재검증에서 통과했다. 이 결과는 hard safety floor를
강화할 뿐 provider-native tool, MCP, shell, network, grant 또는
`development_open`을 활성화하지 않는다. A1/A3도 별도 검증으로 통과했지만
G2는 A4 closure 뒤 Gateway owner-posture mapping, rollback, Option C
non-recomputation boundary와 replacement safety fan-in까지 통과해 report `124`에서
`passed`가 됐다. 이 판정은 G3 activation이나 capability grant가 아니다.

A1 strict host admission은 최초 독립 검증과 proxy security audit의
`FAIL/RETURN` 결함을 bounded correction으로 보정했다. 일반 HTTP client abort
이후 paired outbound socket이 idle timeout까지 남는 마지막 수명주기 결함도
별도 correction으로 닫았다. 최종 독립 검증은 focused `46`, report-30 matrix
`160`, 전체 Agent Runtime `953` tests와 인접 Gateway, typecheck/build/lint,
fitness, 반복 loopback probe를 통과했다
(`33-a1-bounded-correction-report.md`,
`34-a1-proxy-correction-security-audit.md`,
`35-a1-http-abort-coupling-correction-report.md`,
`94-a1-correction-final-revalidation-report.md`,
`95-a1-http-abort-final-revalidation-report.md`). A1은 `passed`지만 이것이
A3나 A4, scoped `development_open`, Track B 기능을 활성화한 것은 아니다.

A3 strict empty provider/MCP allowlist 구현을 시작한 결과, 최초 readiness packet의
owner set만으로는 A1과 안전하게 결합할 수 없다는 범위 결함이 확인됐다. 직접
`execFile(executable, ["--version"])`을 사용하면 최종 A1 admission을 우회하고,
필수 Claude/Ollama disable flags는 당시 A1 closed argv grammar에서 거부됐다.
따라서 tentative A3 product edits는 모두 되돌렸고 `41-a3-provider-host-implementation-report.md`
한 건만 evidence로 남겼다. 이 결함은 다음 세 파일만 직렬로 확장해 보정했다.

- `domain/tooling/runtime-host-invocation-policy.ts`
- `application/runtime-host-invocation-admission.ts`
- `test/runtime-host-invocation-admission.test.ts`

이 prerequisite는 admitted `NodeCliCommandRunner`를 통해서만 exact
Claude/Ollama version probe를 실행할 수 있게 하고, A3가 뒤이어 방출할 strict
disable argv만 허용한다. 구현 보고서 `36`과 독립 재검증 `97`은 focused
`60`, report-30 matrix `174`, 전체 Agent Runtime `967` tests, 인접 Gateway,
typecheck/build/lint, fitness, fake-spawn zero-host 행렬을 모두 통과했다.
이후 A3는 이 승인된 문법 위에서만 재개됐고, legacy Claude/Ollama 호출은
permissive fallback 대신 fail-closed로 유지됐다. 이 prerequisite도 provider,
MCP, `development_open` 또는 제품 기능을 활성화하지 않았다.

A3 internal empty-allowlist slice는 report `42`에서 focused `7` files,
`64` tests와 typecheck를 통과했지만 최초에는 `DEFER_RETURN`했다. 병렬
read-only invocation-edge review가 report-40 최초 owner set 밖의 다음 직접
SDK Agent registration bypass를 확인했기 때문이다.

- `adapters/outbound/framework/openai-agents/agent-factory.ts`
- `adapters/outbound/framework/strands/agent-factory.ts`

두 factory와 `test/workflow-declaration-runners.test.ts`, 그리고 temporary
fail-closed interval의 legacy argv assertion만 직렬 보정한 report `43`은
직접 생성, clone, reconstruction 경로를 모두 닫았다. compile-workflow,
public contract, Gateway, dependency, A1 policy/runner, A2 또는 A4는 확장하지
않았다.

이 bounded closure는 report `43`에서 focused `4` files / `82` tests,
report-40 `7` files / `64` tests, 전체 Agent Runtime `100` files /
`980` tests, 인접 Gateway, typecheck/build/lint, fitness를 통과했다.
report `98` 독립 검증은 이 모든 회귀 결과를 다시 통과했지만 hostile
readiness decision/accessor/empty-array proxy `8/8` case에서 고정
`ProviderHostEnforcementError` 대신 hostile exception이 빠져나가는 high
finding을 확인해 `RETURN`했다. 보정 범위는 정확히 다음 둘로 제한했다.

- `application/model-execution/provider-host-enforcement.ts`
- `test/provider-host-enforcement.test.ts`

결정과 allowlist의 모든 필드를 own-data descriptor로 한 containment
boundary 안에서 snapshot하고, malformed material은 value-free
`provider_host_material_malformed`로 치환했다. report `44` 구현과 report
`99` 독립 재검증은 원래 hostile `8`건과 추가 malformed `18`건을 모두 고정
`ProviderHostEnforcementError`로 봉쇄했다. hostile getter 호출, marker 유출,
value-bearing exception 유출은 모두 `0`이었다. focused `17`, A3/A1 matrix
`149`, 전체 Agent Runtime `100` files / `992` tests, 인접 Gateway,
typecheck/build/lint, fitness와 scope scan이 통과했다.

따라서 report `98`의 high finding은 닫혔고 A3는 `passed`다. 이 통과는 strict
empty provider/MCP allowlist와 fail-closed readiness만 증명한다. provider,
MCP, tool, grant, `development_open`, Track B 또는 P1-P4 capability를
활성화하지 않는다. 이후 Gateway mapping/rollback과 replacement safety fan-in
`124`가 G2를 통과시켰지만 이 nonactivation 경계는 그대로 유지된다.

이 표의 `tmp/harness/**` evidence는 run-local 실행 증거다. 문서가 이를 참조한다고
해서 generated evidence를 source history로 승격하거나 제품 권한으로 해석하지
않는다.

### Fast-Development Policy Flexibility Check

현재 확인 결과는 `support policy flexible = yes`,
`fast-development policy design = viable`,
`end-to-end runtime activation = not yet`로 구분한다.

- Harness support layer는 `development_open`, `shadow`, `warn`, `enforced`를
  명시적으로 선택할 수 있고, argument가 없으면 기존 `enforced` 동작을
  유지한다.
- local/test `development_open`은 evidence state와
  `evaluatedPromotionDecisions`를 보존하면서 candidate에 허용된 개발 결정을
  `effectivePromotionDecisions`에 반영하고 `wouldBlock=true`를 기록한다.
- production 또는 environment가 없는 `development_open`, unknown mode와
  unknown environment는 fail-closed 한다.
- focused support validation은 priority policy, next-action report, promotion
  intake의 `113` tests를 통과했다. 수동 mode matrix에서도
  `enforced`는 evaluated/effective 결정을 동일하게 유지했고,
  local `development_open`은 원래 판단을 보존한 채 feature slice를 열었으며,
  production open은 configuration error로 거부됐다.
- A1 path/shell/network/lifecycle, A2 secret/result admission, A3 strict empty
  provider/MCP readiness는 모두 독립 재검증을 통과했다. 그러므로 빠른 개발
  모드가 이 hard-safety floor를 제거하거나 우회해야 할 기술적 이유는 없다.
- 이 통과는 Harness가 제품 runtime 권한을 만든다는 뜻이 아니다. Conversation과
  Agent Runtime owner contract, strict-unavailable write authority, A4
  execution-time compatibility, Chat Gateway의 scoped campaign mapping,
  private original/effective evidence와 rollback은 연결됐고 replacement fan-in
  `124`에서 G2를 통과했다. 그러나 실제 기능 개발을 위한 end-to-end
  `development_open`은 아직 활성화되지 않았다. 별도 G3 activation packet이
  local/test campaign, owner, scope, expiry, rollback command, scenario,
  production misuse rejection과 A1-A4 hard floor를 정의하고 통과한 뒤에만
  활성화할 수 있다.
- 현재 환경의 Agent Runtime aggregate는 `100` files에서 `1001` tests가
  통과했지만 loopback `listen EPERM 127.0.0.1` 계열 `13` failures가 남아
  non-green이다. strict-default developer-ready smoke도 listener allocation에서
  같은 `EPERM`으로 중단되어 health/CLI/Socket assertion을 실행하지 못했다.
  listener-free focused/rollback/public-boundary 증거는 통과했지만 이 두 결과를
  aggregate 또는 smoke PASS로 대체하지 않는다.
- 빠른 개발의 최종 조절 축은 campaign의 environment, module, capability,
  path prefix, worker/retry/cost budget, expiry, external action, public contract
  범위다. 낮은 우선순위 설정은 상위 hard-safety 또는 명시적 사용자 거부를
  넓힐 수 없다.
- 실사용 시에는 개발자가 campaign 단위로 모드와 범위를 바꿀 수 있지만,
  설정 생략·만료·scope miss·unknown value·production 환경은 모두
  `enforced`로 수렴한다. 즉 개발 속도를 위한 유연성은 opt-in이고, 안전성은
  기본값과 fail-closed fallback으로 유지한다.

### Approved Public-Contract Decision Boundary

빠른 개발 모드를 실제 Conversation -> Agent Runtime -> Chat Gateway 호출
경로에 연결하려면 기존 owner surface 두 곳에 additive TypeScript contract가
필요하다. 새 package subpath, 새 named export, public socket payload 변경은
필요하지 않지만, 기존 소비자가 보는 타입이 확장되므로 명시적 승인 없이는
구현하지 않는다.

정확한 승인 단위는
`tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/90-public-contract-decision-request.md`에
materialize했다. 최초 독립 검토 `91`이 A4 public carrier signature, 현재
Gateway pre-create/pre-stream carrier path, final-edge taxonomy 누락을
`RETURN`했고, report `90`만 보정했다. 최종 독립 검토
`92-public-contract-decision-final-review.md`는 누락이 닫혔고 hidden scope 없이
사용자가 `yes` 또는 `no`를 결정할 수 있다고 `PASS`했다. 이 PASS는 사용자
승인, 구현 권한, G2 통과 또는 capability activation이 아니다.

사용자의 명시적 `yes`는
`93-public-contract-decision-record.md`에 packet `90`과 review `92`의 SHA-256을
함께 기록했다. 이 결정은 아래 additive owner contract와 strict-only A4
구현만 승인했다. 이 record 자체는 `development_open`, G2/G3 판정, Track B/P1-P4,
provider/MCP/tool, grant 또는 public socket activation을 승인하지 않았다.
이후 G2 PASS도 그 제한을 넓히지 않는다.

1. Conversation owner surface
   - 기존 `instructionRoutingUseCases(...)` composition input에 optional
     `ConversationRouteGovernancePosture`를 추가한다.
   - 별도 `governedRouteInstructionRequest` 결과는 owner가 만든 complete
     evaluated/effective route decision과 `wouldBlock` evidence를 반환한다.
   - omitted posture는 현재 strict 결과와 호환된다.
   - 첫 slice에서 완화 가능한 것은 access가 증명된 ordinary
     `workspace_edit_plan` approval뿐이다. explicit user denial, missing
     path/context/access, high risk, agent configuration, review/recovery,
     `allowed=false`는 계속 hard block이다.
2. Agent Runtime owner surface
   - 기존 `PrepareRuntimeExecution` input/result에 optional input과
     owner-computed result인 `runtimeAccess`를 추가한다.
   - result는 posture, evaluations, effective tool policy, effective sandbox,
     effective blocking guardrail을 하나의 immutable owner snapshot으로
     반환한다.
   - 첫 contract slice의 development relaxation allowlist는 비어 있다.
     따라서 strict-parity trace만 추가하고 tool, shell, network, provider,
     MCP 또는 grant를 열지 않는다.
3. A4 final-edge compatibility
   - prepared configuration과 approval settlement의 identity/version을
     보존하고 driver 생성, local tool host, SDK tool, MCP connect 등 모든
     grant-backed final edge가 같은 owner authorization을 소비해야 한다.
   - missing, malformed, stale, mismatched, open, revoked 또는 expired
     approval은 모두 실행 전에 차단한다. Gateway와 Harness는 approval을
     만들거나 추론하지 않는다.
4. Gateway mapping
   - Chat Gateway는 local/test campaign configuration과 scope/expiry를
     검증해 owner posture로 매핑하고, owner result를 수정 없이 전달하며,
     original/effective evidence는 private record에만 남긴다.
   - 기존 CLI/Socket.IO label과 payload는 유지한다. public socket evidence는
     별도 gate 없이는 추가하지 않는다.
5. Write-access authority
   - workspace path 존재를 write authority로 취급하지 않는다.
   - deterministic/structured routing이 공유하는 authority-grade
     `WorkspaceWriteAccessEvidence` resolver를 두고, 증거가 없으면
     `hasWriteAccess=false`로 fail-closed 한다.

이 승인 단위는 Track A owner-contract와 hard-safety 연결만 포함한다. Track B,
P1-P4, A2A 실 실행, 외부 credential/provider/MCP 접근, public socket 변경은
계속 `not_selected`다.

## Execution Scope Lock

이 로드맵은 의존 관계가 있는 세 track을 설명하지만, 세 track을 동시에
구현하도록 허가하지 않는다.

### Track A. Gate Rebootstrap Core

현재 계획이 기본으로 허가하는 범위다.

- harness evidence state와 enforcement mode 분리
- `conversation`과 `agent-runtime`의 owner-owned runtime posture
- `chat-gateway`의 process configuration mapping과 internal evidence projection
- local/scoped `development_open`
- strict default, hard safety floor, rollback, `wouldBlock` 보존
- Chat Gateway Developer-Ready baseline

Track A 내부에서는 승인된 development campaign envelope를 벗어나지 않는
bounded slice를 coordinator가 별도 사용자 승인 없이 선택하고 실행할 수 있다.

### Track B. Optional P1-P4 Feature Backlog

P1-P4는 기본적으로 `not_selected`인 기능 후보다. Gate inventory, reviewer
finding, fan-in 다수결, gate가 열렸다는 사실만으로 제품 기능을 선택하거나
구현할 수 없다.

- 사용자가 campaign capability 또는 named feature slice를 명시적으로 선택해야
  한다.
- 선택된 capability와 allowed path 안에서만 bounded slice를 만들 수 있다.
- 선택되지 않은 P1-P4 후보는 dispatch, product edit, public contract proposal의
  근거가 될 수 없다.
- 한 campaign에서 여러 slice를 자율 실행할 수 있지만 campaign capability를
  넓히는 경우 G3.5를 다시 통과한다.

### Track C. Policy Reintroduction

Track C는 Track B에서 실제로 선택되어 real-use evidence를 만든 기능만
대상으로 한다. 새 정책 후보, replay, shadow, warn, approval, canary block,
enforced rollout은 이 계획의 목표에 포함되지만 구체적인 hard gate 구현은
evidence와 owner acceptance가 생긴 뒤 별도 activation packet으로 연다.

### Default Exclusions

다음 작업은 별도 사용자 선택이나 model-change gate가 없으면 범위 밖이다.

- public socket event, payload, package export 변경
- 새로운 persistence root 또는 distributed A2A runtime 도입
- 실제 외부 provider, MCP, network, credential 권한 확대
- root workspace, TypeScript, Turbo, CI, deploy topology 변경
- UI 재설계와 unrelated domain/refactor 작업
- historical plan 문서 전체 정리 또는 link 일괄 수정
- repository-wide strict/hard fitness rule 추가

## Source Documents And Skills

### Common loop architecture

- [Loop Architecture](../../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)
- [Pre-Route Workflow Resolution](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Agent Composition Governance](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [Execution Provenance Governance](../../../artifacts/loop-architecture/core/execution-provenance-governance.md)
- [Source Control Governance](../../../artifacts/loop-architecture/core/source-control-governance.md)
- [Branch Operation Governance](../../../artifacts/loop-architecture/core/branch-operation-governance.md)
- [Loop Lifecycle](../../../artifacts/loop-architecture/lifecycle/loop-lifecycle.md)
- [Governance Fitness Management](../../../artifacts/loop-architecture/core/governance-fitness-management.md)
- [Loop Phase Workflow Candidate](../../../artifacts/loop-architecture/package/loop-phase-workflow-candidate.md)
- [Loop Plan Generation](../../../artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md)
- [Governance RACI](../../../governance/process/governance-raci.md)
- [Governance Waiver Register](../../../governance/process/governance-waiver-register.md)

### Harness context

- [Harness Engineering Governance Structure](../../../artifacts/loop-architecture/components/harness-engineering/harness-engineering-governance-structure.md)
- [Harness Phase Contract Governance Structure](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/harness-phase-contract-governance-structure.md)
- [Phase Lifecycle Transition Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-lifecycle-transition-vocabulary.json)
- [Phase Interruption Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-interruption-vocabulary.json)
- [Phase Lifecycle Rollback Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-lifecycle-rollback-vocabulary.json)
- [Harness Loop Phase Module Feature Addition Plan](../harness/harness-loop-phase-module-feature-addition-plan.md)
- [Harness Loop Phase Module Current State](../harness/harness-loop-phase-module-current-state.md)
- [Harness Promotion Evidence Intake Slice](../harness/harness-promotion-evidence-intake-slice.md)
- [Harness Feature Development Remediation](../harness/harness-feature-development-remediation.md)

### Current source anchors

- `artifacts/loop-architecture/package/harness-engineering/scripts/harness_priority_gate_policy.py`
- `artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py`
- `artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py`
- `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
- `apps/components/core-domain/agent-runtime/domain/runtime-session/chat-runtime-policy.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-policy-hooks.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-interruption-projection.ts`

## Current Pressure

현재 harness next-action report는 P1-P4 중 어느 후보도
`open_module_feature_slice`를 허용하지 않으므로
`decisionGateSummary.productCodeAllowed=false`를 생성한다.

| Priority | Candidate                               | Current evidence state         | Current restriction                                     |
| -------- | --------------------------------------- | ------------------------------ | ------------------------------------------------------- |
| P1       | `runtime_phase_requirement_consumption` | `evidence_gated`               | 직접 runtime consumption과 driver behavior가 닫혀 있다. |
| P2       | `artifact_component_promotion`          | `evidence_gated`               | 새로운 artifact runtime behavior가 닫혀 있다.           |
| P3       | `downstream_websocket_parity`           | `patch_evidence_required`      | 새 drift evidence 없이 product patch를 열 수 없다.      |
| P4       | `a2a_runtime_behavior`                  | `lifecycle_hardening_required` | stronger runtime/A2A behavior가 닫혀 있다.              |

현재 구조에는 다음 문제가 있다.

1. `gateStatus`가 증거 준비 상태와 실제 enforcement 판단을 함께 표현한다.
2. 개발을 빠르게 진행하기 위해 상태를 `ready_for_intake`로 바꾸면 과거의
   증거 부족 사실을 잃는다.
3. 런타임 정책을 제거하면 어떤 규칙이 차단했을지 관측할 수 없다.
4. harness support tool은 report-only owner인데, 이를 runtime policy owner로
   확장하면 module boundary를 침범한다.
5. 모든 게이트를 동시에 제거하면 public contract, filesystem, secret,
   irreversible external action까지 의도치 않게 넓어질 수 있다.
6. 기능 개발 이후 정책을 재도입할 때 사용할 replay evidence와 migration
   경로가 아직 하나의 contract로 정리되어 있지 않다.
7. Plan 작성 시점의 review에서는 clean checkout에서 next-action report가
   참조하는 transient safe-defer draft가 재현되지 않는 경우와 역사/참고 문서의
   link drift가 발견되었다. Active evidence와 historical reference를 분리하지
   않으면 새 strict gate가 정상 작업을 잘못 막을 수 있다.

## Target State

목표 상태는 gate evidence와 enforcement를 직교하는 두 축으로 관리한다.

```text
Gate evidence state
  evidence_gated
  patch_evidence_required
  patch_owned_drift_ready
  lifecycle_hardening_required
  projection_ready
  ready_for_intake

Gate enforcement mode
  development_open
  shadow
  warn
  enforced

Effective decision
  allow
  allow_with_warning
  require_approval
  block
```

한 번의 gate evaluation은 최소한 다음 evidence를 남긴다.

```ts
interface GateEvaluation {
  readonly gateId: string;
  readonly ownerModule: string;
  readonly evidenceState: string;
  readonly enforcementMode: string;
  readonly evaluatedDecision: 'allow' | 'warn' | 'require_approval' | 'block';
  readonly effectiveDecision: 'allow' | 'allow_with_warning' | 'require_approval' | 'block';
  readonly wouldBlock: boolean;
  readonly ruleIds: readonly string[];
  readonly reason?: string;
  readonly remediation?: string;
  readonly scopeRefs: readonly string[];
  readonly observedAt: number;
}
```

이 shape는 공용 neutral type warehouse를 만들라는 뜻이 아니다.

- harness support script는 Python report schema를 소유한다.
- `conversation`은 route governance posture와 route decision language를 소유한다.
- `agent-runtime`은 runtime tool, hook, sandbox, artifact, A2A policy language를
  소유한다.
- `chat-gateway`는 process configuration을 각 owner contract에 매핑하고
  prompt-run evidence를 투영한다.
- 모듈 간 재사용 contract가 필요하면 owner package의 명시적인 public
  subpath를 통해 노출하고 gateway deep import를 금지한다.

## Gate Profile Contract

### `development_open`

- 개발 승격 gate는 feature, patch, hardening packet을 모두 열 수 있다.
- 런타임 정책은 계속 평가하되 기본적으로 실행을 중단하지 않는다.
- 원래 차단 판단은 `wouldBlock=true`로 기록한다.
- synthetic development approval은 actor, reason, profile, timestamp를
  evidence로 남긴다.
- 프로파일은 명시적으로 선택해야 하며 기본값이 되어서는 안 된다.
- production process에서는 선택할 수 없어야 한다.

### `shadow`

- 실행은 계속한다.
- 실제 정책의 `evaluatedDecision`과 예상 차단 영향을 기록한다.
- synthetic approval을 새로 만들지 않는다.
- replay와 false-positive 분석을 위한 운영 프로파일이다.

### `warn`

- 실행은 계속할 수 있지만 사용자 또는 operator에게 정책 경고와 remediation을
  노출한다.
- 고위험 정책은 `require_approval`로 승격할 수 있다.
- warning acknowledgement와 continuation evidence를 남긴다.

### `enforced`

- 승인, 차단, downgrade, sandbox, runtime lifecycle 결정을 실제 적용한다.
- 알려지지 않은 profile, 잘못된 configuration, stale policy version은
  fail-closed 한다.
- hard gate는 lifecycle hardening의 promotion criteria를 통과한 규칙만
  포함한다.

## Non-Responsibilities And Hard Safety Floor

이 계획은 다음 경계를 일반적인 `development_open`으로 제거하지 않는다.

- 사용자가 현재 요청에서 명시적으로 거부한 write 또는 external action
- approved workspace root 밖의 filesystem 접근
- secret 노출과 prompt-injection 결과 검증
- 인증되지 않은 provider, MCP, external tool
- 복구 불가능한 삭제, 배포, 결제, 외부 메시지 전송
- 무제한 worker, revision, token, cost, retry, recursion
- public socket payload 또는 event name의 묵시적 변경
- route meaning을 `chat-gateway`에서 재계산하는 행위
- runtime tool/hook/grant 결정을 harness Python support script가 소유하는 행위

이 경계까지 실험해야 하는 경우 별도의 `unsafe_lab_open` proposal을 작성한다.
그 환경은 실제 자격증명, production network, 사용자 데이터가 없는 isolated
workspace여야 하며 이 계획의 기본 프로파일에 포함하지 않는다.

## Module Responsibility Contract

| Owner                                          | Owns                                                                                                                                | Must not own                                                      |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `harness-phase-contract / harness-engineering` | Evidence state, support-lane enforcement simulation, next-action report, intake validation, replay/report helpers                   | Product runtime decisions, tool execution, hidden runtime policy  |
| `conversation`                                 | Route meaning, action authority, write denial, approval expectation, route governance outcome                                       | Runtime package construction, concrete tools, gateway publication |
| `agent-runtime`                                | Tool policy, filesystem sandbox, policy hooks, capability/grant decisions, artifact preparation, A2A lifecycle and driver policy    | Conversation route meaning, socket payload ownership              |
| `chat-gateway`                                 | CLI/socket/RSC ingress, process configuration mapping, prompt-run orchestration, internal interruption and gate evidence projection | Recalculating conversation policy, inventing runtime grants       |
| `e2e`                                          | Cross-module scenario, parity, replay, real-provider and failure-recovery evidence                                                  | Product policy decisions                                          |
| `governance`                                   | Stable architecture fitness and promoted policy-shape checks                                                                        | One-run evidence state or feature direction                       |

## Configuration Resolution

Runtime profile은 domain에서 `process.env`를 읽지 않는다.

```text
process/config input
  -> chat-gateway composition adapter
  -> conversation-owned route posture
  -> agent-runtime-owned runtime posture
  -> prompt-run internal evidence projection
```

초기 configuration contract:

- `COLLAB_GATE_ENFORCEMENT_MODE=development_open|shadow|warn|enforced`
- unset default: `enforced`
- unknown value: startup failure
- `development_open` with production environment: startup failure
- optional scope:
  - team
  - project
  - workspace
  - session
  - scenario
- precedence:
  - hard safety invariant
  - organization/team policy
  - project policy
  - user/session preference
  - request-specific grant
- lower-precedence input은 상위 정책을 넓힐 수 없다.

Harness Python commands는 hidden environment default 대신 명시적인
`--enforcement-mode` argument를 우선한다. argument가 없으면 현재 strict/report
동작을 유지한다.

## Development Campaign Envelope

빠른 개발은 작업마다 승인을 반복하는 방식이 아니라, 한 번 승인된 campaign
범위 안에서 coordinator와 worker가 자율적으로 bounded slice를 실행하는 방식으로
지원한다.

```ts
interface DevelopmentCampaignEnvelope {
  readonly campaignId: string;
  readonly enforcementMode: 'development_open';
  readonly environment: 'local' | 'test';
  readonly activationScopes: readonly string[];
  readonly allowedModules: readonly string[];
  readonly allowedCapabilities: readonly string[];
  readonly deniedCapabilities: readonly string[];
  readonly allowedPathPrefixes: readonly string[];
  readonly externalActions: 'deny' | 'approval_required';
  readonly publicContractChanges: 'deny' | 'approval_required';
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly tokenOrCostBudget?: number;
  readonly owner: string;
  readonly reason: string;
  readonly expiresAt: string;
  readonly rollbackPath: string;
}
```

Campaign rules:

- 기본 campaign은 Track A capability만 허용한다.
- campaign 안의 module, capability, path, budget 범위에서는 coordinator가 새
  bounded slice를 선택하고 최대 worker budget 안에서 병렬 실행할 수 있다.
- path가 같거나 semantic owner가 같은 slice는 직렬화한다.
- scope, capability, external action, public contract, budget을 넓히는 변경은
  G3.5를 다시 통과한다.
- expiry 후 profile은 `enforced`로 돌아가고 continuation은 새 campaign 또는
  명시적 갱신을 요구한다.
- unknown, missing, stale campaign은 fail-closed 한다.
- campaign authorization은 사용자 거부, hard safety floor, owner module
  boundary를 override하지 않는다.

초기 Track A campaign은 다음 의도를 갖는다.

```yaml
campaignId: chat-gateway-gate-rebootstrap-core
enforcementMode: development_open
environment: local
allowedModules:
  - harness-engineering
  - conversation
  - agent-runtime
  - chat-gateway
allowedCapabilities:
  - gate-evidence-enforcement-decoupling
  - route-runtime-posture
  - gateway-configuration-mapping
  - internal-would-block-projection
  - developer-ready-smoke
deniedCapabilities:
  - public-contract-change
  - distributed-a2a
  - external-deploy
  - destructive-external-action
externalActions: deny
publicContractChanges: deny
workerBudget: 3
retryBudget: 2
```

## Governance Strength Lifecycle

Runtime enforcement profile과 governance rule strength는 서로 다른 개념이다.

```text
Runtime enforcement profile
  development_open -> shadow -> warn -> require_approval -> block

Governance fitness rule strength
  Proposed -> Report-only -> Warning -> Strict -> Hard gate -> Retired
```

- Runtime profile은 한 gate evaluation이 실행을 막을지 결정한다.
- Governance strength는 문서, package, merge, release, rollout 과정에서 해당
  규칙 위반을 얼마나 강하게 다룰지 결정한다.
- `development_open`을 구현했다는 이유만으로 governance check를 `Strict` 또는
  `Hard gate`로 승격하지 않는다.
- `enforced` runtime profile을 구현했다는 이유만으로 repository release gate를
  만들지 않는다.

각 rule strength promotion은 stable rule id, named owner, bounded scope,
current evidence, known false-positive behavior, deterministic validation,
migration, rollback 또는 waiver, module owner consultation, project owner
acceptance를 요구한다.

Waiver는 silent pass가 아니다. Active waiver는 rule id, owner, reason, risk,
expiry, next action, evidence, approval을 기록하고 expiry 후 재승인 또는 실패로
전환한다.

## Governance Accountability

| Activity                                  | Responsible               | Accountable                | Consulted                                   | Informed      |
| ----------------------------------------- | ------------------------- | -------------------------- | ------------------------------------------- | ------------- |
| Gate inventory와 report-only rule         | Slice implementer         | Harness/governance steward | Affected module owners                      | Project owner |
| Runtime posture contract                  | Owning module implementer | Owning module owner        | Gateway composition owner, quality reviewer | Project owner |
| Rule을 Warning으로 승격                   | Governance steward        | Project owner              | Affected owners                             | Contributors  |
| Rule을 Strict/Hard gate로 승격            | Governance steward        | Project owner              | All affected module/runtime owners          | Contributors  |
| Waiver 승인                               | Waiver owner              | Project owner              | Governance steward, affected owner          | Contributors  |
| Public contract 또는 lifecycle model 변경 | Selected proposal owner   | Project owner              | Conversation, runtime, gateway owners       | Contributors  |

이 저장소에서 project owner이자 최종 promotion/waiver approver는 사용자다.

## Agent Workflow Architecture

### Workflow Boundary

이 agent workflow의 경계는 다음과 같다.

```text
gate inventory
  -> support gate decoupling
  -> module-owned runtime posture
  -> development-open feature tracks
  -> real-use validation
  -> policy synthesis
  -> shadow/warn/enforced rollout
```

Agent는 evidence와 bounded artifact를 만든다. Agent output 자체는 runtime
permission, public contract approval, tool grant, lifecycle hardening 승인이 아니다.

### Phase Candidate Extraction

| Phase candidate             | Evidence signal                          | Boundary                                               | Required output                             |
| --------------------------- | ---------------------------------------- | ------------------------------------------------------ | ------------------------------------------- |
| Baseline and gate inventory | Independent review across modules        | Read-only source and test evidence                     | Shared gate inventory packet                |
| Support gate decoupling     | Ordered evidence handoff                 | Harness Python support lane                            | Support policy slice and focused tests      |
| Runtime posture contracts   | Capability-specific branching            | `conversation`, `agent-runtime`, `chat-gateway` owners | One finding/implementation packet per owner |
| Feature development         | Independent bounded feature tracks       | P1-P4 candidate owners                                 | One accepted feature slice per branch       |
| Real-use validation         | Produce, validate, revise                | E2E and runtime evidence                               | Scenario evidence and quality report        |
| Policy synthesis            | Independent policy review plus synthesis | Module owners and governance                           | Policy proposal and replay report           |
| Enforcement rollout         | Ordered state transition                 | Composition, runtime owners, operations                | Shadow/warn/enforced evidence               |

### Pattern Selection

| Phase                     | Primary pattern       | Nested pattern        | Reason                                                                                   |
| ------------------------- | --------------------- | --------------------- | ---------------------------------------------------------------------------------------- |
| Baseline                  | `fan_out_fan_in`      | `expert_pool`         | 서로 다른 owner의 gate를 독립적으로 조사하고 하나의 inventory로 합성한다.                |
| Support gate decoupling   | `generator_validator` | `pipeline`            | Python schema와 report를 생성하고 기존 strict behavior와 open mode를 독립 검증한다.      |
| Runtime posture contracts | `expert_pool`         | `pipeline`            | owner별 domain contract는 분리하되 gateway composition은 owner contract 이후 진행한다.   |
| P1-P4 development         | `supervisor`          | `fan_out_fan_in`      | 독립 slice를 제한된 worker로 병렬 실행하고 coordinator가 dependency와 fan-in을 관리한다. |
| Real-use validation       | `generator_validator` | `pipeline`            | scenario 실행, evidence 검증, 수정 또는 stop을 반복한다.                                 |
| New policy design         | `fan_out_fan_in`      | `expert_pool`         | runtime, security, compatibility, operations 관점을 독립 검토한다.                       |
| Enforcement rollout       | `pipeline`            | `generator_validator` | `shadow -> warn -> approval -> block` 순서를 건너뛸 수 없다.                             |

### Execution Mode

기본 execution mode는 `orca_orchestration`이다.

- coordinator가 task DAG, dependencies, dispatch waves, decision gates를 소유한다.
- 독립 worker는 같은 worktree에서 review-only로 시작할 수 있다.
- 구현 worker는 한 file owner와 bounded write scope를 가져야 한다.
- long-running 또는 충돌 가능한 implementation slice는 별도 worktree를 사용한다.
- Orca runtime을 사용할 수 없는 bounded read-only review만
  `codex_subagent`로 대체할 수 있다.
- 병렬 작업이 적절하지 않거나 한 파일만 변경하는 slice는
  `local_coordinator_only`로 기록한다.
- 실행 mode를 바꾸면 fan-in report에 이유와 provenance를 기록한다.

### Role Set

기존 reusable role profile을 우선한다.

| Role                             | Profile or status                                                            | Responsibility                                                            | Output contract                      |
| -------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------ |
| Context curator                  | `artifacts/agents/agent-operation/agents/context-curator.yaml`               | 각 wave가 읽을 최소 shared evidence와 제외 범위를 선택                    | `context-selection-report`           |
| Plan slicer                      | `artifacts/agents/agent-operation/agents/plan-slicer.yaml`                   | Broad roadmap를 owner, dependency, validation이 있는 bounded slice로 분해 | `slice-plan-report`                  |
| Source evidence reviewer         | `artifacts/agents/engineering/agents/source-evidence-reviewer.yaml`          | Current source, tests, config, script behavior 확인                       | `source-evidence-review-report`      |
| Migration compatibility reviewer | `artifacts/agents/engineering/agents/migration-compatibility-reviewer.yaml`  | 기존 strict behavior와 public/runtime compatibility 검토                  | `migration-compatibility-report`     |
| Quality reviewer                 | `artifacts/agents/engineering/agents/quality-reviewer.yaml`                  | Correctness, architecture, security, performance, verification 검토       | `quality-review-report`              |
| Governance fitness reviewer      | `artifacts/agents/project-structure/agents/governance-fitness-reviewer.yaml` | Report-only rule의 scope, false positive, strict promotion readiness 검토 | `governance-fitness-finding-packet`  |
| Harness policy reviewer          | Run-local role                                                               | Python support gate와 intake/report consistency 검토                      | `harness-policy-finding-packet`      |
| Conversation route reviewer      | Run-local role                                                               | Route meaning과 action authority posture 검토                             | `conversation-route-finding-packet`  |
| Runtime policy reviewer          | Run-local role                                                               | Tool, hook, sandbox, artifact, A2A posture 검토                           | `runtime-policy-finding-packet`      |
| Gateway composition reviewer     | Run-local role                                                               | Config mapping, interruption, CLI/socket projection 검토                  | `gateway-composition-finding-packet` |
| E2E validation reviewer          | Run-local role                                                               | Scenario, parity, recovery, replay evidence 검토                          | `e2e-validation-finding-packet`      |
| Synthesis owner                  | Coordinator                                                                  | Findings를 accept/reject/defer/escalate로 합성                            | `fan-in-report`                      |

Run-local role은 이 계획만으로 reusable agent YAML로 승격하지 않는다. 최소 두 번
이상 반복 사용되고 distinct output contract, stop condition, owner acceptance가
증명된 후 별도 lifecycle hardening slice에서 승격한다.

### Shared Evidence And Materialized Artifacts

각 run은 먼저 다음 경로에 shared evidence packet을 만든다.

```text
tmp/harness/gate-policy-rebootstrap/<run-id>/
  00-shared-evidence.md
  10-harness-policy-finding.md
  20-conversation-route-finding.md
  30-runtime-policy-finding.md
  40-gateway-composition-finding.md
  50-compatibility-finding.md
  60-e2e-validation-finding.md
  80-fan-in-report.md
  90-validation-report.md
```

각 finding packet은 최소한 다음을 포함한다.

```markdown
## execution_provenance

- execution_mode:
- executor:
- task_or_agent_ref:
- started_at:
- completed_at:
- files_written:
- provenance_check:

## evidence_reviewed

## accepted_findings

## rejected_or_non_applicable_findings

## unresolved_decisions

## validation_refs

## residual_risk
```

Terminal text나 `worker_done` 메시지만 존재하는 경우 role을 `completed`로
처리하지 않는다. Worker 결과가 required packet에 materialize되고 fan-in report에
포함되어야 한다.

### Dispatch Waves And DAG

```text
Wave 0: shared evidence
  G0 inventory/context packet

Wave 1A: parallel owner review, maximum 3
  H harness support review
  C conversation route review
  R agent-runtime policy review

Wave 1B: parallel boundary review, maximum 3
  W gateway composition review
  M migration/compatibility review
  V governance/evidence reproducibility review

Wave 2: fan-in and decision gate
  S synthesis -> accept/reject/defer/escalate

Wave 3: bounded implementation
  H1 support gate decoupling
  C1 conversation posture contract ┐
  R1 runtime posture contract      ├ parallel when write scopes do not overlap
  W1 gateway composition mapping   ┘ starts after C1/R1 contracts stabilize

Wave 4: feature tracks
  P1 phase requirement
  P2 artifact behavior
  P3 websocket parity
  P4 A2A lifecycle

Wave 5: validation
  V focused package checks -> cross-module E2E -> fitness

Wave 6: policy synthesis and rollout
  D policy proposal -> shadow -> warn -> approval -> enforced
```

Dependencies:

- Wave 1 depends on Wave 0.
- Wave 1A와 Wave 1B는 reviewer cap을 지키며 순서대로 실행한다. Wave 1B는 Wave
  1A의 source findings를 입력으로 사용할 수 있지만 product edits에 의존하지
  않는다.
- Wave 2 depends on all required Wave 1 packets or an explicit `deferred` row.
- Product implementation depends on Wave 2 accepted findings.
- `W1` depends on stable `C1` and `R1` composition-facing contracts.
- P1-P4 work may run in parallel only when each track has a separate owner,
  worktree or non-overlapping file set, validation scope, and rollback.
- Enforcement rollout depends on real-use evidence and an accepted policy proposal.

### Parallelism And Budget

- Maximum concurrent implementation workers: `3`
- Maximum concurrent review workers: `3`
- Maximum nested delegation depth: `1`
- Maximum generator-validator revisions per slice: `2`
- One owner per file
- One worktree per long-running implementation branch
- One synthesis owner for each fan-in
- No worker may widen its task after dispatch without coordinator approval
- P4 external invocation work uses a stricter worker cap selected by its lifecycle
  packet

### Communication Policy

- Dispatch: bounded task spec plus shared evidence path, write scope, output path,
  validation, stop condition
- Progress: heartbeat only for long-running tasks
- Blocking question: Orca `ask`/`decision_gate`
- Completion: worker-owned `worker_done` with task and dispatch provenance
- Fan-in: coordinator reads materialized packets, not terminal summaries alone
- Conflict resolution:
  1. owner module contract wins over non-owner convenience;
  2. current source/test evidence wins over historical plan text;
  3. hard safety floor wins over development speed;
  4. unresolved public/runtime model change becomes a decision gate;
  5. no quorum or ambiguous owner means `defer`, not implicit allow.

### Execution Matrix Contract

각 fan-in report는 다음 matrix를 포함한다.

| Role                         | Expected artifact                   | Execution mode   | Task or agent ref | Status                                                                                 |
| ---------------------------- | ----------------------------------- | ---------------- | ----------------- | -------------------------------------------------------------------------------------- |
| Harness policy reviewer      | `10-harness-policy-finding.md`      | selected per run | runtime ref       | `completed`, `coordinator_executed`, `declared_not_executed`, `blocked`, or `deferred` |
| Conversation route reviewer  | `20-conversation-route-finding.md`  | selected per run | runtime ref       | status                                                                                 |
| Runtime policy reviewer      | `30-runtime-policy-finding.md`      | selected per run | runtime ref       | status                                                                                 |
| Gateway composition reviewer | `40-gateway-composition-finding.md` | selected per run | runtime ref       | status                                                                                 |
| Compatibility reviewer       | `50-compatibility-finding.md`       | selected per run | runtime ref       | status                                                                                 |
| E2E validation reviewer      | `60-e2e-validation-finding.md`      | selected per run | runtime ref       | status                                                                                 |

### Improvement Targets

| Dimension            | Current problem                                                          | Workflow improvement                                                          | Measurement                                                       |
| -------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Speed                | Owner별 검토가 직렬화된다.                                               | Independent review와 owner implementation을 bounded parallel wave로 실행한다. | Serial step count, worker wait time, phase duration               |
| Quality              | 하나의 plan이 runtime, policy, compatibility 위험을 동시에 놓칠 수 있다. | Distinct reviewer contract와 generator-validator를 사용한다.                  | Accepted/rejected findings, regression count, validation coverage |
| Governance safety    | Support gate와 runtime gate가 혼동될 수 있다.                            | Owner별 packet과 fan-in veto를 둔다.                                          | Boundary findings, policy widening count, public contract stops   |
| Token use            | 모든 worker가 전체 harness plan을 반복해서 읽을 수 있다.                 | Wave 0 shared evidence와 role-specific refs를 사용한다.                       | Files reread, packet size, delegated context size                 |
| Root-cause discovery | `blocked` 결과만 남고 owner와 reason이 흐려진다.                         | `wouldBlock`, rule id, owner, remediation을 공통 evidence로 보존한다.         | Unknown owner count, unresolved reason count                      |

## Implementation Roadmap

### Phase 0. Baseline And Gate Inventory

Intent:

- 현재 개발 승격 gate와 실제 runtime 차단 지점을 하나의 report-only inventory로
  정리한다.

Work:

1. P1-P4 current status와 allowed promotion decisions를 캡처한다.
2. `conversation`, `agent-runtime`, `chat-gateway`, E2E의 모든 차단 지점을
   `gateId`, owner, input, evaluated decision, side effect, evidence sink로 분류한다.
3. development gate, runtime policy, approval, sandbox, public contract,
   lifecycle gate를 구분한다.
4. 현재 focused tests와 E2E scenario를 gate row에 연결한다.
5. next-action report가 참조하는 transient draft가 clean checkout에서 재현되는지
   확인하고, missing draft를 active blocker, historical evidence, generated
   evidence 중 하나로 분류한다.
6. link findings를 active operational path와 historical/reference path로
   분리한다.
7. 기존 `--strict` behavior, candidate ids, gate-status mapping, default
   `docs/plan/harness` path를 compatibility baseline으로 기록한다.
8. unknown owner와 관측되지 않는 차단 지점을 fan-in finding으로 남긴다.

Changed artifacts:

- `tmp/harness/gate-policy-rebootstrap/<run-id>/00-shared-evidence.md`
- owner finding packets
- `tmp/harness/gate-policy-rebootstrap/<run-id>/80-fan-in-report.md`

Stop if:

- route meaning, runtime tool policy, public payload owner가 모호하다.
- baseline test가 현재 contract를 설명하지 못한다.
- missing transient evidence를 product permission으로 해석하려 한다.
- historical/reference link drift를 active runtime blocker로 자동 승격하려 한다.
- inventory 없이 all-open 구현을 시작하려 한다.

#### Phase 0B. Chat Gateway Developer-Ready Baseline

Intent:

- gate 작업 전후에 개발자가 `chat-gateway`를 실제 진입점으로 사용할 수 있는지
  같은 command contract로 검증한다.

Required baseline:

1. lockfile 기반 dependency bootstrap 경로를 확인한다.
2. `chat-gateway` build, typecheck, focused test를 실행한다.
3. deterministic local runtime으로 server를 시작하고 `/health`를 확인한다.
4. CLI `--help`와 한 번의 deterministic prompt-run을 확인한다.
5. WebSocket connect와 한 번의 same-run request/response를 확인한다.
6. `CHAT_PORT`, sibling service URL, workspace root, runtime driver,
   provider/model 관련 필수·선택 configuration을 기록한다.
7. dependency, credential, provider, sibling service가 없을 때 product defect와
   environment limitation을 구분한다.
8. 현재 default start 명령과 Phase 3에서 검증할 scoped development-open
   start/rollback command contract를 materialize한다.

Developer-ready acceptance:

- 새 checkout에서 실행 순서를 재현할 수 있다.
- build와 deterministic prompt path가 통과한다.
- server health와 socket ingress가 통과한다.
- 기능 개발 실패가 gate, provider, dependency, sibling service 중 어느
  범주인지 확인할 수 있다.
- 현재 default start가 재현되고, Phase 3 acceptance가 default
  `enforced`/campaign-only `development_open`을 검증하도록 연결되어 있다.

Phase 0B 실패는 product feature 구현을 정당화하지 않는다. 먼저 environment
bootstrap 또는 existing defect로 분류하고 owner와 재현 명령을 남긴다.

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py \
  --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py \
  docs/plan/harness --strict
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py \
  validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py \
  validate-listed-drafts --plan-dir docs/plan/harness --format json
```

`validate-listed-drafts` 실패가 transient draft 부재 때문이면 이를 숨기지 않고
active/historical/generated classification과 재생성 경로를 fan-in report에
기록한다. Reproducibility가 해결되기 전에는 새 enforcement check를 `Strict`로
승격하지 않는다.

### Phase 1. Support Gate Evidence/Enforcement Decoupling

Intent:

- P1-P4 evidence state를 보존하면서 명시적인 개발 프로파일이 feature, patch,
  hardening work를 열 수 있게 한다.

Work:

1. `harness_priority_gate_policy.py`에 support-lane enforcement mode와 effective
   promotion decision 계산을 추가한다.
2. `harness_next_action_report.py`가 original/effective decisions,
   `wouldBlockCandidates`, enforcement mode를 출력하게 한다.
3. `harness_promotion_evidence_intake.py`가 development-open에서는 readiness
   부족을 warning으로 낮추되 owner, changed artifact, flow, scenario, impact,
   test scope, validation을 계속 요구하게 한다.
4. default invocation은 현재 strict behavior를 유지한다.
5. unknown mode, production misuse, incomplete intake는 거부한다.
6. current-state의 P1-P4 evidence state를 `ready_for_intake`로 위조하지 않는다.

Compatibility:

- 기존 command에 mode argument가 없으면 출력과 exit status를 보존한다.
- 기존 validated intake draft를 재작성하지 않는다.
- 현재 `harness-engineering` package는 계속 report-only다.

Stop if:

- support script가 product runtime permission을 직접 결정한다.
- `development_open`이 default가 된다.
- minimal implementation packet shape까지 제거하려 한다.

Validation:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 \
  artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_priority_gate_policy.py
PYTHONDONTWRITEBYTECODE=1 python3 \
  artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_next_action_report.py
PYTHONDONTWRITEBYTECODE=1 python3 \
  artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_promotion_evidence_intake.py
node governance/harness/harness-engineering-fitness.mjs
```

### Phase 2. Module-Owned Runtime Enforcement Postures

Intent:

- runtime gate를 제거하지 않고 각 owner가 `evaluatedDecision`과
  `effectiveDecision`을 분리하게 한다.

#### Phase 2A. Conversation route posture

Candidate artifacts:

- existing route governance domain policy
- new conversation-owned route governance posture value/policy
- focused route governance tests

Required behavior:

- Write denial, workspace access, agent configuration approval, high-risk
  approval을 계속 평가한다.
- `development_open`에서는 hard safety floor를 제외한 차단을 `wouldBlock`으로
  기록하고 실행을 계속할 수 있다.
- explicit user denial을 upgrade하지 않는다.
- public route contract 변경이 필요하면 별도 gate에서 멈춘다.

#### Phase 2B. Agent runtime posture

Candidate artifacts:

- runtime tool policy resolution
- runtime policy hook dispatch
- filesystem sandbox resolution
- artifact/tool grant preparation
- A2A lifecycle policy

Required behavior:

- tool/hook/sandbox validator를 제거하지 않는다.
- policy 결과와 effective result를 함께 trace한다.
- `development_open`은 isolated approved roots 안에서만 workspace edit,
  shell, provider-native tools를 허용할 수 있다.
- secret, prompt injection, workspace escape, unbounded worker/budget은 hard
  safety floor로 남긴다.

#### Phase 2C. Chat gateway composition and projection

Candidate artifacts:

- new composition provider for gate configuration
- prompt-run interruption projection
- workspace edit approval resolution
- CLI/socket evidence projection

Required behavior:

- configuration을 owner contract에 매핑한다.
- synthetic development approval을 audit evidence로 남긴다.
- internal projection에는 original/effective decision을 표시한다.
- public socket payload는 별도 public contract gate 전까지 유지한다.

Dependency:

- 2A와 2B는 별도 file owner로 병렬 실행할 수 있다.
- 2C는 2A/2B의 composition-facing contract가 안정된 뒤 실행한다.

Stop if:

- 공용 `shared/gate-contracts` 같은 neutral type warehouse가 필요해진다.
- domain이 environment variable 또는 SDK를 직접 읽는다.
- gateway가 route meaning 또는 runtime grant를 재계산한다.

Validation:

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

### Phase 3. Development-Open Activation

Intent:

- 로컬 개발과 explicit evidence run에서 모든 개발 승격 gate를 열고 runtime
  bypass를 관측 가능하게 활성화한다.

Work:

1. activation packet에 profile, scope, owner, expiry, rollback, scenario를
   기록한다.
2. `development_open`은 local/test environment와 selected workspace/scenario로
   제한한다.
3. 모든 bypass가 `wouldBlock`, original decision, rule id, reason, actor를
   기록하는지 검증한다.
4. kill switch로 즉시 `enforced`에 돌아갈 수 있게 한다.
5. default start와 production start가 계속 `enforced`인지 smoke test한다.

Activation acceptance:

- P1-P4 support candidate가 명시적인 open-mode report에서 effective
  implementation decision을 생성할 수 있다.
- runtime policy가 bypass되어도 original findings가 사라지지 않는다.
- hard safety floor 위반은 계속 차단된다.
- profile을 제거하고 재시작하면 strict baseline으로 복귀한다.

Stop if:

- production이나 unscoped process에서 open profile이 활성화된다.
- bypass evidence가 생성되지 않는다.
- rollback이 process restart 또는 configuration revert로 재현되지 않는다.

### Phase 4. Optional Selected P1-P4 Feature Development Tracks

각 track의 초기 상태는 `not_selected`다. G3.5에서 사용자가 선택한 track만
별도 responsibility packet과 branch를 가진다. 같은 branch에서 P1-P4를
한꺼번에 구현하지 않는다.

#### P1. Runtime phase requirement consumption

- planning evidence를 runtime preparation output, manifest, guardrail,
  confidence, handoff, driver diagnostic 중 선택한 하나의 target으로 연결한다.
- 선택하지 않은 runtime behavior는 열지 않는다.
- missing/conflicting requirement와 fallback을 정의한다.

#### P2. Artifact component real behavior

- skill package loading
- assistant hook lifecycle
- MCP/tool grant
- artifact version/readiness/rollback
- team/project/user overlay conflict

한 slice는 정확히 하나의 behavior target만 선택한다.

#### P3. Downstream WebSocket parity and operations

- same-run identity
- idempotency and duplicate event handling
- reconnect and replay
- ordering and backpressure
- CLI/socket/RSC compatibility

Public event 또는 payload 변경은 별도 `public_contract_gate`가 필요하다.

#### P4. A2A real execution

- model/tool/MCP/hook invocation
- worker/revision/token/cost budget
- stop/resume/rollback
- aggregation and synthesis
- raw detail and public projection
- distributed execution boundary

P4는 lifecycle owner, root, budget, stop condition, rollback, tool boundary가
없는 상태에서 실행을 열 수 없다.

Parallelization:

- 선택되지 않은 track은 worker를 dispatch하지 않는다.
- P1-P4는 owner/file/worktree가 분리될 때만 최대 3개까지 병렬 실행한다.
- P2 grant와 P4 tool invocation처럼 같은 runtime policy 파일을 만지는 track은
  직렬화한다.
- 각 완료 track은 독립 package test와 regression handoff를 제공한다.

### Phase 5. Real-Use Readiness

Intent:

- 기능 존재를 넘어서 실제 반복 사용, 실패, 복구, 비용, 관측 가능성을 증명한다.
- G3.5에서 선택된 feature와 campaign capability에 대해서만 증명한다.

Required scenario classes:

- process restart and session recovery
- retry and idempotency
- partial worker failure
- timeout and cancellation
- duplicate or out-of-order event
- budget exhaustion
- policy warning acknowledgement
- approval continuation
- rollback to last safe state
- real provider smoke with bounded credentials
- CLI/socket/RSC parity

Required evidence:

- run and correlation ids
- gate evaluation counts
- `wouldBlock` counts by gate/rule
- bypass count and actor
- false-positive and false-negative review
- approval rate and wait duration
- rollback success
- retry and duplicate suppression
- cost/token/worker totals
- unresolved and residual risks

Stop if:

- test fixtures만 통과하고 production-like flow evidence가 없다.
- failure recovery 또는 rollback을 관측할 수 없다.
- public payload compatibility를 설명할 수 없다.
- gate decision을 run과 연결할 correlation id가 없다.

Validation:

```sh
npm --prefix e2e run typecheck
npm --prefix e2e run test:chat-runtime
npm --prefix e2e run test:p0p1
npm --prefix e2e run test:live
```

`test:live`는 provider, credential, local service가 준비된 명시적 evidence
run에서만 수행하고 제한 사항을 기록한다.

### Phase 6. New Policy Model And Replay

Intent:

- 실제 사용 evidence에서 안정적인 정책 규칙을 만들고 enforcement 전에 replay로
  검증한다.

Policy rule candidate:

```ts
interface GateRule {
  readonly id: string;
  readonly version: string;
  readonly owner: string;
  readonly scope: 'global' | 'team' | 'project' | 'user' | 'session';
  readonly target: 'route' | 'tool' | 'workspace_edit' | 'artifact' | 'a2a' | 'public_contract';
  readonly action: 'allow' | 'warn' | 'require_approval' | 'block';
  readonly reason: string;
  readonly remediation?: string;
  readonly expiresAt?: string;
}
```

Work:

1. Gate/rule별 would-block evidence를 집계한다.
2. false positive, false negative, bypass necessity, recovery cost를 검토한다.
3. policy precedence, deny/approval semantics, scope, expiry를 결정한다.
4. 기존 run evidence에 policy를 replay한다.
5. compatibility와 migration report를 생성한다.
6. rule별 owner acceptance와 rollback을 기록한다.

Promotion criteria:

- stable rule id와 owner
- repeated evidence
- understood current violations
- migration path
- rollback or waiver
- focused tests
- scenario replay
- module owner acceptance
- public impact decision
- lifecycle hardening approval

### Phase 7. Shadow-To-Enforced Rollout

Rollout 순서를 건너뛸 수 없다.

| Stage              | Runtime behavior                 | Required exit evidence                                 |
| ------------------ | -------------------------------- | ------------------------------------------------------ |
| `development_open` | Bypass with would-block evidence | Feature readiness와 hard safety floor 확인             |
| `shadow`           | Allow and evaluate target policy | False-positive review와 replay parity                  |
| `warn`             | Allow with visible remediation   | Warning acknowledgement와 user recovery                |
| `require_approval` | Pause selected actions           | Approval wait/resume/expiry behavior                   |
| `block` canary     | Block selected scope only        | Rollback, support burden, incident review              |
| `enforced`         | Apply accepted policy            | Owner acceptance, migration complete, fitness promoted |

Canary scope는 team/project/workspace/scenario 중 하나로 제한한다.
각 stage에는 시작 시각, 종료 기준, rollback command/config, owner를 둔다.

Stop if:

- 이전 stage의 false-positive가 해결되지 않았다.
- approval/rollback/resume evidence가 없다.
- policy version 또는 scope를 trace할 수 없다.
- support script report가 runtime enforcement의 유일한 근거다.

Lifecycle transition evidence는 harness phase vocabulary의
`candidate -> selected -> active -> interrupted/resumable -> completed|abandoned`
상태를 따른다.

- `selected -> active`: input evidence와 boundary review 필요
- `active -> interrupted`: interruption과 required next action 필요
- `interrupted -> resumable`: structured resume material 필요
- `active -> completed`: output contract, validation, observation 필요
- public contract, persistence, socket payload, hard gate impact는 model-change
  acceptance 없이 transition할 수 없다.

Interruption은 최소한 kind, owner, summary, required next action, resume
material을 기록한다. Allowed interruption에는 missing evidence, approval
required, validation failure, boundary uncertainty, model change, tool policy
block, budget exhaustion, user redirect/cancel이 포함된다.

### Phase 8. Lifecycle Hardening And Governance Promotion

Intent:

- 반복 가치와 migration path가 증명된 규칙만 안정적인 governance check로
  승격한다.

Work:

1. report-only check와 hard gate를 명확히 분리한다.
2. promoted check의 owner, control strength, waiver, migration을 문서화한다.
3. harness package에는 support contract만 남긴다.
4. runtime hard gate는 owning module의 domain/application과 composition에 둔다.
5. architecture fitness는 hidden runtime decision이 아니라 stable structure와
   dependency boundary만 검증한다.
6. stale development-open configuration과 temporary evidence를 정리한다.
7. promoted check를 governance catalog에 등록하기 전에 active scope와
   historical/reference scope가 결정적으로 구분되는지 확인한다.
8. waiver가 필요한 규칙은 governance waiver register에 owner와 expiry를
   기록한다.

Stop if:

- current violations를 이해하지 못한 채 strict check를 추가한다.
- migration path 또는 waiver가 없다.
- one-run finding을 reusable role, skill, policy로 승격하려 한다.

## Slice Packet Contract

각 implementation slice는 기존 harness responsibility packet fields를 사용한다.

| Field                     | Required meaning                                               |
| ------------------------- | -------------------------------------------------------------- |
| `featureSliceId`          | Stable slice id                                                |
| `ownerModule`             | One owning module or support lane                              |
| `acceptedBaseline`        | Existing behavior or contract                                  |
| `capabilityGap`           | What cannot be done or observed                                |
| `contractChange`          | Exact policy, port, projection, config, script, or test change |
| `nonOwnerRules`           | What adjacent modules must not do                              |
| `compatibilityPath`       | Existing caller and default behavior preservation              |
| `publicSurfaceImpact`     | `none`, `diagnostic_only`, or gated public change              |
| `runtimeBehaviorImpact`   | Report, preparation, driver, or lifecycle class                |
| `patchEvidenceDependency` | Required scenario or evidence                                  |
| `validationCommands`      | Focused and wider checks                                       |
| `regressionHandoff`       | Scenario proving the accepted behavior                         |

추가 gate-rebootstrap fields:

- `evidenceState`
- `enforcementMode`
- `evaluatedDecision`
- `effectiveDecision`
- `wouldBlockEvidence`
- `hardSafetyFloorImpact`
- `activationScope`
- `profileExpiry`
- `rollbackPath`
- `policyVersion`

## Decision Gates

### G0. Inventory complete

Pass when:

- 모든 known gate에 owner와 enforcement point가 있다.
- hard safety floor와 development-open target이 분리된다.
- baseline validation이 기록된다.

### G0B. Chat Gateway developer ready

Pass when:

- dependency bootstrap, build, typecheck, focused test 결과가 있다.
- `/health`, CLI deterministic prompt, WebSocket same-run smoke 결과가 있다.
- environment limitation과 product defect가 구분되어 있다.
- 현재 default start와 Phase 3에서 검증할 scoped development-open
  실행·rollback command contract가 기록된다.

### G1. Support gate open mode accepted

Pass when:

- strict default가 보존된다.
- P1-P4 evidence state가 보존된다.
- effective decision만 mode에 따라 달라진다.

### G2. Runtime posture accepted

Pass when:

- additive Conversation/Agent Runtime owner surfaces가 명시적으로 승인되고,
  omitted posture가 strict-compatible하다.
- conversation, agent-runtime, gateway owner boundary가 지켜진다.
- original/effective decision trace가 존재한다.
- authority-grade write-access evidence가 deterministic/structured routing에
  동일하게 적용된다.
- A1/A2/A3/A4가 모두 닫히거나 해당 capability가 명시적으로 denied다.
- Gateway가 owner 결과를 재계산하지 않고 private evidence로만 보존하며
  public socket schema는 유지된다.
- rollback이 증명된다.

### G3. Development-open activated

Pass when:

- local/scoped activation만 가능하다.
- production misuse가 차단된다.
- hard safety floor가 통과한다.

### G3.5. Product feature campaign selection

Track B 또는 campaign 확장은 사용자 선택 없이는 통과할 수 없다.

Pass when:

- campaign id, owner, reason, expiry가 있다.
- selected P1-P4 capability 또는 named feature slice가 있다.
- allowed modules와 path prefixes가 있다.
- denied capability와 explicit non-goals가 있다.
- public contract, external action, distributed execution, budget 영향이
  명시되어 있다.
- rollback path와 validation이 있다.

Reviewer finding, fan-in acceptance, available gate 또는 worker 판단만으로 이
gate를 통과할 수 없다. Campaign 안의 후속 bounded slice는 capability와 path를
넓히지 않는 한 별도 사용자 승인을 반복하지 않는다.

### G4. Feature track accepted

Pass per P1-P4 slice when:

- owner, artifact, scenario, impact, tests, regression handoff가 있다.
- fan-in에서 accepted classification을 받는다.

### G5. Real-use ready

Pass when:

- failure, recovery, cost, parity, observability evidence가 있다.
- unresolved risk가 owner와 next action을 가진다.

### G6. Policy enforcement accepted

Pass when:

- replay, shadow, warn, approval evidence가 있다.
- migration, rollback, owner acceptance가 있다.
- lifecycle hardening criteria를 만족한다.

## Validation Ladder

### Documentation and loop checks

```sh
npx prettier --check \
  docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md \
  docs/plan/harness-gate-policy-rebootstrap/README.md \
  docs/plan/harness/README.md
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py \
  docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture
node governance/harness/harness-engineering-fitness.mjs
```

### Focused package checks

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

### Cross-module checks

```sh
npm --prefix e2e run typecheck
npm --prefix e2e run test:chat-runtime
npm run typecheck
npm run fitness
```

### Agent execution provenance checks

각 fan-in report에서 다음을 확인한다.

- selected execution mode
- shared evidence packet
- required finding packet 존재
- task/dispatch 또는 subagent provenance
- worker output materialization
- execution matrix
- accepted/rejected/deferred finding
- validation report
- residual risk
- governance strength와 promotion evidence
- active waiver owner와 expiry

## Rollback Strategy

모든 slice는 다음 rollback hierarchy를 제공한다.

1. Configuration rollback:
   - active profile을 `enforced`로 복귀
   - selected scope override 제거
2. Composition rollback:
   - new provider mapping을 기존 strict resolver로 복귀
3. Compatibility rollback:
   - original default behavior와 public contract 유지
4. Feature rollback:
   - one bounded slice commit revert
5. Policy rollback:
   - previous version으로 policy version pin
6. Runtime incident rollback:
   - worker/tool/A2A stop
   - session safe state 복구
   - new external invocation 중단
7. Lifecycle enforcement rollback:
   - transition enforcement 비활성화
   - read-only projection 또는 report-only evidence로 복귀
   - existing prompt-run, route, inbound, persistence contract 보존

Rollback은 user data, unrelated worktree changes, public history를 파괴하는 Git
명령에 의존하지 않는다.

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch:
  - docs: `docs/harness-gate-policy-rebootstrap`
  - implementation: `agent/<bounded-slice-slug>`
- Source-control mode:
  - 이 계획 문서: 현재 요청이 선택한 current branch
  - 장기 구현과 병렬 lane: `new_worktree_from_remote_base`
- Worktree policy: one worktree per long-running or overlapping implementation
  slice
- Branch scope: one bounded slice only
- PR target: `main`
- Update policy: published branch에는 `origin/main`을 merge하며 명시적 승인
  없이 rebase/force-push하지 않는다.
- Commit policy: plan, support policy, module behavior, validation을 reviewable
  meaning으로 분리한다.
- Required checks: affected package checks, E2E where applicable, harness
  fitness, root fitness, Woodpecker PR status
- PR evidence: plan ref, selected gate/profile, changed artifacts, validation,
  compatibility, rollback, residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: main smoke 또는 deploy status와 temporary profile/resource cleanup
  확인

## Global Stop Conditions

다음 중 하나라도 발생하면 현재 implementation wave를 중단하고 proposal,
decision gate, patch evidence task 중 하나로 전환한다.

- owner module이 불명확하다.
- public route, socket event, payload contract가 묵시적으로 바뀐다.
- development-open이 production에서 활성화될 수 있다.
- hard safety floor를 우회해야 한다.
- policy evaluation evidence 없이 bypass만 남는다.
- rollback 또는 migration path가 없다.
- fan-out role에 distinct output contract가 없다.
- worker output이 artifact로 materialize되지 않았다.
- fan-in 또는 disagreement policy가 없다.
- 한 worker가 file ownership 또는 task scope를 넘는다.
- P4가 budget, stop, rollback, tool boundary 없이 external invocation을 연다.
- existing tests가 target model과 충돌한다.
- report-only finding을 lifecycle hardening 없이 hard gate로 승격한다.
- active scope와 historical/reference scope를 구분하지 못한 deterministic
  check를 strict로 승격한다.
- waiver에 owner, risk, expiry, evidence, approval이 없다.
- 같은 semantic state가 세 loop 이상 반복되며 새로운 evidence delta가 없다.

반복 정체가 발생하면 다음 correction record를 남긴다.

- `repeatCount`
- `sameStateEvidence`
- `wrongProblem`
- `rootCause`
- `planCorrection`
- `nextAllowedMove`

## Completion Criteria

이 로드맵의 전체 목표는 다음 evidence가 모두 있을 때 완료된다.

1. P1-P4 evidence state와 enforcement mode가 분리되어 있다.
2. 기존 strict/default behavior가 compatibility test로 보존된다.
3. scoped `development_open`에서 개발 승격 gate가 열리고 runtime would-block
   evidence가 생성된다.
4. conversation, agent-runtime, chat-gateway owner boundary가 유지된다.
5. Chat Gateway Developer-Ready baseline과 재현 가능한 local 실행 경로가 있다.
6. 각 선택된 P1-P4 feature track이 실제 runtime scenario와 regression
   handoff를 가진다.
7. 선택되지 않은 P1-P4 track에는 product edit 또는 dispatch가 없다.
8. 선택된 scope에 restart, retry, failure, recovery, budget, parity, rollback
   evidence가 있다.
9. 새 policy가 historical evidence replay를 통과한다.
10. `shadow -> warn -> approval -> canary block -> enforced` rollout evidence가
    있다.
11. hard gate마다 owner, migration, rollback, waiver, version이 있다.
12. role-based work는 materialized finding packets, execution provenance,
    fan-in execution matrix, validation report를 가진다.
13. focused package tests, E2E, typecheck, governance fitness 결과가 기록된다.
14. temporary open profile과 generated evidence의 보존/정리 정책이 완료된다.

## Next Action

Track A public owner-contract decision은 record `93`의 명시적 `yes`로
통과했다. Conversation strict-parity contract는 구현 보고서 `40`과 독립
검증 `94`에서 통과했다. Agent Runtime contract는 report `95`가 반환한
미사용 type import 한 건만 report `51`에서 제거했고, 최종 독립 검증 `96`이
focused `94`, 당시 전체 `1001` tests, typecheck, build, lint, fitness와
public-surface/diff 검사를 모두 통과시켰다.

Workspace write authority readiness `60`/`61`의 `PASS-STOP`은 strict-only
decision packet `62`, review `63`, explicit record `64`로 해소했다. W1/W2/W3는
모두 완료됐고 V2 report `72`는 one-call ordering, same-object carrier,
explicit false, public compatibility와 non-leakage를 독립적으로 통과했다.
최초 V1 report `71`과 첫 correction validation `74`의 `RETURN`은 문자열
형태만으로 owner-issued provenance를 증명할 수 없다는 category error를
드러냈다. Audit `75`, decision/final review `76`, standing-yes record `77`,
exact correction `78`, fresh independent PASS `79`는 모든 positive/read-only
projection을 frozen false/unavailable로 수렴시켰다. Fan-in report `80`은 이
전체 chain을 packet `62`에 대조해 strict-unavailable slice를 완료했다.

현재 production composition에는 positive source가 없고 모든 source return은
reference 없는 unavailable evidence로 투영된다. A4는 review `111`의 반환을
terminal correction `112`와 corrected fan-in `113`으로 닫았다. Gateway posture
mapping, private evidence, strict rollback과 Option C non-recomputation boundary는
review `123`에서 통과했고 replacement fan-in `124`가 G2를 `passed`로 닫았다.
`development_open` activation은 시작하지 않았으며 G3는 별도 activation packet
전까지 `not_started`다.
향후 positive 또는 reference-bearing source는 issuer/verifier ownership,
lifecycle, configuration, final-edge, rollback을 포함한 별도 explicit
decision 없이는 시작할 수 없다.

현재 환경에서 다시 실행한 Agent Runtime aggregate는 `100` files / `1001`
tests가 통과했지만 loopback `listen EPERM 127.0.0.1` 계열 `13` failures가 남아
green이 아니다. strict-default developer-ready smoke도 같은 listener
allocation `EPERM`에서 중단되어 health, CLI, Socket assertion을 실행하지
못했다. 이 환경 제한은 focused owner/Gateway, listener-free rollback,
public-boundary 검증의 PASS와 분리해 유지하며 aggregate나 strict smoke PASS로
표현하지 않는다.

1. `completed`: 독립 검토 `92`를 통과한 decision packet `90`에 대한 사용자
   `yes`를 record `93`에 기록했다. 승인 범위는 다음 두 additive
   existing-owner TypeScript surface와 compatibility-sensitive write-access
   correction뿐이다.
   - Conversation optional posture input +
     `governedRouteInstructionRequest` result
   - Agent Runtime `PrepareRuntimeExecution` input/result의 `runtimeAccess`
   - path presence를 대체하는 authority-grade
     `WorkspaceWriteAccessEvidence`
2. `completed`: Conversation strict-parity contract를 구현하고 독립 검증
   `94`에서 통과했다.
3. `completed`: Agent Runtime report `95`가 지정한 미사용 import 한 건만
   report `51`에서 제거했고, 새 독립 검증 `96`이 focused/full tests,
   typecheck, build, lint, fitness와 public-surface/diff 검사를 모두
   통과시켰다. 첫 relaxation allowlist는 계속 비어 있다.
4. `completed`: packet `62`의 non-activating workspace-write authority
   contract와 unavailable carrier를 W1 `task_2826688b4f37` -> W2
   `task_c73454a421d6` -> packet-`68` correction/validation `69`/`70` -> W3
   `task_bffbf53a7ee1` 순서로 완료했다. V2 `task_78a55328016a`는 report
   `72`에서 `PASS`했다. V1 `task_22592692783f`의 report `71`과 첫 correction
   revalidation `74`는 opaque provenance 결함으로 반환했으며, 이를
   `75` audit -> `76` decision/final review -> gate
   `gate_35208152ff74` standing-yes resolution -> `77` record -> `78` exact
   two-file correction -> fresh independent `79` PASS로만 닫았다. Fan-in
   `task_d112265ea726`의 report `80`은 W1/W2/W3/V1/V2를 packet `62`에 대조해
   strict-unavailable slice를 통과시켰다. 이 결과는 positive source,
   provenance mechanism, A4, Gateway activation 또는 `development_open`을
   허가하지 않는다.
5. `completed`: report `81`-`90`의 반환 사항을 packet `91`/`93`/`95`가 complete
   carrier, retained route view, atomic ownership transfer로 교정했고 conditional
   approval `97` 뒤 한 writer가 구현했다. 최초 구현 review `98`의 public-view
   leak은 `99` PASS로, audit `100`의 test-fake admission 우회는 `101` PASS로
   닫았다. Gateway terminal evidence reviews `102`-`104`가 확인한 non-settling
   cancellation gap은 audit `105` -> decision/review/approval `106`-`108` ->
   implementation review `109` PASS로 닫았다. Final fan-in `110`은 retained route
   model, later full binding, exact carrier identity, terminal close-once,
   pending-stream abort, OpenAI/Strands/local-CLI propagation, public boundary와
   strict-unavailable fake admission을 대조했다. Consistency review `111`은
   fan-in `110`을 `RETURN`했으며, 실제 Agent Runtime composition-issued session과
   실제 pre-execution interruption의 submission-finalizer close 증거는 review
   `112`에서 PASS했다. Corrected fan-in `113`은 focused count를 `6 selected`로
   바로잡고 Agent Runtime aggregate suite의 sandbox loopback `13` failures를
   non-green으로 명시한 뒤 A4를 `passed`로 판정했고, final review `114`가 이
   corrected fan-in과 계획 정합성을 PASS했다.
   Positive/reference-bearing workspace authority는 여전히 별도의 explicit
   provenance architecture decision을 요구한다.
6. `completed`: Gateway readiness audit `115`와 독립 review `116` 뒤
   local/test immutable configuration, campaign scope/expiry, Conversation과
   Agent Runtime owner handoff, bounded private recorder, omission 및 fresh
   strict rollback을 구현했다. 최초 implementation review `117`의 rollback과
   owner-carrier 비교 결함은 bounded correction `118`에서 닫았다. 최초 G2
   fan-in `119`는 유효한 strict `warn -> allow_with_warning`를 Gateway가
   거부한다는 이유로 `RETURN`했고, correction review `120`은 Gateway가 owner
   sandbox semantics를 부분 재계산하는 결함 때문에 다시 `RETURN`했다. Audit
   `121`은 owner-issued posture attestation을 검증하고 exact effective carrier를
   전달하는 Option C를 선택했으며 review `122`는 typed decision/
   `wouldBlock` truth-table 누락을 `RETURN-BOUNDED`했다. 이 전체 RETURN chain은
   보존된다.
7. `completed`: serialized Option C correction의 independent final review
   `123-gateway-runtime-nonactivation-correction-final-review.md`가 exact posture
   attestation, 네 행 decision truth table, own `syntheticApproval` 거부,
   no-recomputation, exact owner pass-through, actual-owner capability parity,
   private/public boundary와 rollback을 PASS했다. Report `123` SHA-256은
   `5e61f5ece340c351679ef98c1ccbc2eb598ebda2584a6d12d4eb6bc8f1903606`이다.
   이는 correction만 통과시킨 것이며 자체로 G2나 G3를 승인하지 않았다.
8. `completed`: replacement independent safety fan-in
   `124-g2-replacement-final-safety-fan-in-report.md`가 packet `90`, record `93`,
   Conversation/Agent Runtime strict parity, workspace strict-unavailable
   authority, A1-A4, Gateway mapping/rollback, Option C, private/public boundary와
   nonactivation을 현재 source에 다시 대조해 G2를 `passed`로 판정했다. Report
   `124` SHA-256은
   `94d1661792a1ff5a7c88724072b9b85fec69c8a79634ae740326aa2d4d00b793`이다.
9. `not_started_blocked_pending_packet`: G3는 별도 activation packet이 정확한
   local/test campaign, owner, scope, expiry, rollback command, scenario,
   production misuse rejection과 A1-A4 hard-floor validation을 정의하고
   독립적으로 수용되기 전까지 시작할 수 없다. 다음 허용 작업은 그 packet의
   materialization/review뿐이며, 현재 단계에서 configuration mutation,
   nonempty relaxation, positive authority, runtime capability 또는 public
   projection을 활성화하지 않는다.
10. `not_selected`: Track B와 P1-P4는 G2 PASS로 선택되지 않는다. Named feature
    또는 campaign capability에 대한 G3.5 사용자 선택 전에는 product edit,
    dispatch, provider/tool/MCP/grant, external action 또는 distributed A2A를
    시작하지 않는다.

별도 G3 packet이 수용되기 전에는 grant-backed capability와 end-to-end
`development_open`을 계속 차단한다. G2 PASS는 Track B/P1-P4 선택, positive
workspace authority 또는 public Socket/CLI surface 승인을 포함하지 않는다.
