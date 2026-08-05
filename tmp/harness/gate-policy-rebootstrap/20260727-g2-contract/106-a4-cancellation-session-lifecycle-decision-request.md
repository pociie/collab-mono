# A4 취소·세션 수명주기 결정 요청

## 결정 상태

- `decision_status`: `awaiting_fresh_independent_review`
- `requested_decision`: `yes | no`
- `implementation_authorized_by_this_packet`: `none until exact-packet PASS and conditional approval record`
- `provider_or_tool_activation_authorized`: `false`
- `transport_or_capability_change_authorized`: `false`

이 패킷은 보고서 `104`가 확인한 실제 취소 종료 훅 부재를 보완한다.
기존 A4 route/full 권한 계약(패킷 `91`/`93`/`95`)을 대체하지 않으며, 취소된
non-settling stream에서 그 세션이 영구히 남지 않게 하는 최소 lifecycle slice만
정의한다.

## 근거와 문제

감사 `105` (SHA-256
`84185034a0443862d3fa1c1ac35eff9d738f6d3802441669c2e8a6dccc250cd0`)는
`PromptRunSubmissionWorkflow`가 `preparedRouteExecution.start()`의 반환 뒤에만
`finally`에 도달하고, 현행 취소 workflow는 run projection만 갱신하며 실행을
중단·정리하지 않는다는 것을 확인했다. 따라서 다음 이벤트가 영원히 오지 않는
stream에서는 취소해도 A4 session을 close할 수 없다.

## 승인 질문

**이 정확한 패킷이 독립 PASS를 받으면, 한 명의 writer가 아래 취소 수명주기
구현과 독립 검증을 수행하도록 승인하는가?**

사용자의 2026-08-05 조건부 승인(목표에 부합하고 구조적으로 확장 가능한 경우
`yes`로 간주)에 따라, 이 패킷의 독립 PASS는 `yes` 기록의 근거가 된다.

## 승인되는 최소 계약

1. Chat Gateway composition-private in-memory registry는 기존
   `OrchestratorRun.id`별로 `{ runtimeRouteSession, AbortController, state }` 한
   record만 보관한다. static/global/ambient state, persistence, public lookup은
   금지한다.
2. submission은 route preparation이 `OrchestratorRun`을 만든 직후와
   `start()` 전 사이에 동기적으로 register한다. 정상·오류 `finally`와 cancel은
   동일 identity-checked `settle`을 사용하여 abort, record delete, session
   close를 정확히 한 번 수행한다.
3. 기존 cancel은 projection 갱신 뒤 같은 active record만 abort/settle하며,
   cleanup 실패가 cancellation reply 또는 후속 cancel을 막지 않는다. 늦은
   cancel과 completion은 no-op이며 서로의 session을 닫을 수 없다.
4. `AgentRuntimeDriverExecutionInput`에는 선택적, 비직렬화
   `cancellationSignal?: AbortSignal`을 추가한다. 이는 기존
   `runtime-orchestration` TypeScript execution contract의 additive carrier일
   뿐 socket/HTTP/CLI DTO, trace, event, persistence 계약 변경이 아니다.
5. Gateway consumer는 pending `iterator.next()`와 signal을 race하여 abort가
   먼저 오면 즉시 cancelled outcome으로 돌아가며, iterator의 지연 rejection을
   관찰한다. Agent Runtime 및 선택된 concrete driver는 signal을 실제 SDK
   요청/child process 중단까지 전달한다. 어떤 선택 surface가 이 보장을 할 수
   없으면 그 surface 구현은 STOP한다.
6. abort 뒤에는 text/output/tool event를 publish하지 않는다. `runtimeRouteSession`
   및 signal은 public transport, trace, persistence, CLI/socket payload에 절대
   투영하지 않는다.

## 한정된 변경 표면

- Gateway: submission workflow, existing run-cancellation workflow, 새 private
  registry port/adapter와 composition injection, runtime-text execution/consumer
  carrier 및 관련 tests.
- Agent Runtime: exported driver execution input, admission/model adapter,
  선택된 concrete driver의 abort propagation과 관련 tests.

workflow modification, provider/MCP/tool/skill/hook/workspace 권한, 정책 gate,
`development_open`, public export-map, dependency/configuration, G2/G3는
변경하거나 활성화하지 않는다.

## 필수 검증과 중단 조건

- never-resolving iterable에서 cancel 후 제한 시간 안에 abort·reply·close가
  발생하고 submission이 반환한다.
- 정상, start 전 오류, driver 오류, 중복 cancel, cancel/complete 경합,
  sub-agent target cancel은 run/session identity와 open 1회·close 1회를 증명한다.
- abort 뒤 client event가 없고 registry record가 남지 않음을 증명한다.
- 선택된 실제 driver마다 provider request/process abort evidence가 있어야 한다.

실행 중 SDK request/process를 중단할 수 없는 driver, global/persistent registry,
복수 장기 실행의 미정의 ownership, abort 뒤 남는 full-execution work가 발견되면
구현을 멈추고 새 결정으로 돌아간다.
