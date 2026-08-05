# EM4 P2-B2-A lifetime-owner implementation notes

## Scope and result

이 문서는 base `a335a96`의
`PromptRunShadowModeBindingLifetimeOwner`, binding registry port, in-memory adapter 및
focused tests를 기준으로 한 B2-A 코드 분석이다. 제품 코드는 수정하지 않았다.

결론은 다음과 같다.

- registry port와 in-memory adapter는 이미 B2-A reservation에 필요한 exact validation,
  revision, expiry 및 terminal-preserve 계약을 제공한다;
- production 변경의 중심은 기존 singleton lifetime owner 내부 상태와
  `reserveForContinuation()` 한 메서드다;
- 별도 handle/revision/reservation map 또는 공개 carrier는 필요하지 않다;
- existing owner test의 B2-negative assertion은 B2-A 계약으로 교체하고, owner-focused
  correlation/one-shot/revision/expiry/terminal tests를 추가해야 한다.

## Current state and exact gap

### Lifetime owner

현재
`application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.ts`
의 상태는 다음과 같다.

- `LocalCandidate`는 `lease`, candidate `expiresAt`, `busy`만 보존한다(lines 20-24).
- `AttachedBinding`은 `handle`, candidate `expiresAt`, current `revision`, `busy`만
  보존한다(lines 26-31).
- `createCandidate()`는 validated/copy된 claimed principal을 registry에 전달하지만 local
  candidate에는 보존하지 않는다(lines 169-205).
- `attach()`는 handle/revision/expiry만 `AttachedBinding`으로 이동한다(lines 227-287).
- `retain()`은 성공 revision을 동일 attached object에 갱신한다(lines 290-319).
- `terminal()`은 current revision으로 registry를 호출하고
  `reserved_for_continuation`이면 mapping을 유지한다(lines 321-353).
- `sweepExpiredAttached()`는 `AttachedBinding.expiresAt`으로 local ownership을 제거한다
  (lines 402-415).
- `allocationsByHandle`은 registry candidate creation order를 mirror하며, attached object의
  orchestrator key를 추적한다(lines 125-128, 418-437).

따라서 owner는 handle과 revision을 정확히 알고 있지만, `reserve()`에 필요한 canonical
request/task/principal을 candidate 이후 잃어버린다. 또한 reservation 성공 뒤 revision과
연장된 expiry를 local state에 반영할 API가 없다.

### Registry port

`application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`의 기존 계약은
충분하다.

- `ReservePromptRunShadowModeBindingInput`은 handle/current revision과 함께 request,
  optional task, claimed principal, coordination, old orchestrator, sub-agent, expiry를 모두
  요구한다(lines 252-260).
- `PromptRunShadowModeBindingTransitionResult`는 state/revision 및 private reservation
  id/expiry를 반환한다(lines 215-223).
- `PromptRunShadowModeBindingRegistry.reserve()`와 `terminal()`은 이미 port에 있다
  (lines 311-325).

B2-A 때문에 port type, public DTO 또는 package export를 추가하지 않는다. lifetime owner는
domain의 existing `ContextEvidenceContinuationCommand` type을 application-private input으로
직접 import하면 된다.

### In-memory adapter

`InMemoryPromptRunShadowModeBindingRegistry.reserve()`는 이미 다음을 수행한다
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:288-336`).

1. sweep 및 exact input shape validation;
2. handle과 expected revision 검증;
3. state가 `attached | retained`인지 확인;
4. record의 request, optional task, principal, orchestrator와 input을 exact 비교;
5. coordination/sub-agent stable ref 및 future expiry 검증;
6. state를 `reserved_for_continuation`으로 변경하고 expiry/reservation을 저장;
7. revision을 1 증가시켜 frozen result를 반환.

`terminal()`은 reserved state에서 finalization 없이 같은 record를 반환한다(lines
557-565). Adapter의 lazy sweep는 reservation expiry가 지나면 record를 expired로 만든다
(lines 688-698). B2-A production adapter 변경은 필요하지 않다.

## Required private types

### 1. Canonical correlation retained from candidate creation

owner 파일 안에 다음과 같은 private value를 둔다.

```ts
interface CanonicalBindingCorrelation {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
}
```

`LocalCandidate`와 `AttachedBinding`이 이 value를 각각 하나씩 참조하게 한다. 별도 global
map을 만들지 않는다. `createCandidate()`가 이미 계산한 validated `requestRefId`, optional
`taskRefId`, frozen `copyPrincipal(...)`로 correlation을 만들고, registry에도 input 원본이
아닌 이 canonical 값들을 전달한다. caller가 candidate 생성 후 input/principal object를
변경해도 reservation facts가 바뀌면 안 된다.

attach 성공 시 같은 correlation object를 `AttachedBinding`으로 이동한다. 복원 또는
request-ref 역조회는 하지 않는다.

### 2. Reservation state on the existing attached object

`AttachedBinding`은 다음과 같이 확장한다.

```ts
interface AttachedContinuationReservation {
  readonly reservationId: string;
  readonly coordinationId: string;
  readonly subAgentRunId: string;
  readonly expiresAt: number;
}

interface AttachedBinding {
  readonly handle: PromptRunShadowModeBindingHandle;
  readonly correlation: CanonicalBindingCorrelation;
  expiresAt: number;
  revision: number;
  busy: boolean;
  reservationAttempted: boolean;
  reservation?: AttachedContinuationReservation;
}
```

`expiresAt`은 더 이상 readonly일 수 없다. reserve 성공 시 candidate expiry에서 exact
reservation expiry로 교체해야 하기 때문이다. handle, allocation record 및 old
orchestrator map entry는 그대로 유지한다.

successful reservation과 actual command object identity의 association은 private
`WeakMap<ContextEvidenceContinuationCommand, AttachedBinding>`으로 둘 수 있다. 이 map은
handle/revision state의 두 번째 소유자가 아니다. 후속 B2-B가 같은 in-process command
object만 claim할 수 있게 하는 identity index일 뿐이며, clone/serialization/reconnect
reconstruction은 lookup에 실패한다. 이후 claim 시 반드시
`attachedByOrchestrator.get(command.orchestratorRunId) === attached`, stored reservation,
revision/expiry를 다시 검증해야 한다.

WeakMap value는 command content를 복사하지 않고, enumerable storage도 만들지 않는다.
expiry/capacity/terminal finalization으로 attached mapping이 사라지면 stale WeakMap lookup도
유효한 owner로 인정하지 않는다.

### 3. Lifetime result vocabulary

`LifetimeOperation`에 `reserve_continuation`을 추가한다. 최소 failure vocabulary는 다음을
구분해야 focused test와 review가 실패 원인을 확인할 수 있다.

```ts
type LifetimeFailure =
  | /* existing */
  | 'correlation_mismatch'
  | 'reservation_already_attempted'
  | 'reservation_result_invalid';
```

registry throw는 existing `registry_rejected`, invalid command/input은 `invalid_input`, active
operation 충돌은 `binding_busy`, old binding 부재는 existing `binding_missing`을 사용한다.
이 vocabulary는 모두 application-private이며 public reply/event에 포함하지 않는다.

## Required owner method

최소 API는 다음 한 개다.

```ts
interface ReserveContinuationInput {
  readonly command: ContextEvidenceContinuationCommand;
}

reserveForContinuation(
  input: ReserveContinuationInput,
): LifetimeResult<undefined>
```

caller는 task, principal, handle, revision, reservation id, expiry 또는 성공 boolean facts를
제공할 수 없다. command에는 existing public fields만 있고 private result는
`completed(undefined)`이다. reservation id와 revision은 owner 내부에 남는다.

### Validation and mutation order

권장 구현 순서는 아래와 같다.

1. lazy sweep를 수행한다;
2. wrapper와 command가 plain exact shape이며 kind/status/evidence kind가 각각
   `resume_with_context_evidence`/`ready`/`coordination_response`인지 확인한다;
3. request/orchestrator/sub-agent/coordination ref를 기존 owner validators로 검증한다;
4. command.orchestratorRunId로 exact `AttachedBinding`을 찾는다;
5. stored canonical request와 command.requestRefId를 비교한다;
6. `busy`와 `reservationAttempted`를 검사한다;
7. owner clock으로 bounded reservation expiry를 계산하고 safe integer/future 여부를
   검증한다;
8. registry 호출 직전에 `reservationAttempted = true`, `busy = true`로 바꾼다;
9. stored handle/current revision/request/optional task/copied principal과 command의
   coordination/orchestrator/sub-agent 및 owner expiry로 `registry.reserve()`를 호출한다;
10. result가 exact `reserved_for_continuation`, next revision, non-empty reservation id,
    exact expiry를 포함하는지 검증한다;
11. 성공한 경우 동일 attached object의 revision/expiry/reservation을 갱신하고 exact command
    identity를 WeakMap에 연결한 뒤 busy를 해제한다.

wrong request/orchestrator 등 owner가 call 전에 확인 가능한 mismatch는
`reservationAttempted`를 설정하기 전에 거절해야 한다. malformed/foreign input이 rightful
reservation 시도를 태우는 DoS 경로가 되어서는 안 된다. coordination/sub-agent의 실제
resolved-session/run association은 B2-A negotiation seam owner가 registry 호출 전에
검증한다; lifetime owner는 non-empty stable refs만 저장하며 prompt/request 내용으로 관계를
추론하지 않는다.

### Owned expiry

reservation expiry는 caller input이 아니라 owner clock과 bounded TTL로 계산한다. 현재 B1
candidate path가 사용하는 300,000ms와 동일한 private constant가 최소 변경이다.

```text
reservationExpiresAt = ownerNow + 300_000
```

overflow, unsafe clock 또는 non-future result는 contained failure다. configurable TTL을
추가한다면 constructor의 optional 마지막 인자로만 두고 `1..300_000` 같은 hard maximum을
검증해야 한다. composition에서 임의의 unbounded 값을 전달하게 만들지 않는다.

registry 성공 후 `attached.expiresAt`을 `result.reservation.expiresAt`으로 반드시 바꾼다.
그렇지 않으면 candidate expiry가 지난 직후 old terminal의 `sweepExpiredAttached()`가
registry에는 살아 있는 reservation의 local owner를 먼저 제거한다.

### Revision and terminal interplay

- attached 또는 retained의 현재 `attached.revision`만 expected revision으로 사용한다;
- success result의 revision을 old terminal보다 먼저 local record에 쓴다;
- central terminal은 updated revision으로 registry를 호출한다;
- registry가 `reserved_for_continuation`을 반환하면 current `terminal()`처럼 mapping,
  allocation 및 reservation을 보존한다;
- terminal result revision도 local revision에 반영한다;
- terminal이 ordinary closed를 반환하면 mapping을 제거하고 allocation을 final로 만든다;
- reserve 성공은 allocation map을 delete/reinsert하거나 creation order를 바꾸지 않는다.

## One-shot and failure behavior

`reservationAttempted`는 validated exact owner가 registry 호출을 시작하기 직전에 true가
되고, throw/reject 뒤에도 false로 되돌리지 않는다. 이는 registry 자체의 revision guard와
별도로 same command/reentrant resolution replay가 두 번째 reserve를 시작하지 못하게 한다.

| Edge                            | required local outcome                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| binding missing/expired/evicted | `unavailable(binding_missing)`, registry reserve 없음                                                                          |
| invalid command                 | `contained(invalid_input)`, rightful binding attempt는 미소비                                                                  |
| request/orchestrator mismatch   | `contained(correlation_mismatch)`, attempt 미소비                                                                              |
| binding busy                    | `contained(binding_busy)`                                                                                                      |
| already attempted               | `contained(reservation_already_attempted)`, registry 재호출 없음                                                               |
| registry throws before mutation | busy만 해제; revision/expiry/correlation/key 유지; old terminal이 ordinary close                                               |
| registry mutates then throws    | local reservation capability를 만들지 않음; replay 금지; stale terminal failure는 contained되고 bounded registry expiry가 정리 |
| malformed success result        | local revision/reservation을 신뢰하지 않음; replay/claim 금지; bounded expiry/terminal cleanup                                 |
| reserve success                 | revision/expiry/reservation/command identity를 같은 attached object에 설치                                                     |
| old terminal after success      | registry reservation과 local mapping 보존                                                                                      |

registry rejection 후 reserve retry는 허용하지 않지만 terminal ownership은 유지한다. 이는
B1의 transient terminal retry와 충돌하지 않는다. reserve failure 이후 즉시 이어지는 old
terminal은 original revision으로 ordinary binding을 닫을 수 있다. private error는 기존
settlement/continuation 밖으로 throw하지 않는다.

## Exact file-level implementation boundary

### Production file to modify

- `application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.ts`
  - import existing `ContextEvidenceContinuationCommand`;
  - add canonical/reservation private types;
  - extend `LocalCandidate`, `AttachedBinding`, operation/failure union;
  - retain canonical values in `createCandidate()` and move them in `attach()`;
  - add owner-owned TTL calculation and `reserveForContinuation()`;
  - update reservation revision/expiry before central terminal;
  - retain creation-order allocation semantics.

### Production files not required for B2-A owner patch

- `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts` — existing port
  sufficient;
- `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts` — existing
  reserve/terminal behavior sufficient;
- Gateway domain/public DTO/package export — 변경 금지.

Negotiation seam wiring is a separate B2-A integration patch in
`negotiation-resolution-workflow.service.ts` and `coordination.providers.ts`; it must inject
this same singleton owner. 이 문서의 owner patch가 별도 registry instance를 만들면 안 된다.

## Focused owner tests

기존
`prompt-run-shadow-mode-binding-lifetime-owner.test.ts`의 helper와 real registry fixture를
재사용한다. `fakeRegistry().reserve`의 “outside B1” throw default는 유지할 수 있지만, B2-A
tests마다 explicit override한다.

### Mandatory additions

1. **canonical request/task/principal retention**
   - candidate input principal을 create 후 mutate한다;
   - attach 후 reserve한다;
   - `registry.reserve`가 original copied principal, exact request 및 optional task를 받은
     것을 검증한다.
2. **optional task absence**
   - no-task candidate가 reserve input에도 `taskRefId` key를 만들지 않는지 확인한다.
3. **attached revision**
   - attach revision `1`을 reserve expected revision으로 사용한다.
4. **retained revision**
   - retain revision `2` 뒤 reserve가 exact `2`를 사용하고 success revision `3`을 설치한다.
5. **owner expiry**
   - clock `100`, TTL `300_000`이면 registry reserve expiry와 local post-reserve terminal
     behavior가 `300_100`을 기준으로 동작하는지 확인한다.
6. **candidate-expiry replacement**
   - candidate expiry 이후지만 reservation expiry 전으로 clock을 진행한다;
   - owner terminal이 local binding을 sweep하지 않고 registry terminal을 호출해
     reservation을 보존하는지 확인한다.
7. **reserve then terminal**
   - call order가 `reserve(expected revision 1) -> terminal(expected revision 2)`이며 terminal
     disposition이 `reservation_preserved`인지 real registry로 검증한다.
8. **retained reserve then terminal**
   - `attach -> retain -> reserve -> terminal` revision sequence `1 -> 2 -> 3 -> 3`과 same
     handle을 확인한다.
9. **missing/expired/evicted binding**
   - unavailable이고 registry.reserve가 호출되지 않는다.
10. **command validation and owner mismatch**
    - no/blank refs, wrong kind/status/evidence kind, request mismatch, orchestrator mismatch는
      contained이며 registry 호출이 없다;
    - 이후 rightful command는 여전히 성공할 수 있어야 한다.
11. **one-shot success replay**
    - same command와 cloned equal command의 두 번째 호출이 모두 registry를 재호출하지
      않는다.
12. **one-shot failure replay**
    - first registry throw 이후 같은/clone command가 재시도되지 않는다;
    - 이어지는 terminal은 original revision으로 ordinary close를 시도한다.
13. **reentrant reserve**
    - fake registry.reserve callback 중 same owner method 재호출은 `binding_busy`이고 outer
      call만 한 번 성공한다.
14. **malformed registry result**
    - missing reservation, wrong state, unsafe/stale revision, mismatched expiry/id에서
      `reservation_result_invalid`이며 command identity/transfer capability가 생기지 않는다.
15. **capacity order unchanged**
    - A/B reverse attach 후 A 또는 B를 reserve하고 C를 create해도 registry creation-order
      eviction과 `allocationsByHandle` order가 바뀌지 않는다.
16. **private shape**
    - command/result JSON과 existing public-facing objects에 handle/revision/reservation/
      principal/expiry가 추가되지 않는다.

기존 test `never exposes or invokes B2 reserve, consume, or transition authority`는 B2-A에서
더 이상 유효하지 않다(lines 617-632). 이를 다음 두 assertion으로 교체한다.

- owner는 `reserveForContinuation`만 새로 노출하고 `consume`/transition authorizer는 아직
  노출·호출하지 않는다;
- ordinary attach/retain/terminal 경로는 complete command가 없으면 registry.reserve를
  호출하지 않는다.

## Focused registry tests

adapter production 변경은 필요 없지만 existing registry suite를 B2-A gate에서 반드시
재실행한다. 특히 현재 tests의 다음 근거를 유지한다.

- late reserve validation is retryable (`...registry.test.ts:625-653`);
- cancel/reserve race has one winner (`:655-697`);
- terminal preserves reservation and terminal-before-reserve rejects (`:721-766`);
- duplicate reserve has one revision winner (`:768-794`);
- expiry/cancel/consume races remain single-winner (`:869-920`).

추가할 focused adapter case는 한 개의 table-driven test면 충분하다.

- attached record에 대해 request, optional task, each principal component, orchestrator를
  하나씩 drift시킨 reserve input을 거절한다;
- invalid attempt마다 state/revision을 소비하지 않고, 마지막 exact input은 성공한다;
- success result의 revision은 `attached.revision + 1`, expiry는 exact requested expiry,
  terminal result는 same reserved revision/state임을 검증한다.

이 test는 owner가 canonical facts를 올바르게 전달한다는 test와 adapter가 이를 독립적으로
검증한다는 test를 분리한다.

## B2-A completion gate

B2-A owner slice는 다음이 모두 성립할 때만 구현 완료로 볼 수 있다.

```text
candidate canonical facts retained
  -> exact persisted orchestrator attachment
  -> optional retain updates revision
  -> complete-command-only one-shot reserve
  -> owner clock/TTL expiry
  -> same attached object revision/expiry update
  -> old central terminal preserves reservation
```

owner/registry focused suites, negotiation ordering integration, Chat Gateway typecheck,
lint/test/build, governance fitness, Prettier, `git diff --check`, private-carrier negative
scan이 통과해야 한다. B2-A는 reservation-before-terminal까지만 활성화하며 consume,
transition authorization, successor attempt transfer는 후속 B2-B/B2-C 독립 gate 전까지
계속 dormant여야 한다.
