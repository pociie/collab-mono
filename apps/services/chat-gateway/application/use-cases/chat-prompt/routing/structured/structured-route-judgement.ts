import type {
  GenerateStructuredOutput,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunRoutingContext,
  PromptRunStructuredRouteJudgementResult,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunStructuredRoutePrompt,
  PromptRunStructuredRouteJudgement,
} from '../../../../../domain/prompt-run/index.js';

export async function judgeRouteWithStructuredRouter(input: {
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly routingContext: PromptRunRoutingContext;
  readonly model?: string;
  readonly provider?: string;
}): Promise<PromptRunStructuredRouteJudgementResult> {
  try {
    const prompt = PromptRunStructuredRoutePrompt
      .fromRoutingContext(input.routingContext)
      .snapshot();
    const raw = await input.generateStructuredOutput.conduct<unknown>({
      system: prompt.system,
      user: prompt.user,
      schema: prompt.schema,
      model: input.model,
      provider: input.provider,
    });
    return { ok: true, judgement: PromptRunStructuredRouteJudgement.fromRaw(raw).snapshot() };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
