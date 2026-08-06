import type {
  WorkflowAIChatInput,
  WorkflowAIClientInput,
  WorkflowAIStreamEvent,
} from '../../../../application/ports/outbound/workflow-ai-client.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../../application/runtime-filesystem-sandbox.js';
import type { CliCommand, CliCommandResult, CliCommandRunner } from '../cli-command-runner.js';

export type CliModelTool = 'claude' | 'codex' | 'ollama';

export interface CliTextCommandInput {
  readonly model: string;
  readonly prompt: string;
  readonly chatInput: WorkflowAIChatInput;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
}

export interface CliStructuredCommandInput {
  readonly model: string;
  readonly prompt: string;
  readonly request: WorkflowAIClientInput;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
}

export interface CliStreamInput extends CliTextCommandInput {
  readonly runner: CliCommandRunner;
  readonly cancellationSignal?: AbortSignal;
}

export interface CliModelAdapter {
  readonly tool: CliModelTool;
  readonly executable: string;

  commandForText(input: CliTextCommandInput): CliCommand;
  commandForStructured(input: CliStructuredCommandInput): CliCommand;
  commandForStructuredRepair(input: CliStructuredCommandInput): CliCommand;
  decodeTextResult(result: CliCommandResult): string;
  decodeStructuredResult<T>(result: CliCommandResult): T;
  streamText?(input: CliStreamInput): AsyncIterable<WorkflowAIStreamEvent>;
}
