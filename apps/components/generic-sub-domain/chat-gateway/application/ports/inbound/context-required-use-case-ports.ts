export const SUBMIT_CONTEXT_RESPONSE = Symbol('SUBMIT_CONTEXT_RESPONSE');

export type ContextRequiredDisposition =
  | 'provided'
  | 'insufficient_information'
  | 'defer'
  | 'decline';

export interface ContextResponseSubmission {
  readonly contextRequestId: string;
  readonly requestRefId: string;
  readonly disposition: ContextRequiredDisposition;
  readonly content?: string;
}

export interface SubmitContextResponseCommand extends ContextResponseSubmission {
  readonly connectionId: string;
}

export interface SubmitContextResponse {
  conduct(command: SubmitContextResponseCommand): Promise<void>;
}
