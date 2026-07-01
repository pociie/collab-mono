import { classifyInstructionIntent } from '../../domain/index.js';
import type { ClassifyInstructionIntent } from '../ports/inbound/classify-instruction-intent.js';

export function createClassifyInstructionIntentUseCase(): ClassifyInstructionIntent {
  return {
    conduct(input) {
      return classifyInstructionIntent(input.content);
    },
  };
}
