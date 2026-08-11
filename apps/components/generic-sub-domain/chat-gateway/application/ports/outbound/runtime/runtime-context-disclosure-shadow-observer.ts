import type { ChatPromptClientConnectionPort } from '../../client/chat-client-port.js';

export interface RuntimeContextDisclosureStructuredInput {
  readonly system: string;
  readonly user: string;
  readonly schema: Record<string, unknown>;
  readonly model?: string;
  readonly provider?: string;
}

export interface RuntimeContextDisclosureStructuredOutput {
  conduct<T>(input: RuntimeContextDisclosureStructuredInput): Promise<T>;
}

export interface RuntimeContextDisclosureShadowObservationInput {
  readonly client: ChatPromptClientConnectionPort;
  readonly runId: string;
  readonly requestRefId: string;
  readonly requestSummary: string;
  readonly workspacePath?: string;
  readonly generateStructuredOutput: RuntimeContextDisclosureStructuredOutput;
}

export interface RuntimeContextDisclosureShadowObserver {
  observe(input: RuntimeContextDisclosureShadowObservationInput): void;
}
