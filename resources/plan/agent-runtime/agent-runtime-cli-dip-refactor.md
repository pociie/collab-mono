# Agent Runtime CLI DIP Refactor Plan

작성일: 2026-06-29

## 배경

`features/agent-runtime/adapters/outbound/model-execution/cli-workflow-ai-client.ts`는 현재 CLI 기반 모델 실행의 거의 모든 책임을 한 파일에 가진다.

- provider 선택: `claude`, `codex`, `ollama`
- command 구성
- prompt 구성
- structured JSON repair prompt 구성
- provider별 stream JSON 파싱
- terminal control 제거
- Ollama thinking 분리
- local AI/tool/skill context 주입
- tool policy prompt 주입

`refactoring-guidelines.md` 기준으로 adapter가 길어지는 것 자체는 허용되지만, 같은 파일 안에 기술 구현체별 분기가 계속 누적되어
새 CLI/provider가 추가될 때 기존 client를 직접 수정해야 한다. 이는 DIP와 open-closed principle을 동시에 약하게 만든다.

## 목표

1. `CliWorkflowAIClient`가 구체 provider 구현체가 아니라 인터페이스에 의존하게 한다.
2. CLI provider별 command 구성과 stream decoding을 독립 객체로 분리한다.
3. process execution은 `CliCommandRunner` 포트 뒤에 유지한다.
4. local context pipeline은 client의 협력으로 유지하되, provider별 logic과 섞이지 않게 한다.
5. 동작 변경 없이 기존 `claude`, `codex`, `ollama` 실행을 보존한다.

## 목표 구조

```text
features/agent-runtime/adapters/outbound/model-execution/
  cli-command-runner.ts              # process 실행 포트/Node 구현
  cli-workflow-ai-client.ts          # WorkflowAIClient adapter 조정자
  cli/
    cli-model-adapter.ts             # DIP 인터페이스
    cli-output-codec.ts              # terminal cleanup / JSON extraction / chunk helpers
    codex-cli-model-adapter.ts
    claude-cli-model-adapter.ts
    ollama-cli-model-adapter.ts
    create-cli-model-adapter.ts
```

## 개념 모델

### CliModelAdapter

CLI provider별 기술 차이를 감추는 outbound adapter 내부 전략이다.

```ts
interface CliModelAdapter {
  readonly tool: CliModelTool;
  commandForText(input): CliCommand;
  commandForStructured(input): CliCommand;
  commandForStructuredRepair(input): CliCommand;
  streamText?(input): AsyncIterable<WorkflowAIStreamEvent>;
  decodeTextResult(result): string;
  decodeStructuredResult<T>(result): T;
}
```

### CliWorkflowAIClient

`WorkflowAIClient` 구현체이며 다음만 담당한다.

- local context pipeline 적용
- prompt 생성
- adapter command 실행
- adapter 결과를 `WorkflowAI*` contract로 반환

### CliCommandRunner

프로세스 실행만 담당한다.

- sandbox executable/cwd 검사
- timeout/maxBuffer
- stdout/stderr stream

## 마이그레이션 단계

1. `cli-output-codec.ts`를 만들고 JSON extraction, terminal cleanup, chunk helpers를 이동한다.
2. `CliModelAdapter` 인터페이스를 추가한다.
3. 기존 `commandFor`, `structuredCommandFor`, `claudeStreamCommand`, `ollamaCommand`, provider별 stream parser를 adapter 파일로 분리한다.
4. `CliWorkflowAIClientOptions`에 기존 `{ tool, model, runner }`는 유지하되 내부에서 `createCliModelAdapter(tool)`로 strategy를 생성한다.
5. `workflow-ai-client-factory.ts`는 기존 API를 유지한다.
6. 테스트:
   - `npm test --workspace @collab/feature-agent-runtime`
   - `npm run build --workspace @collab/feature-agent-runtime`

## 완료 기준

- `CliWorkflowAIClient`가 provider별 `switch (tool)`를 소유하지 않는다.
- provider 추가 시 새 adapter와 factory map만 추가하면 된다.
- application layer는 CLI/SDK 구현체를 import하지 않는다.
- 기존 CLI streaming/structured output tests가 통과한다.

## 후속 구조 리팩토링

CLI DIP 분리는 agent-runtime 리팩토링의 첫 단계다. 이후 작업에서는 runtime이 conversation의 phrase 기반 의미 판단을 다시 수행하지 않고,
`AgentWorkflowRouteContract`, `RuntimeFilesystemMount`, context/handoff/tool policy contract를 실행하는 방향으로 구조를 정리한다.

### 원칙

1. agent-runtime은 route 의미를 재분류하지 않는다.
   - `features/conversation`에서 만들어진 route contract를 실행한다.
   - LightRAG evidence, structured judgement, policy governor 결과는 route contract와 trace로 전달받는다.

2. SDK/CLI 차이는 execution driver 뒤에 숨긴다.
   - CLI, OpenAI Agents SDK, Strands SDK는 같은 runtime execution input을 받는다.
   - 각 driver는 자신의 native tool/sandbox/handoff surface로 contract를 투영한다.

3. context engineering artifact는 runtime preparation에서만 해석한다.
   - driver는 `.collab.artifact` 구조를 직접 탐색하지 않는다.
   - driver는 이미 계산된 context load plan, capability load plan, filesystem mount만 사용한다.

### 다음 분리 대상

- `RuntimeDriverOpeningEventProjector`
  - CLI/OpenAI/Strands driver가 공통으로 남기는 opening trace event를 한 곳에서 만든다.
- `RuntimePreparationTraceProjector`
  - context sufficiency, handoff reload, tool policy, sandbox mount trace를 runtime trace item으로 변환한다.
- `RuntimeExecutionPreparation`
  - route contract, context load plan, handoff package, tool/MCP/skill activation plan, filesystem mount를 묶는 실행 준비 모델.
- `ExecutionSurfaceProjection`
  - CLI env/flags, OpenAI Agents SDK native tools, Strands SDK native tools에 같은 sandbox/capability policy를 투영한다.

### conversation 리팩토링과의 경계

- conversation은 request surface signal, LightRAG evidence, structured route judgement, policy governor를 통해 route contract를 만든다.
- agent-runtime은 route contract를 다시 판단하지 않고 runtime execution으로 materialize한다.
- phrase/keyword 기반 의미표현은 agent-runtime에 들어오지 않는다.
- context/handoff 재사용 여부는 route contract의 `contextPlan`과 handoff reload state로 판단한다.

### 완료 기준

- `features/agent-runtime`에서 `InstructionIntent`나 semantic phrase classifier를 직접 import하지 않는다.
- SDK/CLI driver 변경이 route decision 결과를 바꾸지 않는다.
- runtime trace에 route contract id, context load plan id, handoff package id, filesystem mount id가 함께 남는다.
- OpenAI Agents SDK / Strands SDK / CLI가 같은 `RuntimeExecutionPreparation`을 입력으로 실행된다.
