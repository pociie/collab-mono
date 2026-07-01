export interface PromptRunPromptHistoryEntry {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface PromptRunPromptAttachment {
  readonly name: string;
  readonly path?: string;
  readonly content?: string;
  readonly mimeType?: string;
}

export interface PromptRunPromptFileAttachment extends PromptRunPromptAttachment {
  readonly path: string;
}
