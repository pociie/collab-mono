export interface PromptRunRequestRef {
  readonly id: string;
  readonly label: string;
  readonly excerpt: string;
}

export interface PromptRunTaskRef {
  readonly id: string;
  readonly label: string;
  readonly status?: 'queued' | 'running' | 'completed' | 'failed';
}
