# Prompt

`engine/prompt`는 Goal 작업 중 AI가 만든 의견 조정 제안을 `AdjustmentRequest` AST로 변환한다. OpenAI Agents SDK와 JSON 호환 처리는 core 바깥 adapter에 둔다.

## Structure

```txt
engine/prompt/
  domain/
    adjustment-proposal.ts
    adjustment-proposal-policy.ts
  application/
    ports/
      inbound/run-adjustment.ts
      outbound/
        adjustment-agent.ts
        adjustment-response-decoder.ts
    use-cases/
      run-adjustment-use-case.ts
  adapters/outbound/
    openai/openai-agents-sdk.ts
    response/
      response-reader.ts
      interaction-normalizer.ts
      json-adjustment-response-decoder.ts
  composition/
    create-adjustment-runner.ts
  index.ts
  openai.ts
  response.ts
```

기존 `contract/`, `features/` 호환 경로는 제거했다. 계약은 역할에 따라 `application/ports/inbound` 또는 `application/ports/outbound`에서 찾는다.

## Dependency Direction

```txt
composition
  -> adapters
  -> application/use-cases
  -> application/ports
  -> domain
  -> engine/ast
```

- `domain`은 SDK, adapter, composition을 import하지 않는다.
- `application`은 외부 효과를 outbound port로만 요청한다.
- `adapters`는 SDK와 비정형 응답을 내부 계약에 맞게 변환한다.
- `composition`은 구체 adapter를 선택해 유스케이스에 주입한다.

## Domain Policy

`adjustment-proposal.ts`는 AI 제안의 provider 중립 모델이다. `adjustment-proposal-policy.ts`는 AI 제안이 AST 생성 입력으로 사용 가능한지 검증한다.

- artifact 필수 값, 항목 ID 중복, 빈 선택지와 입력 필드를 검증한다.
- AST의 interaction visitor를 사용하므로 새 interaction kind가 추가되면 누락된 검증 handler를 타입 검사에서 찾는다.

```ts
visitInteraction(proposal.interaction, {
  single_select: interaction => validateOptions(interaction.options),
  visual_select: interaction => validateOptions(interaction.options),
  code_direction: interaction => validateOptions(interaction.options),
  qa_review: interaction => validateReviewItems(interaction.items),
  form: interaction => validateFields(interaction.fields),
});
```

## Ports

Inbound port `RunAdjustment`는 애플리케이션이 제공하는 실행 계약이다. 입력에는 시스템이 이미 아는 `goalId`, `missionId`, `workflowId`, prompt template, materialization ID가 들어간다. `PromptRun`도 실행 결과 DTO이므로 inbound 계약에 함께 둔다.

Outbound port는 유스케이스가 필요로 하는 capability다.

```ts
interface AdjustmentResponseDecoder {
  decode(output: unknown): DecodedAdjustmentProposal;
}

type AdjustmentAgent = {
  provider: string;
  generate(input: AdjustmentPromptInput): Promise<AdjustmentAgentResult>;
};
```

## Use Case

`createRunAdjustmentUseCase()`는 다음 순서로 동작한다.

```txt
AdjustmentAgent.generate
  -> AdjustmentResponseDecoder.decode
  -> validateAdjustmentProposal
  -> AST createAdjustmentRequest()
  -> materialized | needs_review
```

AI 응답은 제안 내용만 제공한다. 추적에 필요한 식별자는 시스템 입력에서 AST에 추가한다. 원문, 진단, trace ID는 `PromptRun`에 남겨 이후 report와 track 모듈이 이용할 수 있게 한다.

## Adapters And Entries

`json-adjustment-response-decoder.ts`는 object, JSON 문자열, fenced JSON을 해석하고 제한된 alias를 정규화한다. 실패한 응답도 버리지 않고 `needs_review`로 반환한다.

Interaction alias와 조립 규칙은 `interaction-normalizer.ts`의 `InteractionNormalizerRegistry`가 담당한다. `visual-select`, `visual_decision`, `code-select`, `direction` 같은 외부 응답 표현은 adapter에서만 canonical AST kind로 변환한다.

`openai-agents-sdk.ts`는 주입된 `@openai/agents` 호환 객체를 이용한다. SDK adapter는 중립 `index.ts`에서 export하지 않는다.

```ts
import { runAdjustment } from './engine/prompt/index.js';
import { createOpenAIAgentsSdkAdjustment } from './engine/prompt/openai.js';
import { jsonAdjustmentResponseDecoder } from './engine/prompt/response.js';
```

## Fitness

```bash
node engine/prompt/fitness/prompt-fitness.mjs
```

Fitness는 core의 adapter 역참조 금지, 중립 entry의 adapter export 금지, 명시적 provider entry, 제거된 shim 경로의 재도입 금지를 검사한다.
