import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from './runtime-read-model.js';
import type {
  ExecutionSurface,
} from './agent-runtime-driver.js';

export const RUNTIME_EXECUTION_ENVIRONMENT = Symbol('RUNTIME_EXECUTION_ENVIRONMENT');

export interface RuntimeFilesystemSandboxRequest {
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly executionSurface?: ExecutionSurface;
}

export interface RuntimeExecutionEnvironment {
  configuredSurface(): ExecutionSurface | undefined;
  usesUnifiedRuntimeDriver(): boolean;
  filesystemSandboxFor(request: RuntimeFilesystemSandboxRequest): RuntimeFilesystemSandboxPolicy;
}
