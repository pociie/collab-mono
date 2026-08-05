# A4 취소·세션 수명주기 최소 확장 감사

일자: 2026-08-05  
상태: **RETURN — 구현 전 새 결정 패킷 필요**  
범위: Chat Gateway의 한 prompt 제출이 시작한 A4 `RuntimeRouteSession`을 취소·정상 종료·오류 종료에서 정확히 한 번 정리하는 내부 수명주기만 다룬다.

## 결론

사용자가 허용한 구조적 수명주기 확장은 기존 A4 경계와 일관되고, 이후 기능 개발을 막지 않는 방향으로 설계할 수 있다. 다만 현재 구현은 `preparedRouteExecution.start()`를 기다린 뒤에만 `finally`에 도달한다. 시작된 스트림의 다음 이벤트나 종료가 영원히 오지 않으면 취소 상태는 기록되어도 세션은 닫히지 않는다. 따라서 현재 상태에서의 안전한 최소 변경은 **제출별 내부 취소 레지스트리와 abort carrier**를 두고, 취소가 대기 중인 스트림을 즉시 탈출시키며 같은 정리 함수를 통해 세션을 단 한 번 닫게 하는 것이다.

이 변경은 capability를 켜거나 socket/HTTP/CLI DTO를 늘리지 않는다. 그러나 Agent Runtime의 export된 드라이버 입력 타입에 process-local `AbortSignal` carrier를 추가해야 하므로 공개 TypeScript 계약에는 영향이 있다. 이에 따라 **새 결정 패킷이 필요하다(YES)**. 패킷 승인이 있기 전에는 source 변경을 시작하지 않는다.

## 관찰한 현재 경로

| 단계      | 현재 소유자와 동작                                                                                                                                         | 취소 시 문제                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 세션 발급 | `prompt-run-route-collaboration-readiness.ts`가 `openRuntimeRouteSession.open()`으로 한 제출의 opaque session을 만들고 readiness 실패 시 닫는다.           | 발급 후 소유권은 submission으로 넘어간다.                                           |
| 실행 시작 | `prompt-run-submission-workflow.ts`가 prepare로 `OrchestratorRun`을 얻은 뒤 `preparedRouteExecution.start()`를 `await`하고 `finally`에서 session을 닫는다. | `start()`가 non-settling stream 때문에 반환하지 않으면 `finally`도 실행되지 않는다. |
| 실행 소비 | `runtime-text-response-generation.ts` → `unified-runtime-text-stream.ts`가 `for await` 안에서만 `runs.isCancelled(...)`를 검사한다.                        | `iterator.next()`가 영구 대기하면 다음 검사 지점이 없다.                            |
| 취소      | `run-cancellation-workflow.service.ts`가 orchestrator/sub-agent projection과 approval을 취소하고 cancellation reply를 publish한다.                         | 실행을 중단시키는 signal, session 소유자, exactly-once settle이 없다.               |
| A4 close  | Agent Runtime `CloseRuntimeRouteSession.close()`는 in-memory compatibility authority의 idempotent `Map.delete`로 동작한다.                                 | close 자체는 idempotent이나, 취소 경로에서 호출되지 않는다.                         |

취소 요청은 현행 도메인 로직에서 sub-agent 요청을 parent orchestrator로 해석할 수 있다. 따라서 active-execution identity는 사용자·클라이언트·ambient context가 아니라 **기존 `OrchestratorRun.id` 하나**로 삼는 것이 맞다.

## 권고하는 최소 구조

Chat Gateway application에 internal-only `PromptRunCancellationSessionRegistry` port를 추가하고, composition이 process-local in-memory adapter 하나를 주입한다. 이 registry는 active execution마다 아래 record 하나만 보관한다.

```text
orchestratorRun.id → {
  runtimeRouteSession,
  abortController,
  state: active | settling | settled
}
```

- `register(run, session)`은 route preparation이 `OrchestratorRun`을 반환한 직후, `preparedRouteExecution.start()` 전에 동기적으로 실행한다. 같은 호출에서 만든 `AbortSignal`만 start와 Runtime Text/Driver 쪽으로 전달한다.
- `settle(runId, session)`은 record의 session identity가 일치할 때만 `active → settling → settled`로 전이하고, record를 제거한 뒤 `CloseRuntimeRouteSession.close(session)`를 한 번 호출한다. 이미 제거됐거나 다른 session이면 no-op이다.
- `cancel(runId)`은 projection을 `markCancelled`한 직후, cancellation reply를 publish하기 전에 registry의 동일한 record를 `settling`으로 원자적으로 얻는다. `abortController.abort()`를 먼저 호출하고 같은 `settle` 경로로 close한다. cleanup 오류가 cancellation reply를 막아서는 안 된다.
- submission의 `finally`는 등록된 run이면 direct close 대신 같은 `settle(run.id, session)`을 쓴다. 등록 전 오류 또는 route collaboration을 얻지 못한 경우에는 현행 direct close 경로를 유지한다.

이 registry는 module-level singleton, static map, persistent run store, public lookup API가 아니다. Chat Gateway composition이 만드는 private adapter instance이며 record는 settle 때 즉시 삭제한다. `CancelPromptRun` request/response와 socket payload, trace, database schema에는 field를 추가하지 않는다.

## signal과 non-settling stream 처리

`AbortSignal`은 직렬화 가능한 DTO가 아니라 동일 process의 실행 carrier다. 따라서 다음 두 층에서 함께 처리해야 한다.

1. Gateway의 unified stream consumer는 `for await`만 사용하지 말고, pending `iterator.next()`와 abort를 race한다. abort가 먼저 오면 소비자는 즉시 cancelled outcome으로 돌아가고 `iterator.return?.()`을 **기다리지 않고** 요청한다. 지연된 `next()`/`return()` rejection은 관찰하여 unhandled rejection이 되지 않게 한다.
2. Agent Runtime driver 입력(`AgentRuntimeDriverExecutionInput`)에 additive optional `cancellationSignal?: AbortSignal`을 전달하고, adapter가 실제 SDK request 또는 child process 종료에 연결한다. consumer만 빠져나와도 provider 작업이 계속되면 host 자원이 남고 이미 close한 A4 session을 다시 사용하려 할 수 있기 때문이다.

`iterator.return()`만 호출하는 대안은 보류한다. 이미 pending인 `next()`가 iterator 구현상 절대 resolve하지 않으면 `return()`도 협조하지 않거나 기다릴 수 있어, 이 감사가 해결하려는 non-settling case를 보장하지 못한다. abort 후 consumer를 반환시키고 driver/host가 signal을 존중한다는 두 가지 증명이 모두 필요하다.

## 정확성 불변식과 경쟁 조건

| 경우                              | 요구 결과                                                                                                               |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 정상 완료 또는 실행 오류          | submission `finally`가 registry settle을 호출하고 session을 한 번 닫는다.                                               |
| 시작된 stream이 영구 대기 중 취소 | cancel이 signal abort와 settle을 즉시 수행한다. stream promise가 끝나지 않아도 session close는 기다리지 않는다.         |
| 동시/중복 cancel                  | 첫 호출만 `active` record를 얻는다. 이후 호출은 no-op이며 close와 abort가 반복되지 않는다.                              |
| cancel과 정상 완료의 경합         | JavaScript의 하나의 state 전이에서 먼저 settle한 쪽이 record를 삭제한다. 늦게 도착한 `finally` 또는 cancel은 no-op이다. |
| sub-agent cancel                  | 현행 cancellation target이 해석한 parent `OrchestratorRun.id`로 한 outer execution만 settle한다.                        |
| 등록 전 예외                      | registry record가 없으므로 outer `finally`의 direct close가 세션을 회수한다.                                            |
| terminal run 뒤 늦은 cancel       | active record가 없으므로 세션을 재개하거나 다시 닫지 않는다.                                                            |

등록과 start 사이에는 `await`를 두지 않는다. run이 cancellation API에서 관찰 가능해진 뒤에는 반드시 registry record가 있어야 한다. 또한 session identity 비교가 있어야 stale completion이 향후 다른 record를 정리하지 않는다.

abort 뒤에는 stream event admission과 Gateway consumer 양쪽이 signal/cancel 상태를 다시 확인해 client event를 publish하지 않아야 한다. A4 authority가 close 후 full-execution edge를 거부하는 것은 안전한 fail-closed 보호지만, 정상적인 종료 수단을 대신하지는 않는다.

## 정확한 변경 표면

| 계층                                  | 대상 파일 또는 계약                                                                                                                                 | 최소 변경                                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Gateway application                   | `prompt-run/submission/prompt-run-submission-workflow.ts`                                                                                           | prepare 직후 register, start에 signal 전달, finally를 common settle로 변경.                                                         |
| Gateway application                   | `run/run-cancellation-workflow.service.ts`                                                                                                          | existing projection update 뒤 registry cancel/settle을 호출. 공개 `CancelPromptRun` contract는 유지.                                |
| Gateway application                   | 신규 cancellation-session registry port 및 in-memory adapter                                                                                        | orchestrator id → record, identity-checked exactly-once state machine. adapter는 composition-private.                               |
| Gateway composition                   | `composition/prompt-run-workflow.providers.ts`                                                                                                      | registry를 submission과 cancellation workflow에 동일 instance로 주입.                                                               |
| Gateway stream                        | `runtime-text/runtime-text-execution-context.ts`, `runtime-text/unified-runtime-text-stream.ts`, `runtime-text/runtime-text-response-generation.ts` | signal을 execution/consumption으로 운반하고 pending `next()`의 abort race 구현.                                                     |
| Agent Runtime public TS contract      | `application/ports/outbound/agent-runtime-driver.ts`의 `AgentRuntimeDriverExecutionInput`                                                           | `cancellationSignal?: AbortSignal`을 additive internal-execution carrier로 추가. transport DTO에는 추가하지 않음.                   |
| Agent Runtime application/composition | `application/runtime-driver-event-admission.ts`, `composition/runtime-model-adapters.ts`                                                            | carrier를 보존하고 event admission의 pending iterator도 cancellation-safe하게 처리.                                                 |
| 실제 driver adapters                  | 선택 가능한 concrete runtime driver의 SDK/process invocation                                                                                        | signal을 실제 in-flight request/process termination에 연결하고 abort 후 event emission을 중지. 패킷에서 선택한 surface 전부가 대상. |

상태 보고, workspace-edit, dynamic workflow 등 session을 전달받는 보조 경로를 이 범위에 자동 포함하지 않는다. 하나의 outer model/status execution이 아닌 별도 long-running substream을 추가로 취소하려면 그 owner, run identity, provider abort semantics를 별도 slice로 정하고 동일 registry를 무단 재사용하지 않는다.

## 결정 패킷에 반드시 포함할 사항

**새 결정 패킷: 필요(YES).** 다음 결정을 명시적으로 승인해야 한다.

1. `OrchestratorRun.id`를 active cancellation-session record의 유일한 내부 identity로 사용하고, registry를 Chat Gateway composition-private in-memory state로 둔다.
2. cancel이 projection update 후 signal abort와 session settle을 수행하며, 취소 reply보다 먼저 cleanup을 시도한다. cleanup failure는 reply/다른 cancel을 막지 않는다.
3. exported `AgentRuntimeDriverExecutionInput`에 optional non-serializable `AbortSignal`을 추가한다. 이는 runtime-orchestration TypeScript contract 변경이지 public transport DTO나 capability activation이 아님을 명시한다.
4. 지원 대상으로 승인한 모든 runtime driver가 abort를 실제 provider/child-process interruption까지 연결한다. 어떤 driver가 안전하게 중단할 API를 제공하지 않으면 그 surface는 구현 승인에서 제외하고 STOP한다.
5. `runtimeRouteSession`과 signal은 trace/event/persistence/CLI/socket payload에 절대 투영하지 않는다.

이 패킷은 public contract의 A4 의미를 바꾸는 것이 아니라, 이미 승인된 route/full ownership이 취소 때 누수 없이 종료되게 하는 lifecycle 보강이다. provider, MCP, tool, filesystem, handoff capability를 새로 활성화하지 않는다.

## 구현 전 검증 기준

- never-resolving `AsyncIterable` test double에서 start를 기다리는 동안 cancel하고, cancellation reply와 session close가 제한 시간 안에 발생하며 submission promise가 반환하는지 검증한다.
- 정상 완료, start 전 예외, driver 오류, cancel 두 번, cancel/complete 경합, sub-agent-id cancel을 각각 검증한다.
- close spy/authority assertion으로 submission마다 open 1회·close 1회이며 record가 남지 않음을 검증한다.
- abort 후 text delta, output, tool event가 client로 publish되지 않는지 확인한다.
- 각 실제 선택 driver의 provider request/process가 signal로 종료되는 integration evidence를 남긴다. synthetic consumer test만으로는 PASS가 아니다.
- package typecheck와 Agent Runtime/Chat Gateway scoped tests, 이어서 필요한 cross-boundary fitness를 실행한다.

## STOP 조건

다음 중 하나면 구현을 멈추고 새 surface 결정으로 되돌린다.

- concrete driver가 실행 중인 SDK request 또는 child process를 중단할 수 없는데 consumer-level return만으로 완료를 주장하는 경우
- session registry를 global mutable singleton, run persistence, trace/event DTO 또는 client-visible 상태로 만들려는 경우
- one orchestrator에 여러 독립 long-running execution을 붙이면서 ownership/close policy를 명시하지 않는 경우
- abort 후에도 A4 full-execution carrier를 쓰는 background work가 남는 경우

## 감사 범위 밖

이 문서는 source나 plan을 수정하지 않았고, policy gate의 활성화/차단, provider 선택 확대, capability 허용, 공개 protocol 변경을 승인하지 않는다. 위 결정 패킷이 승인된 뒤에만 cancellation/session lifecycle implementation slice를 시작할 수 있다.
