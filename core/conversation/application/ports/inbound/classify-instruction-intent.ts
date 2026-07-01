import type { InstructionIntent } from '../../../domain/input/index.js';

export interface ClassifyInstructionIntent {
  conduct(input: { content: string }): InstructionIntent;
}
