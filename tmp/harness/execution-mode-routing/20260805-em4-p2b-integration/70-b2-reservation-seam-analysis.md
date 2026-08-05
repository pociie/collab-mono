# EM4 P2-B2 reservation seam analysis

## Decision

`PASS-B2-RESERVATION-DESIGN`

Base `a335a96`의 P2-B1 lifetime owner와 `15-independent-acceptance.md`의 P2-B2
계약을 대조한 결과, complete `ContextEvidenceContinuationCommand` 생성 이후 old
orchestrator terminal settlement 이전에 reservation을 삽입할 수 있는 단일한
application-private seam이 존재한다. 공개 command/DTO/domain을 변경하지 않고 B1 owner를
최소 확장해 exact correlation, current revision, bounded expiry를 한 소유자 아래에 둘 수
있다.

이 문서는 preflight 설계 결과이며 제품 코드는 수정하지 않는다. 또한 successor
preparation, Runtime transition authorization, consume, 새 attempt 등록은 후속 P2-B2
구현/검토 범위다.

## Actual seam and ordering

현재 실행 순서는 다음과 같다.

1. `NegotiationResolutionWorkflowService.apply()`가 resolved session의 orchestrator와
   sub-agent를 server run registry에서 읽는다
   (`negotiation-resolution-workflow.service.ts:56-60`).
2. `CoordinationResolution.concludeForExecution()`를 호출해 결론을 만든다
   (`negotiation-resolution-workflow.service.ts:71-74`).
3. `request_context` 분기는 primary run과 response가 있을 때
   `ContextEvidenceContinuationCommand`를 materialize한다
   (`coordination-resolution.ts:88-121`, `coordination-outcome.ts:122-141`).
4. 현재 코드는 즉시 `settleCoordinationResolution()`로 진입한다
   (`negotiation-resolution-workflow.service.ts:75`).
5. settlement는 trace, sub-agent patch, orchestrator patch, reply 순으로 적용한다
   (`coordination-resolution-settlement.ts:65-72`).
6. orchestrator completed patch는 `PromptRunTransitionRecording.updateOrchestrator()`의
   successful store save 이후 `finally` terminal notifier를 호출한다
   (`prompt-run-transition-recording.ts:67-108`). B1 owner의 `terminal()`은 이미
   `reserved_for_continuation`을 보존한다.

따라서 허용되는 exact insertion point는 아래 한 곳이다.

```text
conclusion = CoordinationResolution.concludeForExecution(...)
  -> conclusion.kind/command 및 실제 run 연관 검증
  -> private lifetimeOwner.reserveForContinuation(command)
  -> settleCoordinationResolution(ctx, conclusion)
  -> old orchestrator successful terminal save
  -> central terminal notification preserves reservation
  -> existing reply/result/publication unchanged
```

`CoordinationWorkflowService.resolve()`에서 `apply()` 반환 이후 예약하면 old terminal이
이미 실행된 뒤이므로 늦다. `ChatPromptWorkflowService.resumeWithContextEvidence()`도 더 늦다.
반대로 central terminal notifier는 command, sub-agent, coordination을 알지 못하므로 예약
소유자가 될 수 없다. `coordination-resolution-settlement.ts`에 generic callback을 추가할
필요도 없다.

## Complete-command and run-correlation gate

reservation call은 다음 조건을 모두 만족할 때만 수행한다.

- `conclusion.kind === 'context_continuation_requested'`;
- `conclusion.continuationCommand`가 실제로 존재한다;
- command의 kind/status/evidence kind가 각각
  `resume_with_context_evidence`/`ready`/`coordination_response`다;
- command의 coordination/request/orchestrator 값이 resolved session의
  `id`/`requestRefId`/`orchestratorRunId`와 일치한다;
- 조회한 orchestrator가 존재하며 그 id와 requestRefId가 command와 일치한다;
- 조회한 primary sub-agent가 존재하며 id가 command.subAgentRunId와 같고,
  `primaryRun.orchestratorRunId === command.orchestratorRunId`다.

불일치는 private reservation만 생략한다. 기존 settlement, reply, 상태 발행 및 ordinary
continuation을 차단하거나 다시 작성하지 않는다. command가 없는 `request_context`, 다른
action, missing/mismatched run은 모두 `no reservation`이다.

## Exact correlation ownership

공개 command에는 task와 principal이 없으며, 이를 추가하는 것은 금지된다. 따라서 B1
owner가 candidate 생성 시 이미 받은 canonical correlation을 보존해야 한다.

| Correlation      | authoritative source                                    | reservation rule                                                      |
| ---------------- | ------------------------------------------------------- | --------------------------------------------------------------------- |
| old request      | candidate의 `requestRefId` + complete command           | 두 값 exact match; request-only lookup 금지                           |
| old task         | candidate의 optional `taskRefId`                        | owner가 immutable 보존; command나 `taskRefByRequestId`로 재구성 금지  |
| old principal    | candidate의 copied `client.id/teamId/userId`            | owner가 immutable 보존하고 registry canonical principal과 exact match |
| old orchestrator | successful attach의 persisted orchestrator id + command | owner map lookup과 registry record가 모두 exact match                 |
| sub-agent        | complete command + server run association check         | command id를 저장하되 old orchestrator 소속임을 예약 전에 검증        |
| coordination     | resolved session + complete command                     | session id와 exact match 후 reservation에 저장                        |

특히 현재 resolver의 `client.id`만으로 principal을 재구성하거나, request ref로 task/principal을
역조회하거나, reconnect를 동일 principal로 간주해서는 안 된다. 이후 successor transfer는
새 요청의 exact claimed principal을 이 stored old principal과 비교해야 하며 reconnect
mismatch에서는 ordinary continuation만 허용한다.

## Minimal B1 lifetime-owner extension

`PromptRunShadowModeBindingLifetimeOwner`만 handle/revision을 소유하므로 registry의
`reserve()`를 직접 호출하는 새 workflow/service를 만들지 않는다. 최소 확장은 다음과 같다.

1. `LocalCandidate`에 immutable `requestRefId`, optional `taskRefId`, copied
   `claimedPrincipal`을 보존한다.
2. attach 성공 시 위 correlation을 `AttachedBinding`으로 이동한다.
3. `AttachedBinding`에 `reservationAttempted`와 private reservation
   (`reservationId`, `coordinationId`, `subAgentRunId`, `expiresAt`)을 둔다. 별도 unbounded
   lookup map은 만들지 않는다.
4. owner에 application-private 메서드 하나를 추가한다.

```ts
reserveForContinuation(input: {
  readonly command: ContextEvidenceContinuationCommand;
}): LifetimeResult<{ readonly disposition: 'reserved' }>
```

이 API는 task, principal, handle, revision, reservation id 또는 expiry를 caller input으로
받지 않는다. owner가 attached record에서 canonical request/task/principal/handle/current
revision을 가져오고 command에서 orchestrator/sub-agent/coordination만 추출한다. 성공
결과도 opaque private disposition만 반환하며 reservation id/revision을 negotiation result나
command로 돌려보내지 않는다. 실제 reservation material은 같은 singleton owner 안에 남겨
후속 challenge/consume coordinator가 exact correlation으로만 해석하게 한다.

`NegotiationResolutionWorkflowService`에는 이 메서드만 가진 작은 private collaborator
interface를 주입한다. 호출 전체를 `try/catch`로 감싸 owner 구현 오류도 기존 settlement에
영향을 주지 않게 한다. composition은 이미 submission과 RunRegistry가 공유하는 동일
`PromptRunShadowModeBindingLifetimeOwner` singleton을 negotiation resolution에도 주입한다.

## Revision and expiry ownership

- `expectedRevision`은 오직 `AttachedBinding.revision`에서 읽는다. retain 성공으로 증가한
  최신 revision을 사용하며 caller가 숫자를 제공할 수 없다.
- reservation 성공 시 registry가 반환한 revision으로 owner의 revision을 즉시 갱신해야
  한다. 그래야 이어지는 old terminal notification이 같은 revision으로 reservation을
  보존한다.
- expiry는 owner clock과 고정된 bounded continuation TTL(권고 기본값 300,000ms)로
  `now + TTL`을 계산한다. caller가 expiry를 선택할 수 없다.
- registry가 반환한 reservation expiry를 검증하고 `AttachedBinding.expiresAt`도 그 값으로
  갱신한다. 기존 attached expiry를 그대로 두면 central terminal 직전 local sweep가 방금
  성공한 reservation owner를 제거할 수 있다.
- clock/overflow/invalid result는 contained failure다. timer/event bus를 추가하지 않고 기존
  bounded capacity와 lazy expiry를 유지한다.

현재 registry `reserve()`는 attached/retained 상태, exact request/task/principal/
orchestrator, current revision 및 future expiry를 이미 재검증하고 reservation id를 생성한다
(`in-memory-prompt-run-shadow-mode-binding-registry.ts:288-336`). 따라서 port/adapter public
shape 변경은 필요하지 않다.

## One-shot and failure containment

`reservationAttempted`는 registry 호출 전에 설정하고 실패해도 되돌리지 않는다. 이에 따라
같은 command/resolution의 재진입 또는 replay는 두 번째 reserve를 수행할 수 없다.

- binding missing/expired/evicted: `unavailable`; 기존 settlement와 continuation 진행;
- correlation mismatch/invalid command/busy/already attempted: contained; 기존 흐름 진행;
- registry reject/throw: contained, current attached ownership은 terminal delivery를 위해
  유지하되 reservation 재시도는 금지;
- 정상 실패 후 old terminal: ordinary attached/retained binding을 기존처럼 close;
- 성공 후 old terminal: updated revision으로 호출되어
  `reserved_for_continuation`을 보존;
- registry가 mutate 후 throw하거나 malformed result를 반환하는 비정상 adapter: local
  reservation capability는 발행하지 않으며 replay/consume을 금지하고 bounded registry
  expiry가 정리하게 한다;
- settlement가 reservation 성공 후 trace/persistence/publisher에서 throw: 기존 throw를
  보존하고 reservation은 consume하지 않으며 bounded expiry에 맡긴다.

reservation failure를 이유로 `resumeWithContextEvidence()`의 호출 여부, boolean, 오류 reply,
run transition, trace, public event를 바꾸지 않는다. 실패를 공개 log/event/trace에 싣지 않는다.

## Required implementation and tests

최소 production 변경 후보는 P2-B2 allowed boundary 안의 다음 파일뿐이다.

- `application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.ts`;
- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.ts`;
- `composition/coordination.providers.ts`;
- 위 파일의 focused tests와 private integration test.

`coordination-resolution-settlement.ts`, Gateway domain/public ports, command/result DTO,
Socket/CLI/RSC/React, Agent Runtime, Conversation은 reservation seam 구현을 위해 수정할 이유가
없다.

필수 검증 항목은 다음과 같다.

- complete command에서만 `reserve -> updateSubAgent -> updateOrchestrator/terminal -> reply`
  순서가 성립한다;
- no command와 모든 run/session mismatch에서 reserve가 호출되지 않는다;
- retained revision을 사용하고 성공 revision/expiry를 owner가 갱신한다;
- canonical optional task와 copied old principal을 사용하며 caller substitution이 불가능하다;
- reserve 성공 후 central terminal이 reservation을 보존한다;
- reserve throw/reject/malformed result 후 기존 settlement와 continuation이 deep-equal이다;
- failed reserve 및 successful reserve의 duplicate/replay가 registry를 두 번 호출하지 않는다;
- two-reserve, reserve-versus-terminal, expiry-versus-terminal ordering에서 한 owner만 이긴다;
- reservation id/revision/expiry/principal/handle이 public command/result/event/trace/status에
  나타나지 않는다;
- same singleton owner가 submission attach, negotiation reserve, RunRegistry terminal에
  공유된다.

## Final boundary

이 설계로 reservation-before-terminal만 안전하게 구현 가능하므로
`PASS-B2-RESERVATION-DESIGN`이다. 다만 이 판정은 reservation seam의 구현 착수만 허용한다.
reserved successor consume을 활성화하려면 별도 단계에서 prepared successor, fresh Runtime
derivation, exact run-cancellation claimant, transition authorizer, atomic consume 및 successor
attempt registration의 전체 P2-B2 ordering/race matrix를 구현하고 독립
`PASS-CONTINUATION-TRANSFER`를 받아야 한다.
