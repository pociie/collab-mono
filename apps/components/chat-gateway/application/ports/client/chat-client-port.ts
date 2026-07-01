export interface ChatPromptClientPort {
  emit(event: string, payload: unknown): void;
}

export interface ChatPromptClientConnectionPort extends ChatPromptClientPort {
  readonly id: string;
}

export interface ChatRunClientPort extends ChatPromptClientPort {}
