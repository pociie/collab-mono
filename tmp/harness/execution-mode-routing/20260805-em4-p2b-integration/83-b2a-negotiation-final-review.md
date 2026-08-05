# EM4 P2-B2-A negotiation seam final review

## Decision

`PASS-NEGOTIATION-SEAM`

`82-b2a-negotiation-independent-review.md`의 RETURN을 발생시킨 mandatory focused
evidence gaps가 모두 보강되었다. Negotiation seam은 exact complete-command correlation을
확인한 뒤 settlement 전에 optional private reservation을 호출하며, command identity와
기존 settlement/public behavior를 보존한다. Production composition은 optional collaborator를
계속 주입하지 않으므로 B2-A reservation은 dormant하다.

이 판정은 negotiation seam/service/test와 composition dormancy에 한정한다. Reviewer 본인이
구현한 lifetime owner는 재판정 대상에서 제외했다. 제품 코드는 수정하지 않았다.

## Seam and exact correlation

`NegotiationResolutionWorkflowService.apply()`의 order는 다음과 같다.

```text
resolved session and trusted runs loaded
  -> CoordinationResolution.concludeForExecution()
  -> complete request_context command correlation check
  -> optional private reserve({ command, connectionId: client.id })
  -> settleCoordinationResolution(ctx, same conclusion)
```

따라서 reservation seam은 `concludeForExecution()` 이후이면서
`settleCoordinationResolution()` 및 old terminal patch 이전이다. Generic settlement helper는
변경되지 않았다.

`exactContinuationCorrelation()`은 다음을 exact-match한다.

- command kind/status/evidence kind;
- command coordination/request/orchestrator와 resolved session;
- loaded old orchestrator id와 request relation;
- selected primary sub-agent id, session membership 및 old orchestrator parent relation;
- loaded-context kind와 same coordination source;
- bounded, trimmed, nonblank current server-observed `client.id`.

Negotiation caller가 전달하는 private input은 `{ command, connectionId }`뿐이다. Task,
claimed team/user, handle, revision, reservation id 및 expiry는 caller material이 아니다.
Reconnect의 final comparison은 candidate 당시 copied connection을 보유한 lifetime owner가
수행할 수 있도록 current `client.id`가 그대로 전달된다.

## Command identity

Optional reservation collaborator가 받는 command는
`conclusion.continuationCommand`와 동일한 object다. 같은 conclusion이 settlement로 들어가고,
existing result, continuation trace detail 및 sub-agent output이 같은 reference를 유지한다.

Focused test는 다음 identity를 모두 `toBe`로 확인한다.

- reserved command와 returned `result.continuationCommand`;
- continuation trace의 command와 reserved command;
- sub-agent output의 command와 reserved command.

Clone, private field 추가 또는 command/result schema 변경은 없다.

## 82 remediation evidence

### Non-context paths

Injected reservation spy와 함께 다음 네 경로가 모두 zero reserve임을 증명한다.

- `promote_to_approval` accepted;
- `apply_scope_change`;
- `resume_without_approval`;
- rejected `promote_to_approval`, 즉 cancel path.

Response가 없어 complete command가 생성되지 않는 `request_context`도 zero reserve다.

### Missing and mismatched trusted runs

Focused tests가 old orchestrator missing 및 primary sub-agent missing을 각각 검증한다. Old
orchestrator request mismatch와 sub-agent parent mismatch에서도 complete public result는 기존
규칙대로 처리되지만 private reserve는 호출되지 않는다.

### Invalid current connection

Empty, blank, leading-space 및 trailing-space connection id에서 reserve가 호출되지 않는다.
Connection 값은 mode/policy authority로 사용되지 않고 private correlation evidence로만
처리된다.

### Contained/unavailable parity

Private collaborator가 `contained` 또는 `unavailable` 값을 반환하는 두 경우 모두
no-collaborator baseline과 다음 값을 deep-equal 비교한다.

- settlement result;
- sub-agent 및 orchestrator state;
- cancelled run set;
- traces;
- client events/reply payload.

Private result가 기존 outcome에 분기 조건으로 사용되지 않음을 확인했다.

### Existing exception propagation

Successful private reserve 이후 existing sub-agent settlement operation이 throw하면 동일한
기존 exception이 caller에게 전달된다. Reserve는 한 번 호출됐지만, narrow private catch가
후속 settlement exception을 삼키지 않는다.

반대로 private reserve 자체의 throw만 격리되며 existing command, run patches 및 reply는
그대로 생성된다.

## Production dormancy

Production `COORDINATION_PROVIDERS`는
`NegotiationResolutionWorkflowService`를 `CHAT_PROMPT_CLIENT_PUBLISHER` 하나로만 생성한다.
Factory inject list와 factory arity는 모두 1이며 optional reservation collaborator를
공급하지 않는다.

Composition focused test와 source scan은 다음을 확인한다.

- negotiation factory가 lifetime owner, registry, reservation challenge, transition receipt,
  continuation readiness 또는 authorizer를 주입하지 않음;
- production `PromptRunShadowModeTransitionAuthorizer` provider가 없음;
- binding registry의 shadow-provider consumer는 기존 singleton lifetime owner 하나뿐임;
- reservation challenge, transition receipt, continuation readiness의 production consumer가
  없음;
- production consume/authorize/run-cancellation composition이 없음.

Production source에서 보이는 `.reserve(...)`는 optional negotiation seam과 lifetime owner의
registry call뿐이다. Optional collaborator가 production graph에 없으므로 request가 이
reservation edge에 도달할 수 없다. B2-B candidate suppression과 atomic activation 전까지
dormancy가 유지된다.

## Verification

- negotiation resolution focused suite: `1` file / `22` tests PASS;
- composition dormancy suite: `1` file / `5` tests PASS;
- combined focused run: `2` files / `27` tests PASS;
- Chat Gateway typecheck: PASS;
- reviewed negotiation/composition files ESLint: PASS;
- `git diff --check`: PASS;
- excluded-scope diff against `6650c98`: exit `0`;
- source-negative scan:
  - production consume/authorize call: none;
  - production authorizer/run-cancellation composition: none;
  - optional reservation collaborator provider: none.

Full Gateway suite, build 및 governance fitness는 이 bounded final review에서 재실행하지
않았다.

## Final disposition

82의 evidence blockers는 모두 닫혔다. Negotiation seam은
`PASS-NEGOTIATION-SEAM`이며 B2-A dormant reservation checkpoint의 통합 검토로 넘길 수
있다. 이 PASS는 production reservation 활성화, successor candidate suppression,
transition authorization 또는 consume을 승인하지 않는다.
