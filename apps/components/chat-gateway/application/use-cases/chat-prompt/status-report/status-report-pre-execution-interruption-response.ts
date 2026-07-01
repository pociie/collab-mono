import {
  type PublishPromptRunPreExecutionInterruptionInput,
} from '../pre-execution/prompt-run-pre-execution-interruption-response.js';
import {
  createStatusReportPreExecutionInterruptionResponseContext,
  type StatusReportPreExecutionInterruptionPublisher,
  type StatusReportPreExecutionInterruptionResponseContext,
  type StatusReportPreExecutionInterruptionResponseContextInput,
} from './status-report-pre-execution-interruption-response-collaborators.js';

export type {
  StatusReportPreExecutionInterruptionPublisher,
  StatusReportPreExecutionInterruptionResponseContext,
  StatusReportPreExecutionInterruptionResponseContextInput,
} from './status-report-pre-execution-interruption-response-collaborators.js';

export interface StatusReportPreExecutionInterruptionInput
  extends PublishPromptRunPreExecutionInterruptionInput {}

export class StatusReportPreExecutionInterruptionResponse {
  private constructor(private readonly context: StatusReportPreExecutionInterruptionResponseContext) {}

  static from(
    input: StatusReportPreExecutionInterruptionResponseContextInput,
  ): StatusReportPreExecutionInterruptionResponse {
    return new StatusReportPreExecutionInterruptionResponse(
      createStatusReportPreExecutionInterruptionResponseContext(input),
    );
  }

  publish(input: StatusReportPreExecutionInterruptionInput): void {
    this.context.response.publish(input);
  }
}
