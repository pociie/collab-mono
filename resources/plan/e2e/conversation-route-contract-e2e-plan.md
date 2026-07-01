# Conversation Route Contract E2E Plan

작성일: 2026-06-29

## 목적

`conversation`의 route 결정은 더 이상 `status_query`, `model_response`, `workspace_edit_plan` 문자열만 검증하면 충분하지 않다.
현재 구조에서는 `features/conversation`이 route contract의 도메인 hint를 만들고, `chat-gateway`가 structured router,
team/user settings, runtime artifact, approval, agent-runtime 준비 과정과 결합해 실행 가능한 workflow로 materialize한다.

따라서 E2E 테스트는 다음을 함께 검증한다.

- route kind: `status_query`, `workspace_edit_plan`, `model_response`, `context_request`, `approval_flow`,
  `agent_configuration`, `workflow_management`, `failure_recovery`
- route contract: topology, authority, selected agent, context plan, tool policy, approval policy, control surface
- structured judgement 우선 적용과 deterministic fallback
- no-write, high-risk, missing workspace, continuation 같은 policy transition
- workspace edit 외 route coverage 80% 이상

## 참고한 구조

`https://github.com/nexu-io/open-design/tree/main/e2e`는 `e2e`를 독립 패키지로 두고 `specs`, `tests`, `ui`, `lib`,
`resources`를 분리한다. 이 구조를 Collab에는 다음처럼 축소 적용한다.

```text
e2e/
  AGENTS.md
  package.json
  vitest.config.ts
  tsconfig.json
  resources/
    conversation-route-cases.json
  lib/
    conversation-route-scenarios.ts
    route-coverage.ts
  tests/
    conversation/
      routes.test.ts
```

구분 기준:

- `tests/`: cross-module hotspot 또는 contract 검증. 이번 route contract 검증은 여기에 둔다.
- `specs/`: 실제 Chat Gateway + MCP + runtime driver를 사용하는 장기 prompt flow가 안정화되면 추가한다.
- `ui/`: Workspace 페이지 Playwright 검증 전용으로 남겨둔다.

## 테스트 도구 선택

### Vitest

route contract는 Node API 기반의 pure contract 검증에 가깝다. Playwright를 쓰면 브라우저/UI 상태에 의존해 실패 원인이 흐려진다.
따라서 우선 Vitest를 사용한다.

장점:

- 기존 repo 테스트 도구와 일관적이다.
- `features/conversation` 도메인/application API를 직접 호출할 수 있다.
- scenario JSON을 읽어 route coverage gate를 만들기 쉽다.
- 빠르게 실행되어 PR gate에 적합하다.

### MCP Prompt E2E

실제 WebSocket, `chat.prompt`, context assembly, runtime manifest 검증은 별도 live E2E로 둔다.
이는 모델/서비스 상태에 의존하므로 기본 PR gate보다 운영 smoke에 가깝다.

### Playwright

Workspace UI에서 trace, approval, coordination panel이 표시되는지 검증할 때 사용한다.
route contract 자체를 검증하는 기본 도구로는 사용하지 않는다.

## Coverage Gate

이번 단계의 "80% 이상"은 route contract 시나리오 coverage로 정의한다.

- 전체 route kind 8개 중 80% 이상을 scenario가 커버해야 한다.
- workspace edit이 전체 scenario의 절반 이상을 차지하지 않아야 한다.
- structured judgement scenario와 deterministic fallback scenario가 모두 포함되어야 한다.
- policy transition scenario가 포함되어야 한다.

추후 실제 Istanbul/V8 line coverage가 필요하면 `@vitest/coverage-v8`를 도입해 별도 `test:coverage` gate로 분리한다.

## 필수 시나리오

1. 상태 조회: `status_query`, `direct`, small model tier
2. 일반 설명/계획: `model_response`, read-only or plan-only
3. 리뷰: `model_response`, `parallel`, required context `target_diff_or_files`
4. workspace edit: `workspace_edit_plan`, `evaluator_optimizer` 또는 high-risk `human_interrupt`
5. workspace path 없음: workspace change 요청이 `context_request`로 전환
6. 승인 응답: `approval_flow`, `human_interrupt`
7. agent 설정 변경: `agent_configuration`, `configuration_update`, approval required
8. workflow management: active run continuation, `session_continuation` required
9. failure recovery: failed run retry, `run_trace` required
10. structured judgement: LLM judgement가 soft wording을 workspace edit route로 승격
11. write denied: workspace edit 권한이 disabled/plan-only로 낮아짐
12. context-only/RAG: `context_request`, web search allowed

## 이후 확장

- `e2e/specs/chat-runtime/routing.spec.ts`: MCP `chat.prompt`를 통해 같은 scenario subset을 live로 실행한다.
- `e2e/ui/workspace-routing.test.ts`: Workspace UI에서 route trace와 approval/coordination surface를 검증한다.
- `chat-gateway` structured-route materializer의 deterministic fake model driver를 추가해 live 모델 없이 통합 테스트를 수행한다.
