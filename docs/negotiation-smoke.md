# Collab Subagent 조정 세션 Smoke 운영 가이드

이 문서는 Collab 운영자가 subagent 조정 세션을 실제로 관찰할 때 확인해야 하는 흐름을 설명한다. 핵심은 세 가지다.

1. orchestrator가 작업 계획을 세우고 subagent 단계로 나눈다.
2. 권한 승인 또는 조정이 필요한 단계에서 실행이 멈추고 사용자 결정을 기다린다.
3. 사용자가 거절하면 해당 세션은 더 진행하지 않고 중단 상태로 정리한다.

## 용어

| 용어 | 의미 |
| --- | --- |
| orchestrator | 사용자 요청을 받아 계획을 세우고 subagent 실행 순서와 권한 게이트를 관리하는 상위 에이전트 |
| subagent | `spec`, `design`, `code`, `qa`, `doc`처럼 특정 역할을 맡아 한 단계의 작업을 수행하는 에이전트 |
| 조정 세션 | subagent가 진행 방향, 선택지, 권한 승인 등 사용자의 판단을 기다리는 대화 구간 |
| 권한 승인 | 파일 쓰기, 에이전트 설정 변경, 고위험 작업처럼 사용자 확인이 필요한 실행을 허용하는 결정 |
| 거절 | 사용자가 승인 요청에 대해 진행하지 않겠다고 답한 상태 |
| terminal 상태 | 더 이상 자동 실행하지 않는 최종 상태. Collab에서는 `concluded`, `halted`, `failed`가 최종 상태로 취급된다. |

## 운영자가 봐야 하는 정상 흐름

### 1. 계획 제안

사용자가 여러 역할이 필요한 작업을 요청하면 orchestrator는 먼저 계획을 만든다. 이때 계획은 바로 실행되지 않고 `awaiting-approval` 상태가 된다.

운영자가 확인할 것:

- 실행 객체가 `kind: "plan"`인지 확인한다.
- 전체 계획 상태가 `awaiting-approval`인지 확인한다.
- 각 단계에 `agent`, `requiredApproval`, `dependsOn`이 들어 있는지 확인한다.
- 사용자가 계획을 승인하기 전에는 subagent 실행 로그가 시작되지 않아야 한다.

관련 코드:

- `features/conversation/domain/execution/execution-plan.ts`
- `features/conversation/domain/workflow/workflow-definition.ts`

### 2. 계획 승인 후 subagent 실행

사용자가 계획을 승인하면 계획 상태는 `conducting`으로 바뀐다. 의존성이 없는 단계부터 실행되고, 선행 단계가 끝나면 다음 단계가 시작된다.

운영자가 확인할 것:

- 승인한 사용자 식별자가 `approvedBy` 또는 대응 이벤트에 남는지 확인한다.
- 시작 가능한 단계만 실행되는지 확인한다.
- 완료된 단계는 `concluded`로 바뀌고 진행률의 `concluded` 값이 증가하는지 확인한다.

### 3. 조정 요청 발생

단계에 `requiredApproval: true`가 있으면 subagent 실행 전에 조정 요청이 발생한다. 이 요청은 blocking 요청이므로 사용자가 답하기 전까지 다음 실행으로 넘어가면 안 된다.

운영자가 확인할 것:

- `coordination_requested` 이벤트가 발생하는지 확인한다.
- 조정 요청에 `executionId`, `stepId`, `question`, `options`, `blocking: true`가 포함되는지 확인한다.
- 해당 단계 상태가 `awaiting-approval`로 보이는지 확인한다.
- 승인 응답 전에는 해당 단계의 실제 subagent 실행이 시작되지 않아야 한다.

현재 구현의 대표 선택지는 다음과 같다.

| option id | 의미 |
| --- | --- |
| `proceed` | 현재 방향으로 진행 |
| `revise` | 수정 요청 또는 방향 재검토 |

### 4. 승인 후 재개

사용자가 진행을 승인하면 조정 요청이 해소되고 해당 단계가 다시 `conducting`으로 돌아간다. 이후 subagent가 작업을 수행하고, 완료되면 `step_concluded` 이벤트가 발생한다.

운영자가 확인할 것:

- 승인 처리 후 pending 조정 요청이 제거되는지 확인한다.
- 같은 조정 요청이 중복으로 재사용되지 않는지 확인한다.
- 재개된 단계만 실행되고, 의존성이 아직 충족되지 않은 다른 단계는 시작되지 않는지 확인한다.

## 사용자 거절 시 중단 흐름

사용자 거절은 "조금 더 기다림"이 아니라 명시적인 실행 중단 신호로 다뤄야 한다. 운영자는 거절 이후 자동 실행이 이어지지 않는지 확인해야 한다.

권장 처리 흐름:

1. `chat.resolveApproval` 또는 대응 승인 처리 API에 `approved: false`가 전달된다.
2. Chat Gateway는 대기 중이던 승인 요청을 닫는다.
3. orchestrator는 해당 실행을 더 이상 재개하지 않고 `halted` 또는 `failed` 계열의 최종 상태로 정리한다.
4. 남아 있는 subagent 작업은 시작하지 않는다.
5. 사용자에게 "거절되어 작업을 중단했다"는 요약과, 이미 생성된 산출물이 있다면 그 범위를 알려준다.

운영자가 반드시 확인할 것:

- 거절 이후 `step_concluded`가 새로 증가하지 않아야 한다.
- 거절 이후 새 subagent spawn 또는 tool 실행 이벤트가 없어야 한다.
- 대시보드나 로그에서 해당 실행이 계속 `awaiting-approval`에 방치되지 않아야 한다.
- 같은 승인 ID로 재승인하거나 중복 처리했을 때 실행이 다시 살아나지 않아야 한다.

## Smoke 테스트 시나리오

다음 시나리오는 운영자가 staging 또는 로컬 운영 콘솔에서 수동으로 확인하기 위한 최소 흐름이다.

### 시나리오 A: 승인 후 정상 진행

입력 예시:

```text
결제 실패 복구 UX를 spec, design, code 관점에서 나눠 검토하고 구현 계획까지 정리해줘.
```

기대 결과:

- orchestrator가 plan 실행을 생성한다.
- 계획은 `awaiting-approval`에서 멈춘다.
- 사용자가 승인하면 상태가 `conducting`으로 바뀐다.
- `requiredApproval` 단계에서 `coordination_requested`가 발생한다.
- 사용자가 `proceed`를 선택하면 해당 단계가 실행되고 `concluded`로 끝난다.

### 시나리오 B: 조정 요청에서 수정 선택

입력 예시:

```text
권한 요청 fallback UI를 design과 code subagent로 나눠 검토해줘.
```

기대 결과:

- 조정 요청이 발생하면 운영자는 질문과 선택지를 확인한다.
- 사용자가 `revise`를 선택하면 현재 방향 그대로 실행하지 않고 재검토 또는 새 지시를 기다리는 흐름이 되어야 한다.
- 수정 요청이 반영되지 않은 상태로 다음 subagent가 진행되면 실패로 본다.

### 시나리오 C: 사용자 거절 후 중단

입력 예시:

```text
워크스페이스 파일을 수정하는 실행 계획을 세우고 필요한 subagent를 붙여줘.
```

진행:

1. 계획 또는 쓰기 권한 승인 요청이 뜬다.
2. 사용자가 거절한다.

기대 결과:

- 승인 요청 처리 결과가 반환된다.
- 실행은 `halted` 또는 `failed`처럼 terminal 상태로 정리된다.
- 후속 subagent 실행, 파일 수정, 추가 tool 호출이 발생하지 않는다.
- 사용자에게 중단 사유가 한국어로 명확히 전달된다.

## 운영 체크리스트

| 확인 항목 | 통과 기준 |
| --- | --- |
| 계획 게이트 | 사용자 승인 전에는 plan이 `awaiting-approval`에 머문다. |
| 권한 게이트 | 쓰기, 고위험 작업, 에이전트 설정 변경은 승인 없이 실행되지 않는다. |
| 조정 게이트 | `requiredApproval` 단계는 `coordination_requested` 후 사용자 응답을 기다린다. |
| 승인 재개 | 승인 후 pending 조정이 제거되고 해당 단계만 재개된다. |
| 거절 중단 | 거절 후 새 subagent 실행이나 파일 수정이 발생하지 않는다. |
| 상태 정리 | 거절된 실행은 `awaiting-approval`에 방치되지 않고 terminal 상태가 된다. |
| 사용자 안내 | 승인, 거절, 중단 사유가 사용자가 이해할 수 있는 문장으로 표시된다. |

## 장애로 봐야 하는 신호

- 승인 전인데 subagent가 이미 실행된다.
- `blocking: true` 조정 요청이 있는데 다음 단계가 진행된다.
- 사용자가 거절했는데 `step_concluded`가 증가한다.
- 같은 `approvalId` 또는 `adjustmentId`가 여러 번 처리되어 결과가 달라진다.
- 실행이 `awaiting-approval`에 남아 있는데 UI에는 대기 중인 승인 요청이 보이지 않는다.
- 파일 쓰기 권한이 없는 경로에서 `write_granted`처럼 보이는 권한으로 승격된다.

## 근거가 되는 코드 위치

- 실행 상태와 terminal 판정: `features/conversation/domain/execution/execution.ts`
- 계획 제안, 승인, 조정 대기, 단계 완료: `features/conversation/domain/execution/execution-plan.ts`
- workflow 단계의 `requiredApproval` 정의: `features/conversation/domain/workflow/workflow-definition.ts`
- 권한 정책 조정: `features/conversation/domain/execution/agent-workflow-route-contract.ts`
- 조정 요청 emit 및 응답 대기: `features/conversation/adapters/outbound/openai/create-openai-instruction-processor.ts`
- Chat Gateway 승인 처리 도구: `artifacts/mcp/collab-agent-mcp/src/tools/chat-tools.ts`

## 운영자 판단 기준

Smoke의 목적은 "모델이 좋은 답을 했는가"를 평가하는 것이 아니다. 운영자가 확인해야 하는 것은 실행 제어다.

- 사용자가 승인하기 전에는 멈춰야 한다.
- 사용자가 승인하면 정확히 그 지점부터 재개해야 한다.
- 사용자가 거절하면 더 이상 진행하지 않아야 한다.

이 세 가지가 로그, 상태, UI에서 모두 일치하면 subagent 조정 세션의 기본 운영 흐름은 통과로 본다.
