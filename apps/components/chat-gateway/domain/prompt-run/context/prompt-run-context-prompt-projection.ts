import {
  PromptRunContextPromptRefProjection,
} from './prompt-run-context-prompt-ref-projection.js';
import {
  PromptRunContextReferences,
} from './prompt-run-context-references.js';
import type {
  PromptRunContextPromptLookup,
  PromptRunContextPromptRef,
} from './prompt-run-context-prompt-types.js';

export type {
  PromptRunContextPromptLookup,
  PromptRunContextPromptRef,
  PromptRunLookupOrchestratorRun,
  PromptRunLookupRunOutput,
  PromptRunLookupSubAgentRun,
} from './prompt-run-context-prompt-types.js';
export {
  PromptRunContextPromptRefProjection,
} from './prompt-run-context-prompt-ref-projection.js';

export class PromptRunContextPromptProjection {
  static render(input: {
    readonly refs: readonly PromptRunContextPromptRef[] | undefined;
    readonly lookup?: PromptRunContextPromptLookup;
  }): string {
    const refs = PromptRunContextReferences.from(input.refs);
    if (!refs.hasItems()) return '';
    const blocks = refs.items().map((ref, index) =>
      PromptRunContextPromptRefProjection.from({
        ref,
        index,
        lookup: input.lookup,
      }).block(),
    );
    return [
      '아래는 사용자가 @ 멘션으로 명시한 구조화 컨텍스트입니다. 일반 대화 기록보다 우선해서 참고하세요.',
      blocks.join('\n\n'),
    ].join('\n\n');
  }
}
