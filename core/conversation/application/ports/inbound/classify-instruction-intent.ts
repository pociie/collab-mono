import type { InstructionIntent } from '../../../domain/index.js';

export interface ClassifyInstructionIntent {
  conduct(input: { content: string }): InstructionIntent;
}
