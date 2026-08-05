# EM4 P2-B2-A negotiation seam independent review

## Decision

`RETURN`

Negotiation seam의 production 구현과 composition dormancy 자체에서는 즉시 수정해야 할
행동 결함을 찾지 못했다. 그러나 controlling checklist
`80-b2a-review-checklist.md`가 mandatory로 지정한 negotiation focused evidence가 일부만
구현되어 있다. 현재 상태로는 독립 `PASS-NEGOTIATION-SEAM`을 발급할 수 없다.

이 검토는 reviewer 관점에서 negotiation service/test와 composition dormancy test만
대상으로 했다. reviewer 본인이 구현한 lifetime owner 및 그 test의 적합성은 이 판정에서
제외했다. 제품 코드는 수정하지 않았다.

## Reviewed files

- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.ts`
- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.test.ts`
- `composition/prompt-run-shadow.providers.test.ts`
- unchanged production `composition/coordination.providers.ts`

Allowed scope 밖의 production 변경은 발견되지 않았다. `coordination-resolution-settlement.ts`,
Gateway domain/public ports, inbound adapters, React, Conversation, Agent Runtime 및 boundary
configuration은 checkpoint diff에서 변경되지 않았다.

## Implementation findings

### Seam position: PASS

`NegotiationResolutionWorkflowService.apply()`는
`CoordinationResolution.concludeForExecution()`으로 conclusion과 command를 먼저 만든 뒤,
optional private reservation을 시도하고, 그 다음
`settleCoordinationResolution(ctx, conclusion)`을 호출한다
(`negotiation-resolution-workflow.service.ts:78-100`).

따라서 현재 order는 accepted synthesis와 일치한다.

```text
materialize conclusion/command
  -> exact private correlation check
  -> optional reserve
  -> unchanged settlement
```

generic settlement helper는 변경되지 않았고, reservation이 old terminal patch 이후로
이동하지 않았다.

### Exact kind/session/run/connection correlation: implementation PASS

`exactContinuationCorrelation()`은 다음을 확인한다
(`negotiation-resolution-workflow.service.ts:103-140`).

- current connection id가 nonblank, trimmed, bounded server-observed string인지;
- command kind/status/evidence kind가 exact expected literal인지;
- command coordination/request/orchestrator가 resolved session과 같은지;
- loaded old orchestrator가 존재하고 session id 및 request와 같은지;
- selected primary sub-agent가 존재하고 command id와 같은지;
- primary sub-agent가 old orchestrator의 child이며 session participant인지;
- loaded context가 coordination-response이며 sourceRef가 same session인지.

호출자는 command와 current `client.id`만 private seam에 전달한다. task/team/user/handle/
revision/expiry를 negotiation layer에서 작성하지 않는다. Reconnect의 최종 exact comparison은
candidate 때 복사한 principal을 가진 lifetime owner의 책임이며, service는 현재
server-observed id를 손실 없이 전달한다.

### Command identity: PASS

service는 `conclusion.continuationCommand`의 reference를 그대로 optional collaborator에
전달하고 같은 conclusion을 settlement에 넘긴다. clone이나 private field 추가가 없다.

focused test도 아래 reference identity를 확인한다.

- reservation call의 command `=== result.continuationCommand`;
- continuation trace detail의 command가 same reference;
- sub-agent run output의 command가 same reference.

공개 result/trace/run output에는 기존 command 외 reservation id, handle, revision, expiry,
principal 또는 receipt가 추가되지 않았다.

### Exception containment: implementation PASS, evidence incomplete

`try/catch`는 optional `reserve()` 호출만 감싼다. correlation check, conclusion 생성 및
existing settlement 전체를 넓은 catch로 감싸지 않으므로 기존 settlement error가 private
failure로 오인되지 않는다. Reserve throw test는 command, sub-agent/orchestrator completed
patch 및 reply가 유지됨을 확인한다.

하지만 mandatory checklist가 요구한 다음 evidence는 없다.

- private collaborator가 contained/unavailable 값을 반환하는 경우의 baseline parity;
- existing trace, sub-agent patch, orchestrator patch 또는 reply throw가 reserve catch에 의해
  삼켜지지 않는다는 focused test;
- no-collaborator baseline과 throw/contained 결과의 patches, reply, result, command 및 public
  payload deep equality.

구조상 기존 throw를 catch하지 않는 것은 확인되지만, mandatory test evidence가 없으므로
acceptance PASS 근거로는 부족하다.

### Production dormancy: PASS

Production `COORDINATION_PROVIDERS`는 계속
`NegotiationResolutionWorkflowService`를 `CHAT_PROMPT_CLIENT_PUBLISHER` 하나로만 만든다.
Factory inject list와 arity는 각각 1이며 optional reservation collaborator를 주입하지 않는다.

`prompt-run-shadow.providers.test.ts`는 다음을 확인한다.

- negotiation factory에 lifetime owner, registry, reservation challenge, transition receipt,
  continuation readiness 또는 authorizer가 주입되지 않음;
- `PromptRunShadowModeTransitionAuthorizer` production provider가 없음;
- binding registry의 production consumer는 singleton lifetime owner 하나뿐임;
- reservation challenge, transition receipt 및 continuation readiness의 production consumer가
  없음.

Source scan에서 production `reserveForContinuation` 호출은 없고, optional generic seam의
`.reserve(...)`와 lifetime owner 내부 registry reserve 정의만 나타났다. Production
composition이 optional seam을 공급하지 않으므로 B2-A에서 request-reachable reservation은
없다. Production consume/authorize 또는 run-cancellation provider도 발견되지 않았다.

## Blocking acceptance-evidence gaps

다음 focused tests를 추가해야 한다. 변경은 negotiation test에만 한정할 수 있으며
production 설계를 변경할 이유는 없다.

1. **all non-context actions**
   - injected reservation spy와 함께 `promote_to_approval`, `reject_and_cancel`,
     `apply_scope_change`, `resume_without_approval` 각각 reserve zero-call을 증명한다.
2. **missing run cases**
   - old orchestrator missing;
   - primary sub-agent missing/no primary command;
   - mismatched old orchestrator id/request;
   - mismatched primary id/parent/session membership.
3. **connection input**
   - blank, padded, overlength current `client.id`에서 optional reserve가 호출되지 않고
     settlement는 그대로 진행됨을 증명한다.
4. **private result parity**
   - collaborator가 contained 및 unavailable object를 반환해도 existing result/patch/reply가
     baseline과 deep-equal임을 증명한다.
5. **existing exception parity**
   - reserve 성공 이후 sub-agent/orchestrator/reply throw가 원래 exception 그대로 전달됨을
     증명한다;
   - no-command 또는 correlation mismatch에서 기존 settlement throw도 그대로 전달됨을
     증명한다.
6. **full order evidence**
   - complete command에서 reserve가 settlement의 첫 run transition보다 앞서는 현재 검증에
     더해 no-command/non-context에서는 zero-call임을 같은 ordering fixture로 증명한다.

현재 tests는 complete command success, no-response/no-command, old request mismatch,
sub-agent parent mismatch 및 reservation throw만 다룬다. 이는 implementation branch의
일부만 검증하며 `80`의 mandatory negotiation matrix 전체를 충족하지 않는다.

## Verification performed

- negotiation service + composition dormancy focused suites: `2` files / `14` tests PASS;
- Chat Gateway typecheck: PASS;
- reviewed 3 files ESLint: PASS;
- reviewed 3 files Prettier: PASS;
- `git diff --check`: PASS;
- excluded-scope diff against `6650c98`: exit `0`;
- source-negative scan:
  - optional negotiation `.reserve(...)`: one dormant call site;
  - lifetime owner registry `.reserve(...)`: one internal call;
  - production consume/authorize call: none;
  - authorizer/cancellation proof composition: none;
  - public-boundary reservation vocabulary: no B2 binding match; unrelated React document
    `expectedRevision` exists unchanged.

Full Gateway suite, full lint/build and governance fitness were not rerun in this bounded
negotiation review.

## Required disposition

Production seam 또는 composition을 변경하지 말고, 위 mandatory focused evidence만 보강한
뒤 재검토해야 한다. 그 tests와 기존 focused/typecheck/lint/format/source-negative gates가
통과하면 이 RETURN은 `PASS-NEGOTIATION-SEAM`으로 전환할 수 있다.
