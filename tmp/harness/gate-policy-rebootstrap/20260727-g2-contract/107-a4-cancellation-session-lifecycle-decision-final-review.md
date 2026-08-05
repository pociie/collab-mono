# A4 취소·세션 수명주기 결정 최종 독립 검토

## 판정

**PASS.** 정확한 패킷 `106`은 이미 승인된 A4 route/full 권한 계약을 바꾸지
않으면서, 시작된 stream이 끝나지 않을 때에도 제출별 `RuntimeRouteSession`을
회수할 수 있게 하는 최소의 내부 수명주기 보강이다. 구조적으로 일관되고,
동시 제출 간 권한을 섞지 않으며, 실제 사용 수준으로 확장할 때 필요한 종료
보장을 제공한다.

이 PASS는 provider, tool, MCP, skill, hook, workspace write, 정책 gate,
`development_open`, G2/G3, 공개 transport 또는 capability를 활성화하지 않는다.
허용되는 다음 단계는 이 정확한 패킷에 한정된 한 명의 writer 구현과 독립
검증뿐이다.

## 바인딩한 자료

| 자료                       | SHA-256 / 결과                                                     |
| -------------------------- | ------------------------------------------------------------------ |
| 결정 패킷 `106`            | `07e0f9ca6d09e21ac892c46f76d94d999722049e201b8b1822154372f76b5f00` |
| 취소 수명주기 감사 `105`   | `84185034a0443862d3fa1c1ac35eff9d738f6d3802441669c2e8a6dccc250cd0` |
| complete-carrier 패킷 `91` | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| ownership 패킷 `93`        | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |
| atomic-transfer 패킷 `95`  | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| 기존 조건부 승인 기록 `97` | `8405a0463161fb277aa79982031f4751fd3c3196ce55ff54f3c705e81df30510` |

## 독립 확인

- 현재 submission은 `preparedRouteExecution.start()`를 기다린 뒤에야
  `finally`의 close에 도달하고, 현재 unified stream consumer는 다음 event를
  받은 뒤에만 cancel 상태를 확인한다. 따라서 pending `iterator.next()`가
  끝나지 않으면 기존 close-once 계약만으로는 회수가 보장되지 않는다. 감사
  `105`의 문제 정의는 실제 흐름과 일치한다.
- `OrchestratorRun.id`를 한 outer execution의 private record key로 사용하고,
  record에 opaque session과 하나의 `AbortController`만 보관하는 설계는
  route-session의 제출별 소유권과 맞는다. identity-checked `active →
settling → settled` 전이와 즉시 삭제는 duplicate cancel, completion/cancel
  경합, stale completion을 모두 no-op으로 만든다. 이는 module/global state나
  durable run store를 도입하지 않는다.
- register가 run 생성 직후와 `start()` 전에서 동기적으로 끝나야 한다는
  요구는 취소가 관찰 가능한 시간에 세션이 없는 공백을 제거한다. cancel은
  기존 projection 갱신 뒤 parent `OrchestratorRun.id`의 record만 다루므로,
  sub-agent cancel도 다른 outer execution을 정리할 수 없다.
- `AbortSignal`은 process-local execution carrier로만 추가된다. 이미
  `AgentRuntimeDriverExecutionInput`은 runtime 내부의 exported TypeScript
  contract이며 transport DTO가 아니다. 패킷은 signal/session의 trace, event,
  persistence, CLI/socket 투영을 금지한다. 따라서 이 additive carrier는
  공개 capability 활성화가 아니다.
- 단순 `for await` cancellation check 또는 `iterator.return()` 단독으로는
  pending `next()`의 non-settling 경우를 해결하지 못한다. packet `106`의
  consumer abort race, delayed rejection 관찰, event admission 재확인, 그리고
  실제 driver의 SDK/process interrupt 전파를 함께 요구한 것은 필요한 최소
  조합이다.
- 현재 driver factory에는 `local_cli`, `openai_agents_sdk`,
  `strands_agents_sdk` 세 concrete execution surface가 존재한다. 구현은
  실제로 선택 가능한 각 surface에 대해 abort 전파를 검증하거나, 중단 API를
  보장할 수 없는 surface를 STOP으로 돌려야 한다. fake consumer test만으로
  완료를 주장할 수 없게 한 패킷의 검증/STOP 규칙은 이 경계를 충분히
  강제한다.
- close는 기존 A4 composition의 idempotent private operation이다. cancel과
  submission `finally`가 같은 registry settle을 호출하고, cancel path가
  abort 후 close를 기다리지 않으므로 non-settling provider가 남아도 session
  ownership은 즉시 종료된다. abort 이후 event publication 금지와 driver-side
  interrupt 검증은 이미 실행 중인 host 작업이 closed A4 view를 계속 쓰는
  위험을 fail-closed로 제한한다.

## 승인 적용과 필수 후속 절차

사용자의 standing conditional approval은 이 패킷에 적용된다. 그 이유는
이 변경이 developer-ready 경로의 새 기능을 열지 않고, 실제 사용자 취소가
세션을 누수시키지 않는다는 구조적 종료 보장만 추가하기 때문이다. 다만
기존 기록 `97`의 명시적 제외였던 non-settling cancellation lifecycle은 새
공개 TypeScript carrier를 포함하므로, 이 PASS와 별도의 조건부 승인 기록이
작성되기 전에는 writer를 시작할 수 없다.

writer와 독립 validator는 packet `106`의 전체 검증을 충족해야 한다. 특히
never-resolving iterable, start 전 throw, driver failure, duplicate cancel,
cancel/complete race, sub-agent target cancellation, zero leftover record,
abort 뒤 zero client event, open/close one-to-one, 실제 선택 driver별
provider/process abort evidence를 모두 증명해야 한다. 하나라도 만족하지
않거나 public/durable/global registry, undefined multi-execution ownership,
abort 뒤 full-execution background work가 필요해지면 **STOP** 후 새 결정으로
되돌아가야 한다.

## 범위 확인

이 독립 검토는 source를 수정하지 않았다. 패킷 `106`의 한정된 Gateway와
Agent Runtime 경로 밖의 변경, public export-map/dependency/configuration 변경,
권한/정책 변경은 PASS 범위에 포함하지 않는다.
