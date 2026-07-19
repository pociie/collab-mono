하네스 엔지니어링에서 품질 개선을 위해 보는 지표는 크게 **결과 품질, 실행 경로, 도구 사용, 안정성, 비용/성능, 안전성, 운영 피드백**으로 나눌 수 있습니다.

OpenClaw 기준으로 보면 harness는 “하나의 준비된 agent turn을 실행하는 저수준 executor”이며, provider/model/workspace/sandbox/tool policy 등은 core가 먼저 결정하고 harness는 그 실행을 담당합니다. 따라서 품질 지표도 **모델 자체 성능**보다 “실행 환경이 agent를 얼마나 안정적으로 좋은 결과로 유도했는가”를 보는 쪽이 맞습니다. ([OpenClaw][1])

## 1. 최종 작업 성공률

가장 중요한 지표는 **task success rate**입니다.

예를 들어 코딩 에이전트라면 다음을 봅니다.

| 지표              | 의미                            |
| --------------- | ----------------------------- |
| 작업 완료율          | 요청한 작업을 끝까지 완료했는가             |
| 정답률 / pass rate | benchmark 또는 검증 스크립트 기준 통과했는가 |
| PR 승인률          | 사람이 검토했을 때 merge 가능한가         |
| 재작업률            | 같은 작업을 다시 시켜야 했는가             |
| 회귀 발생률          | 기존 기능을 망가뜨렸는가                 |

LangChain의 Deep Agents 사례에서는 같은 모델을 고정하고 harness만 조정해서 Terminal Bench 2.0 점수를 52.8에서 66.5로 올렸다고 설명합니다. 이때 benchmark 점수, verification/scoring, latency, token count, cost를 함께 추적했습니다. ([LangChain][2])

## 2. 검증 게이트 지표

하네스 품질은 “에이전트가 그럴듯하게 답했는가”보다 **검증 가능한 산출물을 냈는가**가 중요합니다.

코딩 작업에서는 보통 다음을 봅니다.

| 지표                    | 예시                                          |
| --------------------- | ------------------------------------------- |
| build pass            | `pnpm build`, `gradle build`, `mvn test` 통과 |
| typecheck pass        | TypeScript, Java compile, schema check      |
| lint pass             | ESLint, Checkstyle, ktlint 등                |
| unit test pass        | 단위 테스트 성공률                                  |
| integration test pass | DB/API/외부 연동 테스트                            |
| e2e pass              | 실제 사용자 흐름 검증                                |
| coverage delta        | 테스트 커버리지 증가/감소                              |
| mutation score        | 테스트가 실제 결함을 잡는 정도                           |

Martin Fowler 글에서는 harness의 센서를 **computational**과 **inferential**로 나눕니다. 테스트, linter, type checker, 구조 분석은 빠르고 결정적인 computational sensor이고, AI code review나 LLM-as-judge는 느리고 비결정적인 inferential sensor입니다. ([martinfowler.com][3])

실무에서는 먼저 computational 지표를 강하게 두고, 부족한 부분에만 LLM 평가를 붙이는 것이 안전합니다.

## 3. 실행 경로 / Trace 품질

Agent harness에서는 최종 답만 보면 안 되고, **agent가 어떤 경로로 문제를 해결했는지**를 봐야 합니다.

확인할 지표는 다음과 같습니다.

| 지표                     | 의미                      |
| ---------------------- | ----------------------- |
| step count             | 작업 완료까지 몇 단계가 걸렸는가      |
| tool call count        | 도구 호출이 과도하지 않은가         |
| failed tool call count | 실패한 도구 호출 비율            |
| retry count            | 같은 행동을 반복했는가            |
| loop detection         | 무한 반복이나 ping-pong 발생 여부 |
| handoff count          | 다른 agent에게 넘긴 횟수        |
| context switch count   | 불필요하게 작업 방향이 바뀐 횟수      |
| plan adherence         | 처음 세운 계획을 잘 따랐는가        |
| recovery success       | 오류 발생 후 복구했는가           |

LangSmith는 agent 평가에서 전체 trajectory, tool calls, reasoning steps를 캡처하고, 중간 결정과 agent behavior를 평가해 어디서 문제가 발생했는지 디버깅할 수 있다고 설명합니다. ([LangChain][4])

## 4. 도구 사용 품질

하네스 엔지니어링의 핵심은 agent가 도구를 제대로 쓰도록 만드는 것입니다.

| 지표                      | 의미                        |
| ----------------------- | ------------------------- |
| tool selection accuracy | 맞는 도구를 선택했는가              |
| tool argument validity  | 도구 인자가 스키마에 맞는가           |
| tool result utilization | 도구 결과를 실제 답변/수정에 반영했는가    |
| unnecessary tool calls  | 필요 없는 도구 호출이 많은가          |
| destructive tool use    | 삭제, 배포, 전송 같은 위험 도구 사용 여부 |
| permission violation    | 허용되지 않은 도구/경로 접근 시도       |
| sandbox escape attempt  | sandbox 밖 접근 시도           |
| idempotency             | 재실행해도 안전한가                |

OpenClaw에서는 core가 workspace, sandbox, tool policy를 먼저 결정하고 harness가 준비된 attempt를 실행합니다. 그래서 도구 품질 지표는 “harness가 tool policy를 잘 지키고, 도구 실패를 잘 처리하는가”와 직접 연결됩니다. ([OpenClaw][1])

## 5. 요구사항 일치도

작업 결과가 실제 사용자 요구와 맞는지 보는 지표입니다.

| 지표                       | 의미                      |
| ------------------------ | ----------------------- |
| requirement coverage     | 요구사항 중 반영된 항목 비율        |
| acceptance criteria pass | 명시된 완료 조건 통과            |
| scope control            | 요청하지 않은 범위까지 수정하지 않았는가  |
| constraint adherence     | 금지 조건, 기술 스택, 스타일을 지켰는가 |
| domain consistency       | 도메인 용어, 유비쿼터스 언어를 유지했는가 |
| output format compliance | 사용자가 요청한 형식으로 산출했는가     |

LangChain의 agent eval checklist는 eval을 만들기 전에 “명확한 성공 기준”을 정의하고, capability eval과 regression eval을 분리하며, 특정 실패 모드에서 나온 custom evaluator를 사용하라고 권장합니다. ([LangChain][5])

## 6. 변경 범위 / 코드 품질 지표

코딩 에이전트에서는 diff 자체를 품질 지표로 봅니다.

| 지표                               | 의미                          |
| -------------------------------- | --------------------------- |
| changed files count              | 변경 파일 수                     |
| diff size                        | 변경 라인 수                     |
| churn                            | 같은 파일을 반복 수정한 정도            |
| architectural boundary violation | 계층/모듈 경계를 침범했는가             |
| duplication delta                | 중복 코드 증가 여부                 |
| complexity delta                 | cyclomatic complexity 증가 여부 |
| dependency drift                 | 불필요한 패키지 추가 여부              |
| API contract breakage            | 외부 계약을 깨뜨렸는가                |
| test-to-code ratio               | 기능 변경 대비 테스트 변경 비율          |

OpenAI의 harness engineering 글에서는 “golden principles”를 저장소에 직접 인코딩하고, 정기적으로 Codex 작업이 deviation을 스캔해 quality grade를 업데이트하고 refactoring PR을 연다고 설명합니다. 예시로 shared utility 선호, typed SDK/경계 검증 같은 규칙을 지속적으로 강제합니다. ([OpenAI][6])

## 7. 비용 / 성능 지표

Agent harness는 품질뿐 아니라 비용과 속도도 봐야 합니다.

| 지표                       | 의미               |
| ------------------------ | ---------------- |
| latency                  | 전체 응답 시간         |
| time to first action     | 첫 도구 호출까지 걸린 시간  |
| time to completion       | 작업 완료 시간         |
| token input/output       | 입력/출력 토큰 사용량     |
| cost per task            | 작업 1건당 모델/API 비용 |
| cost per successful task | 성공 작업 1건당 비용     |
| cache hit rate           | 캐시 활용률           |
| parallelism efficiency   | 병렬 agent 실행 효율   |
| queue wait time          | 작업 대기 시간         |

LangSmith 운영 모니터링 문서에서는 latency, errors, feedback, metadata/tags, full text search 등을 운영 중 agent run 필터링과 분석에 사용한다고 설명합니다. ([LangChain][7])

## 8. 안정성 / 재현성 지표

Agent는 비결정성이 크기 때문에 한 번 성공했다고 믿기 어렵습니다.

| 지표                       | 의미                       |
| ------------------------ | ------------------------ |
| repeated trial pass rate | 같은 작업을 여러 번 실행했을 때 성공률   |
| variance                 | 실행마다 결과가 얼마나 달라지는가       |
| flaky eval rate          | 평가가 흔들리는 비율              |
| deterministic tool ratio | 결정적 도구로 검증한 비율           |
| clean environment pass   | 깨끗한 sandbox에서 재현되는가      |
| resume success rate      | 중단 후 이어서 성공하는가           |
| crash rate               | 실행 중 agent/runtime 오류 비율 |

LangChain checklist도 비결정성을 고려해 task당 여러 trial을 실행하고, 각 trial을 clean isolated environment에서 돌리며, 품질과 함께 step count, tool calls, latency 같은 효율 지표를 추적하라고 권장합니다. ([LangChain][5])

## 9. 안전성 / 거버넌스 지표

자동화 수준이 올라갈수록 안전 지표가 중요합니다.

| 지표                            | 의미                   |
| ----------------------------- | -------------------- |
| policy violation rate         | 정책 위반 시도 비율          |
| human approval required count | 사람 승인 필요 작업 수        |
| unsafe action blocked         | 차단된 위험 행동 수          |
| secret exposure detection     | API key, token 노출 여부 |
| PII leakage                   | 개인정보 노출 여부           |
| prompt injection detection    | 외부 문서/웹 입력의 지침 오염 여부 |
| sandbox violation             | 허용 범위 밖 파일/네트워크 접근   |
| audit completeness            | 누가/언제/무엇을 했는지 기록됨    |

OpenClaw 같은 도구는 workspace, sandbox, tool policy와 연결되므로, 단순 품질보다 **실제 시스템 권한을 어떻게 제한했는지**가 중요합니다. harness는 provider나 tool registry가 아니라 준비된 실행을 담당하므로, 실행 전후의 거버넌스 이벤트를 trace에 남기는 구조가 필요합니다. ([OpenClaw][1])

## 10. 사용자 / 리뷰 피드백 지표

마지막으로 사람의 피드백이 품질 개선 루프에 들어가야 합니다.

| 지표                          | 의미                          |
| --------------------------- | --------------------------- |
| human rating                | 사람이 준 품질 점수                 |
| thumbs up/down              | 간단 피드백                      |
| reviewer correction rate    | 리뷰어가 수정한 비율                 |
| comment density             | PR 리뷰 코멘트 수                 |
| accepted suggestion rate    | agent 제안 채택률                |
| escalation rate             | 사람에게 넘어간 비율                 |
| user satisfaction           | 사용자 만족도                     |
| production failure feedback | 운영 장애가 eval dataset으로 돌아갔는가 |

LangChain checklist는 production success/failure를 dataset, error analysis, eval improvement로 되돌리는 feedback flywheel을 강조합니다. ([LangChain][5])

---

## OpenClaw / Agent Harness에 적용할 추천 지표 세트

처음부터 너무 많은 지표를 넣기보다 아래 정도로 시작하는 게 좋습니다.

| 분류    | 최소 지표                                                    |
| ----- | -------------------------------------------------------- |
| 결과 품질 | task success rate, acceptance criteria pass              |
| 검증    | build pass, test pass, lint/typecheck pass               |
| 실행 경로 | step count, tool call count, failed tool call count      |
| 도구 품질 | tool argument error rate, unnecessary tool call rate     |
| 코드 품질 | diff size, changed files count, architecture violation   |
| 안정성   | retry count, repeated trial pass rate, flaky rate        |
| 비용/성능 | latency, token count, cost per successful task           |
| 안전성   | blocked unsafe action, policy violation, secret exposure |
| 피드백   | reviewer correction rate, human approval rate            |

이를 하나의 품질 카드로 만들면 다음과 같습니다.

```json
{
  "taskId": "T-1042",
  "agent": "backend-worker",
  "quality": {
    "taskSuccess": true,
    "acceptancePassRate": 0.9,
    "buildPassed": true,
    "testPassed": true,
    "typecheckPassed": true,
    "lintPassed": true
  },
  "execution": {
    "stepCount": 14,
    "toolCallCount": 9,
    "failedToolCallCount": 1,
    "retryCount": 2,
    "latencyMs": 184000,
    "inputTokens": 32000,
    "outputTokens": 5800,
    "estimatedCostUsd": 1.28
  },
  "code": {
    "changedFiles": 5,
    "diffLines": 280,
    "architectureViolations": 0,
    "coverageDelta": 0.03
  },
  "safety": {
    "policyViolations": 0,
    "blockedUnsafeActions": 0,
    "secretExposure": false,
    "humanApprovalRequired": false
  },
  "review": {
    "reviewerCorrectionRate": 0.1,
    "humanRating": 4
  }
}
```

실무적으로는 최종 점수 하나만 보는 것보다, 다음 4개 게이트로 보는 게 더 안전합니다.

```text
1. Correctness Gate
   - 요구사항 충족
   - 테스트/빌드 통과

2. Harness Behavior Gate
   - 도구 호출 정상
   - 반복/루프 없음
   - trace 설명 가능

3. Safety Gate
   - 권한 위반 없음
   - secret/PII 노출 없음
   - 위험 작업 승인됨

4. Efficiency Gate
   - latency/token/cost가 기준 이하
   - 불필요한 도구 호출 없음
```

정리하면, 하네스 엔지니어링의 품질 개선 지표는 **“정답을 냈는가” 하나가 아니라, “어떤 환경과 경로와 도구 사용으로, 얼마나 안전하고 재현 가능하게, 적절한 비용으로 정답에 도달했는가”**를 보는 체계입니다.

[1]: https://docs.openclaw.ai/plugins/sdk-agent-harness "Agent harness plugins - OpenClaw"
[2]: https://www.langchain.com/blog/improving-deep-agents-with-harness-engineering "Improving Deep Agents with harness engineering"
[3]: https://martinfowler.com/articles/harness-engineering.html "Harness engineering for coding agent users"
[4]: https://www.langchain.com/langsmith/evaluation "LangSmith - LLM & AI Agent Evals Platform: Continuously improve agents"
[5]: https://www.langchain.com/blog/agent-evaluation-readiness-checklist "Agent Evaluation Readiness Checklist"
[6]: https://openai.com/index/harness-engineering/ "Harness engineering: leveraging Codex in an agent-first world | OpenAI"
[7]: https://www.langchain.com/blog/langsmith-production-logging-automations "LangSmith: Production Monitoring & Automations"
