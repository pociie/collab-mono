# 동일 워크트리 다중 세션 요청 조정 해결 장부

## 현재 상태

- 소비자 범위: `resolved-for-consumer-scope`
- 제어 강도: `report_only`
- 운영 활성화: `pending-runtime-adoption`
- 독립 acceptance: `pending`
- 선택 단계: `external-tool-operation-separation-implementation`

새 공통 계약과 active-work operation의 deterministic evaluator가 요청 수신
시점에 session ownership, conflict, plan binding, dedicated-loop goal impact와
intent freshness/propagation, candidate boundary를 한 packet으로 판정한다. 실제
candidate 생성, checkpoint, 재배치, plan/Task mutation, prompt 전달과 running
checkout 승격은 수행하지 않는다.

P-WRC-015의 same-physical-checkout writer sequencing은
[single-phase plan](../../plan/agent-operation/worktree-request-coordination/same-physical-checkout-writer-sequencing-plan.md)과
기존 shared-worktree owner package의 closed generation-baton v1 schema/checker로
구현했다. Correction candidate
`68b5331e1326222f49431f671da642f9b93feb21` / tree
`624912afbe3ca1cc53b43b0b065ec57edc5b48cd`는 exact commit/tree 독립 validation을
통과한 report-only baseline으로 수용됐다. Runtime, provider, package index, parent
checkout, parent Run 또는 integration은 변경하지 않았고 live activation authority는
생기지 않았다.

첫 immutable candidate `7f8ad8538d22ce18fed599c5cc6885a29150daf6` / tree
`5523022a3aa7292748e687c071679f0605897170`는 독립 review에서 reject됐다. 그
candidate와 correction provenance는 그대로 보존했다. Correction revision 2가
위 `68b5331e` baseline을 만들었고 self-acceptance나 integration authority는 없다.

사용자가 P-WRC-015의 pending integration disposition을 대체하고 P-WRC-016의
[Private-Overlay Preparation Plan](../../plan/agent-operation/worktree-request-coordination/private-overlay-preparation-plan.md)을
선택했다. 그 single-phase planning baseline을 보존한 채 기존 shared-worktree owner
package에 additive private-overlay v1 schema/checker/examples/tests와 report-only
composition 문서를 구현했다. Accepted baton v1 파일은 byte-for-byte 보존했고
runtime/source module, root workspace, registry, parent checkout과 parent Run은
변경하거나 활성화하지 않았다. 새 candidate는 독립 exact commit/tree validation을
기다리며 self-acceptance, integration 또는 runtime authority가 없다.

그 candidate의 첫 rejection fingerprint
`6e2e64506ff04a8e8f24c05f54abbea466cd1bfc61c9f1ec9dc8d9a44acd1643`은 41-hex
`desiredBlob` acceptance를 식별했고 `c92906a` correction이 exact 40/64 shape로
닫았다. Corrected candidate는 tree object를 `subject.baseCommit`으로 받아들이는
두 번째 fingerprint
`51a5a2d0a18ca14567f7c9e4fede9e3a5f14810c6c3785b6947fcaf9965d759b`에서 다시
reject되어 이전 phase가 중지됐다. 두 rejection과 P-WRC-016을 그대로 보존하고,
사용자가 `c92906a` 기반 P-WRC-017 object-type revalidation을 새 single phase로
선택했다. 이는 이전 phase correction 2가 아니며 아직 구현, 독립 acceptance,
integration 또는 activation을 시작하지 않았다.

이후 P-WRC-017 evaluator/test correction은 commit `782f4cc7`에서 bounded
report-only baseline이 됐다. 이번 P-WRC-018은 그 baseline에서
[External Tool Operation Separation Plan](../../plan/agent-operation/worktree-request-coordination/external-tool-operation-separation-plan.md)을
선택해 provider-neutral event/recipient/operation binding만 추가한다. Provider
runtime routing, terminal adapter, ownership, write baton과 source/runtime module은
변경하거나 활성화하지 않는다.

## 선택한 설계

새 독립 orchestration ledger를 만들지 않고 기존 active-work-change-impact
operation의 request-ingress 조정기를 확장한다. 선택한 모델은 `intent control
plane + transactional worktree data plane`이다. 요청은 origin/sequence/path를
가진 advertisement이고, received/selected/outbound assignment를 분리한다.
병렬 writer는 같은 논리 worktree의 private candidate 또는 enforced write
broker에만 쓸 수 있다. 물리 running checkout은 한 integration owner가 합성,
검증, 원자적 승격하고 intended/operational state를 reconciliation한다.

Graph improvement는 이 모델 위의 derived decision-support layer다. Dependency,
conflict, propagation/causal, capability, provenance와 convergence projection을
분리한다. 현재 evaluator는 sealed packet에서 typed conflict graph를 완전
재계산하고 connected component와 deterministic DSATUR/capacity candidate wave를
반환한다. Wave는 admission이나 assignment가 아니다.

Code-level POC는 별도의 closed graph snapshot에서 precedence SCC/ready frontier,
typed impact reachability, cause-preserving conflict projection/component/wave,
propagation SCC와 convergence blocker를 완전 재계산한다. Structural error,
target/contract drift, dangling endpoint, self-loop, cycle와 pairwise overflow는
closed report가 되며 모든 결과는 `authorityEffect: none`을 유지한다. Shadow
runner는 sanitized fixture 기대값과 exact output을 비교하지만 production edge
completeness나 independent acceptance를 주장하지 않는다.

Tool-boundary improvement는 graph kernel에서 CLI/filesystem을 분리하고, Git,
Orca, Codex, GitHub와 project record를 provider-neutral observation port 뒤에 둔다.
모든 required fact가 current이고 같은 semantic digest에 바인딩된 경우에만 kernel을
호출한다. Provider identity/revision/capability/evidence는 별도 tool-evidence
digest에만 들어가며 tool 성공은 graph rejection을 덮을 수 없다.

Promotion-readiness improvement는 normalized source collection과 graph kernel
사이에 pure canonical snapshot adapter를 두고, node/precedence/conflict/
propagation/convergence collection이 모두 complete일 때만 snapshot을 만든다.
모든 overflow 차원을 kernel 실행 전에 차단한다. 별도 pure review checker는
labeled shadow의 conflict false negative와 false completion, recovery drill
coverage, exact-candidate safety/architecture independence와 governance control
strength를 순서대로 평가한다. 어느 결과도 activation effect를 갖지 않는다.

Collector-manifest checker는 다섯 collection마다 정확히 한 owner와
complete-or-unknown, exact revision, closed coverage, failure/deduplication/retry/
ordering 정책을 요구한다. Recovery drill runner는 canonical adapter, tool
boundary와 convergence kernel에 일곱 장애를 주입한다. 결과는 component
containment 증거이며 production incident recovery를 증명하지 않는다.

채택하지 않은 대안은 다음과 같다.

- terminal별 자동 prompt broadcast: 전달 속도는 빠르지만 목표 revision과
  ownership acknowledgement를 증명하지 못한다.
- same-worktree direct disjoint writers: read/write dependency, stale base,
  partial application, dirty provenance와 사용자 세션 의도 drift를 놓친다.
- lease/claim cohort: ownership 힌트에는 유용하지만 advertisement freshness,
  replacement/withdrawal, candidate/running 분리와 convergence를 설명하지 못한다.
- model-only conflict judge: 유연하지만 재현성·감사 가능성·권한 분리가 약하다.
- 모든 요청을 child worktree로 이동: 강한 격리지만 작은 공동 transaction에도
  setup과 integration 비용을 부과한다. private candidate capability가 없거나
  별도 commit/review가 필요한 작업에는 여전히 이 방식을 선택한다.

## Generation-Fenced Writer Sequencing Decision

하나의 물리 checkout에는 한 current writer만 허용한다. Writer baton은 physical
checkout identity, monotonic generation, assignment revision, scope digest,
baseline commit/tree, preflight digest와 semantic predecessor set을 결합한다.
모든 write-capable operation은 current expected generation을 제시해야 하며 stale,
future, missing 또는 conflicting generation은 mutation 전에 거부한다.

Writer는 baton을 release/transfer하기 전에 commit/tree, parent, path manifest,
semantic domain, governing contract, generation, validation과 predecessor를 exact
candidate로 freeze한다. Validator는 read-only이고 freeze digest와 criteria revision에
결합된 review만 발행한다. Exact review는 physical writer가 하나라도 active이면
거부하고 reviewer, candidate-author assignment, freeze, criteria, policy,
capability, independence, correlation과 read-only mode를 묶은 closed validator-
eligibility evidence를 요구한다. Self-declared boolean만으로는 충분하지 않다.
Correction은 기존 candidate amend가 아니라 새 assignment revision, generation,
candidate와 review subject를 만든다.

Blocked writer는 CAS를 반복 polling하지 않는다. `baton_generation_advanced`,
`semantic_predecessor_settled`, `owner_resolution_recorded`,
`review_capacity_available`, `integration_capacity_available`,
`parent_coordinator_settled`, `target_or_contract_revalidated` 중 하나의 canonical
event를 기다린 뒤 settlement와 admission을 다시 계산한다. Wake event는
권한·baton·write admission이 아니다.

Unsettled semantic predecessor는 acquire/write를 계속 fence하지만 하나의
deduplicated `semantic_predecessor_settled` waiter 등록을 허용한다. Path는 canonical
repository-relative POSIX identity여야 하며 alias를 정규화해 equality 또는
disjointness로 취급하지 않는다.

Admission은 dirty ownership, active writer inventory, exact physical checkout,
generation, predecessor, candidate/review state, contract digest와 review/integration
capacity를 함께 검사한다. Frozen review backlog와 same-checkout accepted integration
backlog는 numeric capacity 미만이어도 새 acquisition을 차단한다. Unknown
writer/owner, unsettled predecessor, stale review 또는 parent drift는 terminal slot과
무관하게 fail closed/backpressure를 유지한다.

기존 request coordination v1, preflight v4, settlement v3와 accepted claim-registry
v1 evidence는 additive reader로 유지한다. Generation, freeze, exact review와 wake
evidence가 없는 v1 record는 `legacy_unfenced`이며 read-only review 또는 explicit
owner reconciliation에만 사용할 수 있다. 새 write admission으로 자동 승격하지
않는다.

이 결정의 six-mode는 `orchestration`, primary pattern은 `pipeline`, nested pattern은
`generator_validator`다. Generator -> immutable freeze -> independent validation ->
parent settlement/drift revalidation -> separately authorized scoped integration의
의존성을 합성해야 하기 때문이다. 선택 결과는 report-only이고 runtime 또는
acceptance authority effect가 없다.

구현 candidate는 기존 preflight v4와 settlement v3를 변경하지 않고 그 digest를
별도 closed packet에 합성한다. Checker는 acquisition/write/freeze/review/wait/wake/
integration-observation을 deterministic하게 분류하고 모든 output에
`authorityEffect: none`, `acceptedAsEvidence: false`를 고정한다. CAS receipt를
검증하지만 CAS를 수행·persist하거나 filesystem mutation을 intercept하지 않는다.

`d2bb4967` claim-registry candidate는 predecessor provenance로만 사용했다. Atomic
CAS observation과 exact-path/fan-in concept만 재사용했고 ref registry, policy,
claim/release schema와 mutation script는 import하지 않았다. Monotonic generation,
immutable freeze/review, event waiter와 privacy/non-authority closure가 registry
possession을 sufficient writer proof로 본 부분을 supersede한다.

Material reassessment에서 direct parent가 `6b5b47a6`에서 `3aecd0d1`로 전진했지만
drift는 loop-operation-modeling-framework qualification plan 세 파일뿐이었다.
선택된 owner path/domain과 겹치지 않으므로 isolated child candidate preparation은
계속할 수 있다. Parent settlement는 rebase/integration predecessor이며 parent
mutation, parent Run consumption과 integration 금지는 유지한다.
Target scalar가 같아도 parent drift path/domain/contract evidence가 하나라도 있으면
drift로 분류하며 canonical evidence에서 overlap을 재계산한다. Embedded absolute
local locator, runtime handle, prompt/transcript/secret content도 packet 전체 string
scan에서 거부한다.

## Private-Overlay Preparation Decision

P-WRC-016의 선택은 기존 shared-worktree owner package 안에 additive
`private-overlay-preparation/v1` evidence contract를 두는 것이다. Overlay
preparer는 live physical checkout writer가 아니다. Exact base commit/tree와 각
path의 Git blob 또는 `absent`, canonical read/write set, semantic domains,
governing-contract path/blob/SHA-256, generated-output policy, predecessor/path-lease
snapshot을 한 digest-bound subject로 고정한다.

Tracked packet은 content-free opaque overlay locator와 lowercase SHA-256 digest만
보존한다. Locator는 patch, source content, prompt, transcript, credential,
runtime/terminal identity, absolute path나 Git ref를 encode할 수 없다. 실제
locator-to-storage mapping과 content는 runtime-private다. Digest는 integrity/equality
signal이며 encryption, authority 또는 material existence proof가 아니다.

Materialization은 assignment-private scratch tree 또는 private Git index와 writable
private object directory에서만 가능하다. Live checkout/index/`HEAD`/ref/shared Git
object database/shared build·package·editor cache/undeclared generated output mutation은
금지한다. Adapter가 forbidden surface의 before/after 상태를 증명하지 못하거나
unknown effect를 관측하면 contain하고 중지한다. 지원하지 않는 도구가 direct
shared-checkout write로 fallback하는 경로는 없다.

Overlay lifecycle은 declared, materializing, prepared, frozen,
awaiting-reobservation, revalidated, promotion-candidate와 terminal/GC/settled 상태를
분리한다. Objective/assignment revision, absolute expiry, maximum lifetime,
base/contract/predecessor/lease drift, locator loss와 unknown effect가 expiry 또는
stale 판정을 만든다. Expiry는 pending review/promotion/recovery/retention을 무시한
삭제 권한이 아니다.

Blocked overlay는 path lease release, semantic predecessor settlement, live generation
advance, owner resolution, capacity 또는 target/contract revalidation의 exact event만
기다린다. Matching event도 admission 재계산 요청일 뿐 write authority가 아니다.
Live writer A가 settle되면 B는 A generation/candidate/disposition/release receipt,
target commit/tree/raw dirty digest, active writers/owners, 모든 read/write blob,
semantic/contract set, lease/predecessor/capacity/expiry와 forbidden-effect snapshot을
canonical evidence에서 다시 관측한다.

재관측 결과는 순서가 고정된 mutually exclusive decision이다.

- desired post-image가 이미 있으면 `no_op`이며 generation을 얻지 않는다.
- target change가 모든 read/write/domain/contract/effect/predecessor와 disjoint하면
  unchanged delta를 새 base에 rebind한 `fast_forward` overlay revision을 다시
  검증한다.
- object, ancestry, expiry, objective, criteria, lease 또는 required evidence가
  불완전하면 `stale`로 보존하고 중지한다.
- original base, target과 overlay post-image가 존재하고 deterministic three-way
  result가 unique하며 semantic conflict가 없을 때만 새 `three_way_rebase` revision을
  만들고 전체 validation을 다시 수행한다.
- textual, rename/delete, read/write, semantic, contract, generated-effect 또는
  intended-behavior 충돌은 `conflict`로 semantic/integration owner에게 escalate한다.

Clean textual merge나 disjoint write path만으로 fast-forward/rebase를 선택할 수
없다. Rebase, correction, expiry, criteria/target/contract drift는 이전 review를
stale로 만든다.

Promotion은 separately authorized integration owner만 요청한다. Owner가 current
settlement/preflight를 재실행하고 accepted generation-baton boundary에서 exactly next
live-write generation을 얻은 뒤, mutation 전에 target/path/blob/read/write/overlay/
contract/predecessor/lease/capacity를 그 generation 아래 다시 검증한다. 이후 exact
candidate만 materialize하고 generation-baton v1로 새 commit/tree/scope/generation을
freeze/release한다. 최종 live candidate는 overlay review와 다른 immutable subject라
새 독립 read-only review가 필요하다.

GC는 terminal overlay state, closed review/promotion/recovery/retention, settled lease
and predecessor, known locator owner와 current policy를 요구하는 별도 adapter
effect다. Receipt는 opaque ref/digest/reason/policy/attempt/result만 보존한다. Private
scratch/index/object/generated-output disposition, waiter/lease/resource release와 live
surface 불변을 settlement에서 확인한다. Crash 후 outcome이 unknown이면
`gc_unknown`으로 남기며 broad directory scan/delete로 복구하지 않는다.

Compatibility는 additive다. Accepted generation-baton v1은 기존 serialized writer
report-only use에서 그대로 readable하며 private overlay proof로 자동 승격되지
않는다. Private-overlay가 선택됐는데 overlay evidence가 없으면
`overlay_unproven`이다. 기존 `legacy_unfenced` 의미도 바꾸지 않는다.

이 결정의 six-mode는 `orchestration`, primary pattern은 ordered `pipeline`, nested
pattern은 `generator_validator`다. 한 changed fingerprint에 한 correction만
허용하고 반복 fingerprint, 두 번째 reject, unknown forbidden effect/owner/GC,
scope/criteria/objective change 또는 live-writer 활성화 압력이 있으면 stop/replan한다.
현재 implementation candidate는 모든 output을 `authorityEffect: none`,
`acceptedAsEvidence: false`, `runtimeMutationPerformed: false`,
`disjointLiveWritersEnabled: false`로 고정한 `report_only`, `not_activated` 상태다.
Disjoint live writers는 별도 future path-lease capability이며 이 overlay decision,
schema-valid packet, runtime capability name 또는 passed checker에서 암묵적으로
활성화되지 않는다.

구현은 closed JSON schema, deterministic Python evaluator, exact-base valid fixture,
schema-valid stale-base fixture와 28 initial/29 exact-length-corrected focused
adversarial tests를 기존 owner package에 추가했다. Evaluator는 canonical sorted set
digest, Git base/tree/path/blob/absence와
governing-contract content digest를 read-only로 재계산하며 prepare/wake/reobserve/
review/promote/GC/compatibility/correction을 mutually exclusive report로 분류한다.
어떤 operation도 storage, live checkout/index/ref/object/cache, baton, promotion,
deletion 또는 runtime state를 생성·변경하지 않는다. Accepted generation-baton v1
schema/checker/tests/examples는 byte-for-byte 보존하며 새 candidate는 독립 exact
commit/tree validation 전까지 acceptance나 integration evidence가 아니다.

## Private-Overlay Git Object-Type Revalidation Decision

P-WRC-017의 bounded defect는 Git object-ID shape와 repository semantics를 같은
검사로 본 것이다. Current evaluator의 `git rev-parse <oid>^{tree}`는 commit뿐 아니라
tree도 자기 자신으로 peel한다. 실제 tree
`aa93a11706d460d8c95d65440ab270f372b0b620`을 `subject.baseCommit`으로 넣은 재현이
positive prepare path를 열었다. 따라서 peel 성공은 declared object의 direct type
증거로 사용하지 않는다.

새 phase는 schema의 exact 40/64 lowercase hex 구조 검사를 유지한다. Future
implementation write set은 다음 두 파일로 고정한다.

- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/check_private_overlay_preparation.py`
- `artifacts/agent-loop/operation/shared-worktree-coordination/scripts/test_check_private_overlay_preparation.py`

Evaluator는 full object ID의 direct Git type을 먼저 읽는다. Object가 없으면
`*_object_missing`, 존재하지만 declared commit/tree/blob 역할과 다르면
`*_object_wrong_type`으로 분리한다. Direct type이 맞은 뒤에만 commit-to-tree
identity, ancestry, diff와 exact tree lookup을 수행한다. Base와 target commit은
`commit`, declared tree는 `tree`여야 하며 commit이 exact declared tree로 resolve돼야
한다. Repository-resident base/target path와 governing-contract blob은 validated
tree에서 exact canonical path로 조회해 entry type `blob`, exact object ID와 mode를
확인한다. Missing entry, wrong entry type과 object/mode mismatch도 별도 fail-closed
finding으로 유지한다.

`desiredBlob`은 이 경계에서 예외가 아니라 다른 evidence class다. Private scratch나
private writable Git object directory에만 존재하는 content-addressed post-image일 수
있고 shared object database write는 금지되어 있으므로 shared repository existence를
요구하지 않는다. 40/64 shape는 private bytes, blob type, material existence 또는
producer provenance를 증명하지 않는다. Object format/hash derivation, immutable
bytes/digest, private materialization과 provenance는 content-free evidence ref에 결합된
runtime-private adapter 증거로 남고 evaluator output은 계속 `authorityEffect: none`,
`acceptedAsEvidence: false`다. Tracked provenance field가 더 필요하다는 evidence가
나오면 schema를 이 phase에서 넓히지 않고 새 plan/version으로 replan한다.

Deterministic precedence는 기존 closed structure/privacy, compatibility/correction/
binding/digest gate를 보존한 뒤 base object semantics를 positive prepare/review보다
먼저 평가한다. Reobserve/promote에서는 writer settlement와 known-owner gate 뒤에
target commit/tree/path/contract semantics를 먼저 평가하고, 그 뒤에만 no-op,
fast-forward, three-way-rebase 또는 promotion candidate를 선택한다. 각 object role은
missing, wrong direct type, commit/tree mismatch, exact tree-entry missing, wrong entry
type, object/mode mismatch 순으로 닫힌다.

Focused matrix는 tree-as-commit, commit-as-tree, blob-as-commit/tree, missing exact-
length 40/64 IDs, target commit/tree swaps, base/target path와 governing-contract non-
blob/missing object를 prepare/reobserve/review/promote 경로에서 검증한다. SHA-1과
SHA-256 isolated repository를 모두 만들고 Git이 제공하는 object format으로 shared
objects와 non-written private desired IDs를 생성한다. Shared database에 존재하지 않는
structurally valid private `desiredBlob`과 기존 valid packet은 positive report-only
behavior를 유지해야 한다.

Workflow는 `orchestration`, ordered `pipeline`과 nested `generator_validator`다. 한
static writer가 exact evaluator/test 두 파일만 수정해 candidate commit/tree를 freeze한
뒤 independent read-only validator가 fixed criteria로 검토한다. 새 phase에 changed-
fingerprint correction을 최대 한 번만 허용한다. Same fingerprint 반복 또는 initial
candidate와 한 correction의 두 번째 rejection은 stop/replan이며, 이전 두 fingerprint는
새 retry budget으로 바꾸지 않는다.

Task-root baseline `c92906a` / tree `04e6606b`와 empty dirty digest는 parent 상태와
분리한다. Parent worktree는 independently dirty이므로 fresh settlement와 exact target/
contract re-observation 전까지 parent rebase, integration과 delivery를 금지한다. 이
plan은 runtime adapter, shared-object mutation, baton/path lease, disjoint live writers,
candidate acceptance, integration 또는 activation authority를 만들지 않는다.

## External Tool Operation Separation Decision

P-WRC-018의 선택은 외부 도구를 공통 아키텍처 밖으로 밀어내는 것이 아니라,
사용 이유·provider 절차·operation attempt·effect authority를 각 owner에게 돌려주는
것이다.

| 책임                                   | 소유 surface                             | 경계                                   |
| -------------------------------------- | ---------------------------------------- | -------------------------------------- |
| intent, event class, authority ceiling | common loop/worktree contract            | provider command와 mutable handle 금지 |
| capability mapping                     | adapter manifest                         | common assignment 의미를 만들지 않음   |
| exact tool procedure                   | version-matched owner guide/scoped skill | project authority를 만들지 않음        |
| current use composition                | `external-tool-operation-binding/v1`     | report-only, command/raw prompt 미포함 |
| mutable attempt state                  | local execution envelope                 | tracked portable artifact가 아님       |
| mutation/ack/transfer                  | current effect owner and receipt         | separate gate와 provider reread 필요   |

Closed schema와 semantic checker는 `ambient_observation`,
`targeted_instruction`, `lifecycle_signal`, `ownership_effect`, `source_effect`를
구분한다. Group/worktree notice는 observation-only이고 acknowledgement나
assignment effect가 없으며 foreign session은 현재 assignment를 보존한다.
Actionable instruction은 exact session/assignment/attempt를, lifecycle signal은
추가로 exact run consumer/run을 요구한다. 따라서 subagent 완료가 보이더라도 다른
terminal/chat이 그 작업의 context로 합류하거나 소유권을 다시 추론할 근거가 없다.

Mutation-bearing binding은 exact target, gate refs, provider reread와 idempotency
ref 없이는 fail closed한다. Portable binding은 실행·수용·소유권 authority를 항상
부인하고 command body, raw prompt/output, credential, absolute local path와 mutable
terminal handle을 거부한다. Ambient와 targeted 예제, 12개 focused tests가 이
경계를 검사하지만 provider broadcast가 실제로 targeted routing으로 바뀌었음을
증명하지는 않는다.

## 변경 단위

- 공통 contract: packet, intent propagation, read/write conflict, private
  candidate, transaction/reconciliation, UI와 prompt-delivery 비권위 경계
- operation package: JSON Schema, deterministic checker, adversarial tests,
  loop metadata와 operator protocol
- knowledge: OSPF/BGP/NETCONF/NMDA/gNMI/NSO/Junos의 전파·충돌·transaction·수렴
  모델과 상용 agent 격리/UI의 제한된 보조 역할을 재사용 가능한 claim으로 정리
- plan/report: selected slice와 문제별 감사 장부
- graph contract/evaluator: graph identity와 algorithm boundary, canonical typed
  conflict edge, connected component와 advisory wave
- graph POC/evaluation: phase roadmap, closed schema, pure kernel,
  exhaustive/property tests, sanitized shadow runner와 관점별 promotion decision
- tool boundary: RDD/DDD/algorithm-evaluation knowledge, observation contract,
  pure boundary와 file-only adapters, schema/fixture/provider-invariance tests
- promotion evidence: source-bundle/review schemas, pure snapshot adapter와
  review checker, recovery runbook, exact-candidate review protocol, 3-phase
  roadmap와 knowledge/registry/operation binding
- assurance correction: reviewer eligibility/relationship/correlation,
  subject-policy-evidence digest binding, governance authority/envelope,
  enforcement/exposure/failure profile과 desired/installed/observed activation
  state를 분리한 provider-neutral contract/schema/checker
- assurance closure: knowledge content/source-set/policy verification을 Phase 5
  선행 gate로 추가하고 별도 activation plan, capability, installation receipt,
  observer와 freshness를 required evidence로 만든 v2 contract
- private-overlay implementation: accepted generation-baton v1 파일을 변경하지 않고
  exact base/blob/read/write/contract binding, private materialization, A-settlement
  재관측, deterministic rebase decision, new-generation promotion, immutable review,
  expiry와 GC/settlement를 closed report-only schema/evaluator와 fixtures/tests로 구현
- private-overlay object-type revalidation: schema/contract/baton을 유지하고 evaluator와
  focused tests만 future write set으로 고정해 structural OID shape, direct Git type,
  commit/tree identity와 exact tree-entry blob semantics를 분리하는 새 single-phase
  plan을 선택
- external-tool operation separation: 공통 event/recipient/authority 의미, adapter
  capability mapping, provider owner guide, local execution envelope와 effect receipt를
  분리하고 ambient broadcast를 non-actionable로 고정한 closed report-only binding을
  추가

## 추적 행렬

| 문제      | 구현                                                                                                                | 검증                                                                                 | 상태                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| P-WRC-001 | canonical session-set와 UI projection 원칙                                                                          | terminal count 비권위 및 digest tests                                                | resolved-for-consumer-scope                                     |
| P-WRC-002 | path/domain/resource overlap evaluator                                                                              | overlap fixtures                                                                     | resolved-for-consumer-scope                                     |
| P-WRC-003 | dedicated-loop objective binding/HITL freshness                                                                     | unknown/material/stale decision fixtures                                             | resolved-for-consumer-scope                                     |
| P-WRC-004 | route decision과 per-session disposition                                                                            | conflict/disjoint/successor fixtures                                                 | resolved-for-consumer-scope                                     |
| P-WRC-005 | commercial source-analysis와 capability/guarantee 분리                                                              | 공식 provider/coordination source provenance                                         | resolved-for-consumer-scope                                     |
| P-WRC-006 | direct shared checkout 거부, private candidate/broker 경계                                                          | isolation/capability/base/capacity fixtures                                          | resolved-for-consumer-scope                                     |
| P-WRC-007 | intent sequence/path/withdrawal, state-plane 분리, read/write conflict와 convergence                                | stale/loop/withdrawal/read-write/allow fixtures                                      | resolved-for-consumer-scope                                     |
| P-WRC-008 | typed graph projection contract, conflict component와 candidate-wave analysis                                       | typed-edge/transitive-component/conflict-free-wave fixtures                          | resolved-for-consumer-scope                                     |
| P-WRC-009 | graph POC schema/kernel, small-graph oracle와 shadow replay                                                         | cycle/drift/overflow/convergence 및 4-case replay                                    | resolved-for-consumer-scope                                     |
| P-WRC-010 | pure graph/boundary와 provider-neutral observation envelope, 별도 evidence digest                                   | import/provider substitution/unavailable/digest/raw-field tests                      | resolved-for-poc-scope                                          |
| P-WRC-011 | collector manifest, complete-or-unknown snapshot adapter, overflow fence, recovery/shadow/review/governance checker | 관련 schema와 42개 focused tests                                                     | implementation-complete-awaiting-independent-validation         |
| P-WRC-012 | reviewer eligibility, exact-subject review, governance envelope와 activation convergence contract/checker           | schema 및 negative assurance/activation fixtures                                     | implementation-complete-awaiting-independent-validation         |
| P-WRC-013 | independent knowledge verification와 plan/install/observe activation evidence                                       | v1 legacy, verifier drift/correlation, observer/freshness tests                      | implementation-complete-awaiting-independent-validation         |
| P-WRC-014 | assurance agent profiles, external issuer policy, bounded governance delegation, orchestration non-authority        | closed schema와 authority/independence/envelope negative tests                       | implementation-complete-awaiting-independent-validation         |
| P-WRC-015 | closed generation-baton v1 schema/checker, immutable freeze/review, semantic predecessors와 event waiter            | correction revision 2의 61 focused fixtures plus package/docs/fitness ladder         | accepted-report-only-baseline; integration superseded           |
| P-WRC-016 | exact-bound private overlay, A-settlement 재관측, deterministic disposition, new-generation promotion contract      | closed schema/evaluator, valid/stale fixtures와 29 current focused adversarial tests | stopped after second independent rejection                      |
| P-WRC-017 | structural OID와 repository commit/tree/blob semantics 분리, exact tree lookup과 private desired boundary 재검증    | tree/commit/blob/missing/target-swap/SHA-1/SHA-256 focused matrix                    | accepted report-only baseline at `782f4cc7`; activation pending |
| P-WRC-018 | external-tool use/instruction/operation responsibility와 exact lifecycle recipient 분리                             | ambient/targeted examples, closed schema와 11 focused adversarial tests              | report-only implementation; runtime adoption pending            |

## 호환성과 마이그레이션

기존 active-work impact packet과 decision을 변경하지 않는다. 아직 배포되지
않은 request-coordination v1 candidate의 cohort/lease 초안을 control-plane과
candidate receipt로 교체했으며 report-only다. Runtime consumer가 도입할 때는
먼저 shadow observation으로 intent replay, read/write set, candidate drift,
false positive/negative와 convergence latency를 측정한 뒤 cooperative/hard gate
승격을 별도 승인한다. `report_only`와 `cooperative`는 parallel-write authority로
변환하지 않는다.

Accepted generation-baton v1 record는 private-overlay evidence 없이도 기존
report-only writer-sequencing 용도로 계속 읽을 수 있다. 반대로 overlay preparation이
선택됐는데 exact overlay binding과 private-materialization evidence가 없으면
`overlay_unproven`이며 generation-baton, legacy claim, capability 이름 또는 clean
checkout으로 이를 보충할 수 없다. Disjoint live writers는 별도 path-lease contract,
runtime admission과 activation evidence가 필요한 future capability다.

## 구현 이력

- 2026-08-14: 저장소/Orca/Git history와 현재 writer 상태를 정제해 조사함.
- 2026-08-14: request-ingress coordination contract, plan, knowledge와 report
  구조를 선택함.
- 2026-08-14: 첫 slice의 checker/schema/test를 구현하고 당시 69개 operation
  test, strict package/link/schema, knowledge fitness와 repository fitness를
  통과함.
- 2026-08-14: 공식 상용 모델과 production locking 사례를 비교하고 bounded
  same-worktree writer cohort 초안을 추가함.
- 2026-08-14: 사용자 피드백에 따라 cohort/lease를 primary model로 삼은 것을
  오류로 분류하고, 공식 network control-plane과 network-device transaction
  문서에 근거한 intent/private-candidate/convergence 모델로 교체함.
- 2026-08-14: graph 원전·표준·Bazel/Git/OR-Tools 운영 모델을 비교하고 typed
  projection contract와 conflict component/candidate-wave evaluator를 추가함.
- 2026-08-14: 3-phase graph POC roadmap과 phase contracts를 선택하고 closed
  snapshot schema, pure graph kernel, sanitized shadow replay와 evaluation
  knowledge를 추가함.
- 2026-08-14: 4-node directed graph 4,096개를 mutual-reachability SCC oracle과
  비교하고, 4-node undirected graph 64개를 capacity 1~4에서 conflict-free wave
  invariant로 검증함.
- 2026-08-15: RDD, DDD/anti-corruption, ports/adapters, idempotency와 algorithm-
  engineering 평가 근거를 비교하고 tool responsibility/observation contract를
  추가함.
- 2026-08-15: graph kernel에서 CLI/filesystem을 분리하고 provider-neutral pure
  boundary, schema, fixture와 provider substitution/fail-closed tests를 추가함.
- 2026-08-15: promotion-readiness roadmap와 Phase 4~6 계약을 선택하고 canonical
  source-bundle adapter, complete-or-unknown/overflow gate, recovery runbook,
  shadow false-negative·exact-candidate independent-review·governance-strength
  checker를 추가함. Synthetic fixture는 checker 검증으로만 기록하고 Phase 4는
  exact committed candidate의 독립 validation 대기로 유지함.
- 2026-08-15: current main과 accepted `origin/integration`이 동일 commit임을
  확인하고 settlement `allow_current_writer` 후
  `agent/work-coordination-promotion-readiness` branch로 이동함. Collector
  manifest admission과 일곱 deterministic component recovery drill을 추가함.
- 2026-08-16: NIST separation/assessment/RMF, SLSA digest/VSA, GitHub stale
  review, Kubernetes Audit/Warn/Deny, NETCONF confirmed commit, NMDA intended/
  operational state와 SRE canary를 비교해 assurance knowledge draft를 추가함.
  Reviewer eligibility를 review 결론에서 분리하고 governance permitted envelope,
  orthogonal control profile과 activation convergence를 검증하는 provider-neutral
  package를 구현함. 기존 v1 scalar review packet은 corrected promotion을 증명할
  수 없도록 `require_independent_knowledge_verification`으로 제한함.
- 2026-08-16: Six-mode 후보를 범위에서 제외하고 exact work-coordination
  `5f121d61` base의 isolated child를 선택함. NIST 800-53 Release 5.2.0, NIST RMF,
  SLSA VSA와 RFC 8342를 재검토해 knowledge verification을 reviewer eligibility
  선행 gate로 추가하고 activation plan/capability/installation/observer/freshness
  evidence를 v2 schema/checker와 별도 Phase 7 계획으로 구현함.
- 2026-08-17: Git commit/tree와 tracked collision review만으로
  same-physical-checkout multi-writer incident를 재구성했다. Terminal causality는
  unknown으로 보존하고, 기존 shared-worktree owner package에만
  generation-fenced baton을 추가하는 한 개 executable phase를 계획했다. Active
  parent settlement와 drift revalidation 전 integration은 금지했다.
- 2026-08-17: active parent의 disjoint plan-only drift를 재평가해 settlement를
  isolated candidate preparation blocker에서 rebase/integration predecessor로
  바로잡았다. 기존 shared-worktree owner에 closed schema, report-only checker,
  positive/stale examples와 47 focused tests를 추가했고 runtime/parent/integration은
  변경하지 않았다.
- 2026-08-17: 첫 candidate `7f8ad853` / tree `5523022a`의 독립 reject를 보존하고
  correction revision 2를 선택했다. Active-writer review, backlog admission,
  canonical path, parent evidence drift, predecessor waiter, validator eligibility,
  embedded privacy reproduction을 fail closed하는 61 focused tests로 확장했다.
- 2026-08-18: correction revision 2의 exact commit/tree를 accepted report-only
  baseline으로 보존하고 pending integration disposition을 private-overlay preparation
  objective로 대체했다. Exact binding, private materialization, A-settlement
  재관측, deterministic disposition, new-generation promotion, immutable review,
  expiry와 GC를 한 executable phase로 계획했으며 구현과 activation은 시작하지
  않았다.
- 2026-08-18: 선택된 single-phase plan을 closed private-overlay v1 schema,
  deterministic report-only evaluator, valid/stale-base fixtures와 28 focused
  adversarial tests로 구현했다. Existing owner loop/contract/hooks/knowledge만
  composition을 설명하도록 갱신했고 accepted generation-baton v1 파일,
  runtime/source, workspace/registry와 parent surfaces는 변경하지 않았다. Exact
  candidate는 독립 commit/tree validation 대기 상태다.
- 2026-08-18: 첫 private-overlay rejection fingerprint `6e2e6450...`을 exact-length
  correction으로 닫은 `c92906a`에서 tree object가 `subject.baseCommit`으로 통과하는
  두 번째 fingerprint `51a5a2d0...`을 재현했다. 이전 phase를 중지하고 P-WRC-016과
  두 rejection을 immutable history로 보존했다. User-authorized P-WRC-017 새 phase는
  evaluator/test 두 파일만 future write set으로 선택하고 direct Git object type,
  commit/tree identity, exact base/target blob lookup, SHA-1/SHA-256와 private
  `desiredBlob` boundary를 independently revalidate하도록 계획했다. 구현, acceptance,
  parent integration과 runtime activation은 시작하지 않았다. Exact-length-corrected
  baseline의 focused suite는 29 tests를 통과했다.
- 2026-08-18: P-WRC-017 correction을 `782f4cc7` report-only baseline으로 보존한
  뒤 P-WRC-018 external-tool operation separation plan을 선택했다. Common
  event/recipient/authority, provider adapter, version-matched owner guide, local
  execution envelope와 effect receipt를 분리하고 ambient worktree notice가 다른
  session의 assignment를 바꾸지 못하도록 closed schema/checker/examples/tests를
  추가했다. Runtime routing과 source/runtime module은 변경하지 않았다.

## POC 검토 결과

| 관점            | 관측                                                                                                                                                                                                  | disposition                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 요구사항/도메인 | logical worktree candidate와 physical running checkout authority를 분리하고 objective impact와 convergence를 별도 projection으로 유지함                                                               | pass-for-poc                              |
| 알고리즘        | exhaustive small-graph SCC oracle, 모든 4-node conflict graph의 bounded independent wave, permutation/digest invariant를 통과함                                                                       | pass-for-poc                              |
| 분산 상태       | target/contract drift, precedence/propagation cycle, acknowledgement/withdraw/effect/state blocker를 fail closed 처리함                                                                               | partial; runtime event replay unavailable |
| 권한/안전       | analyzer와 shadow report가 effect/acceptance authority를 명시적으로 부인하고 invalid input도 sanitized closed report로 반환함                                                                         | pass-for-report-only                      |
| 개인정보        | fixture는 id, digest, edge, state만 포함하고 prompt/transcript/reasoning/secret/runtime handle을 배제함                                                                                               | pass-for-fixture-scope                    |
| 호환성/모듈     | 기존 `worktree-request-coordination/v1` input/decision을 유지하고 embedded conflict projection만 pure helper를 재사용함; `agent-runtime`은 미변경                                                     | pass                                      |
| 운영/복구       | canonical adapter, manifest checker, recovery scenario checker/runbook과 7개 component drill은 구현됨; live provider collector, real-history label, event replay와 production drill은 없음            | retain-report-only                        |
| Promotion gate  | incomplete/unknown/overflow는 snapshot을 만들지 않는다. v1 boolean independence/scalar strength는 legacy로 제한하고, eligibility·exact digest·authority envelope·activation convergence를 별도 검사함 | pass-for-checker; actual review pending   |
| 성능            | complete-conflict synthetic snapshot 5회 관측에서 10/50/100/250 nodes의 median은 약 0.287/5.679/28.462/335.493ms였음                                                                                  | observation-only; no SLO                  |

선택 disposition은 `retain_report_only`다. POC 구현과 represented fixtures는
consumer-scope에서 완료됐지만 stronger runtime promotion의 entry evidence는 아직
충족되지 않았다. 성능 관측은 local Python 환경의 broad single-hyperedge
worst-shape 참고값이며 threshold나 production forecast가 아니다.

## 중지·rollback·잔여 위험

다른 writer가 owned path를 주장하거나 selected sequence, target HEAD 또는
candidate base가 바뀌면 현재 candidate를 중지하고 advertisement를 철회·대체한
뒤 baseline을 다시 잡는다. Rollback은 additive files와 package-local metadata
변경을 되돌리는 것으로 충분하며 runtime migration은 없다.

잔여 위험은 runtime/UI 미도입, private overlay/read-set/atomic promotion 부재,
filesystem 관측의 사후성, model-assisted objective classification 품질, mutable
resource vocabulary, event loss와 untracked session 누락이다. hard gate는 별도
capability와 receipt contract, replay/reconciliation, shadow runs, fixture coverage,
독립 review와 명시적 governance 승인 전에는 허용하지 않는다. Sequence 증가나
withdrawal은 source/runtime effect의 자동 rollback 증거가 아니다. 기존
shared-worktree preflight 실행기는 보수적인 predecessor mode를 유지한다.
Runtime 활성화는 새 request-coordination receipt를 기존 preflight와 명시적으로
합성해야 하며 legacy `shared_disjoint_writers` 또는 lock row의 이름만 바꿔서는
안 된다.

Private overlay의 locator-to-storage mapping, private index/object isolation,
mutation interception, event delivery, atomic generation acquisition/promotion과
crash-safe GC는 아직 runtime adapter가 증명하지 않았다. Changed terminal adapter가
planning Task delivery를 회복한 사실도 이 기능을 증명하지 않는다. Overlay
preparer는 두 번째 physical-checkout writer가 아니며, disjoint live writer를
요구하면 이 slice를 확대하지 말고 별도 path-lease capability로 replan해야 한다.

Private-overlay evaluator의 exact-length correction도 repository object semantics를
증명하지 않았다. Direct type 확인 없이 peeling을 type proof로 사용하면 tree/blob/
missing object가 commit/tree role을 통과할 수 있다. 새 phase가 이를 닫더라도 private
`desiredBlob`의 실제 byte/type/provenance는 runtime-private adapter evidence이며
shared repository lookup으로 대체할 수 없다. Parent worktree의 independently dirty
state도 task-root candidate와 분리해 유지하며 fresh settlement 전 parent rebase,
integration 또는 delivery를 금지한다.

Graph edge 누락은 보수적인 추가 edge보다 위험하다. Hyperedge pairwise expansion,
불완전 read set, stale capability와 duration/priority weight는 별도 unknown이다.
Coloring, matching, critical path, transitive reduction 또는 graph cache hit는
runtime authority나 acceptance로 승격하지 않는다.

POC 잔여 위험에는 synthetic fixture 편향, 실제 Orca/Codex history label 부재,
runtime event duplicate/out-of-order replay 미구현, live production edge collector 부재,
DSATUR의 비최적성, broad hyperedge의 제곱 증가와 독립 review 미수행이 포함된다.
Tool boundary는 equal normalized fact의 provider invariance만 증명하며, 실제
provider들이 동일 현실을 완전하게 관측한다는 것은 증명하지 않는다. Production
live adapter implementation, unavailable/degraded/duplicate/retry provider suite,
exact target binding, sanitized real-history comparison과 production recovery
drill이 후속 entry evidence다. Predecessor candidate commit/tree는
`5e7c01e920fd050a3fd4ab39c5eb4f618a81f57c` /
`8ad2d2d206c203f17c480d97d63e8cf91b1920e7`로 존재하지만 assurance correction이
그 candidate의 v1 review model을 supersede한다. 따라서 corrected candidate를 새
commit/tree로 freeze하고 Phase 4 독립 validation을 다시 받아야 하며, Phase 5
독립 safety/architecture review와 Phase 6 governance acceptance는 시작되지 않았다.

`apps/components/core-domain/agent-runtime`은 이번 slice에서 수정하지 않았다.

## 검증 장부

- generation-baton correction revision 2: focused checker 61 tests, 기존
  shared-worktree preflight 44 tests와 settlement 29 tests, pass. Closed JSON
  Schema는 strict AJV 2020-12로 compile했고 positive/stale-generation example
  모두 schema-valid했다. Strict loop package/architecture/link, plan readiness,
  artifact/reference knowledge fitness, focused Prettier, privacy와
  `git diff --check`, central governance fitness도 pass. Central fitness는 child에
  `node_modules`가 없어 repository-compatible dependency tree를 read-only로
  노출해 실행했다. 이 matrix는 supplied CAS observation의 deterministic
  evaluation을 검증할 뿐 atomic persistence, write interception, runtime wake,
  independent acceptance 또는 integration을 증명하지 않는다.
- same-physical-checkout sequencing planning slice: focused Prettier, strict loop
  link checks for the plan/knowledge/report surfaces, plan-readiness review,
  artifact/reference knowledge fitness, shared-worktree preflight 44 tests,
  worktree settlement 29 tests와 `git diff --check`, pass. Central governance
  fitness도 repository-compatible dependency tree를 read-only로 노출한 뒤 pass;
  isolated checkout의 첫 실행은 local `ajv/dist/2020` 부재만 보고했다. 이 결과는
  plan과 기존 checker의 일관성만 검증하며 sequencing implementation, independent
  review, acceptance 또는 integration evidence가 아니다.
- private-overlay preparation planning slice: focused Prettier, 네 planning-owner
  file의 strict link check, single-phase plan-readiness full coverage/no findings,
  strict shared-worktree loop package, artifact knowledge와 environment-secret
  privacy fitness, generation-baton 61 tests, preflight 44 tests, settlement 29
  tests, `git diff --check`와 central `npm run fitness`, pass. Central fitness는
  동일 package-lock digest의 sibling dependency tree를 read-only로 노출하고
  task-private Turbo cache를 사용했다. 이 결과는 계획과 기존 accepted baton
  boundary의 일관성만 검증하며 overlay schema/adapter/materialization, mutation
  interception, wake delivery, atomic generation promotion, independent review,
  GC, integration, disjoint-live-writer path lease 또는 activation evidence가 아니다.
- private-overlay preparation implementation candidate: 새 evaluator 29 current focused
  adversarial tests, generation-baton 61 tests, preflight 44 tests와 settlement
  29 tests, pass. Closed schema는 strict AJV 2020-12 compile을 통과했고 valid와
  invalid-stale-base example은 둘 다 schema-valid하며 evaluator가 각각
  `preparation_candidate`와 `stale`를 반환했다. Strict loop package와 artifacts/
  plan/report link checks는 issues 0, warnings 0이고 plan readiness는 모든 concept
  coverage true/findings 없음이었다. Artifact knowledge 47 pages, environment-
  secret privacy, focused Prettier, `git diff --check`와 `npm run fitness`도 pass.
  Repository-compatible sibling dependency tree는 validation 중에만 read-only
  symlink로 노출했고 task-private Turbo cache와 symlink를 모두 제거했다. 이
  matrix는 supplied evidence의 deterministic report-only classification만 검증하며
  storage adapter, complete mutation interception, event delivery, generation
  acquisition/promotion, GC deletion, independent acceptance, integration, runtime
  activation 또는 disjoint-live-writer path lease를 증명하지 않는다.
- private-overlay Git object-type revalidation planning slice: baseline
  `c92906ae475719bb5dcb7a66b9ffa3108b82194d` / tree
  `04e6606b6ba9db06df78fca4f1b7dd92193ceb49`와 empty dirty-manifest digest를
  고정하고, tree object `aa93a11706d460d8c95d65440ab270f372b0b620`이
  `subject.baseCommit`으로 통과하는 defect를 재현했다. Historical fingerprints
  `6e2e64506ff04a8e8f24c05f54abbea466cd1bfc61c9f1ec9dc8d9a44acd1643`와
  `51a5a2d0a18ca14567f7c9e4fede9e3a5f14810c6c3785b6947fcaf9965d759b`를
  보존하고 evaluator/test exact two-file future write set, missing/wrong-type
  precedence, base/target exact tree lookup, SHA-1/SHA-256와 private desired-object
  boundary, exact candidate freeze와 independent read-only review를 선택했다. 이
  planning check는 아직 implementation, independent acceptance, parent settlement,
  integration 또는 activation evidence가 아니다.
- active-work operation unit/schema: 151 tests, pass. Strict AJV 2020-12 compile,
  typed-edge, transitive-component, conflict-free-wave, session-order, structural
  fail-closed, exhaustive SCC, bounded independent-wave, provider substitution,
  unavailable/digest/raw-field boundary fixture를 포함한다.
- promotion readiness focused: canonical adapter 9 tests와 shadow/recovery/
  independent-review/governance checker 15 tests, collector manifest 9 tests와
  deterministic recovery drill 9 tests, pass. 관련 schema가 strict AJV 2020-12
  validation을 통과함. Synthetic accepted-review와 component drill fixture는
  실제 acceptance나 production recovery가 아니다.
- assurance/control transition focused: 22 tests, pass. v1 knowledge-verification
  legacy gate, self/candidate-drift/correlated knowledge verifier, self-eligibility,
  implementation-owner review, 동일 reviewer, unknown/unbound correlation,
  relationship conflict, policy/evidence drift, review rejection, governance
  self-approval/stale authority, failure-mode envelope, 별도 activation plan과
  desired/installed/observed divergence, distinct observer/receipt/freshness를 포함한다. Accepted shadow fixture는
  schema/checker 예제일 뿐 실제 eligibility·governance·activation evidence가 아니다.
- assurance agent authority focused: 15 tests, pass. Verifier/issuer/reviewer/
  delegate profile binding, exact subject, runtime provenance, unknown/shared
  correlation, self-conflict, stale authority와 report-only shadow envelope를
  검증한다. Ready fixture는 dispatch admission 예제일 뿐 실제 qualification,
  review, governance acceptance 또는 phase transition evidence가 아니다.
- graph shadow replay: suite digest
  `a5210e3f7e7a4a0c587c99ccce97ab751a12bd6befd270d567e76507bc4e8be7`,
  4/4 pass, authority effect none.
- graph snapshot schema: valid-ready, conflict-chain, invalid-cycle,
  stale-nonconverged 4개 fixture가 strict AJV 2020-12 validation을 통과함.
- tool-observation schema와 valid-tool-observation fixture가 strict AJV 2020-12
  validation을 통과함.
- strict loop package: issues 0, warnings 0.
- graph/request contract, knowledge, selected plan과 report link checks: issues 0,
  warnings 0.
- artifact knowledge fitness: 43 indexed pages, pass. 새 assurance page는
  독립 knowledge review 전까지 의도적으로 `draft`/`revise` 상태다.
- loop architecture: issues 0, warnings 0.
- focused Prettier check와 `git diff --check`: pass.
- `npm run fitness`: pass.
- `npm run typecheck`: TypeScript source/module을 변경하지 않은 documentation과
  report-only Python evaluator slice이므로 실행하지 않았다.

Corrected candidate는 branch
`judangs/agent-work-coordination-promotion-readiness`, frozen base
`origin/integration@e7e34143fb1c16ae6224a160085926b082e29a37`에서 준비한다.
Commit 후 exact branch HEAD/tree와 component evidence digest는 generated review
packet에 바인딩하며 tracked 문서에 self-referential candidate id를 쓰지 않는다.
독립 acceptance와 delivery authority는 아직 없다.
