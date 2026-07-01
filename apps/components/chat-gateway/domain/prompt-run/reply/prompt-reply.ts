export interface PromptReplyDeliverySnapshot {
  readonly chunks: readonly string[];
  readonly completion: {
    readonly content: string;
    readonly completedAt: number;
  };
}

export class PromptReply {
  private constructor(private readonly text: string) {}

  static fromText(text: string): PromptReply {
    return new PromptReply(text);
  }

  content(): string {
    return this.text;
  }

  chunks(maxLength = 180): readonly string[] {
    if (maxLength < 1) return [this.text];
    const chunks = this.text.match(new RegExp(`[\\s\\S]{1,${maxLength}}`, 'g')) ?? [];
    return chunks.length > 0 ? chunks : [this.text];
  }

  delivery(input: {
    readonly completedAt: number;
    readonly maxChunkLength?: number;
  }): PromptReplyDeliverySnapshot {
    return {
      chunks: this.chunks(input.maxChunkLength),
      completion: {
        content: this.text,
        completedAt: input.completedAt,
      },
    };
  }
}
