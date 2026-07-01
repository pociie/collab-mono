import type {
  ModelAuthEntry,
} from '../../../../../domain/prompt-run/index.js';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '../../../../ports/outbound/runtime/index.js';
import type {
  ExecutionSurface,
} from '../../../../ports/outbound/runtime/agent-runtime-driver.js';
import type {
  RuntimeExecutionEnvironment,
} from '../../../../ports/outbound/runtime/runtime-execution-environment.js';
import {
  PromptRunRuntimeAccessReadiness,
  type PromptRunRuntimeAttachment,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunRuntimeExecutionReadinessSnapshot {
  readonly executionSurface: ExecutionSurface | undefined;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly effectiveAttachments?: readonly PromptRunRuntimeAttachment[];
}

export interface PromptRunRuntimeExecutionReadinessInput {
  readonly providerId?: string;
  readonly modelAuth: readonly ModelAuthEntry[];
  readonly workspacePath?: string;
  readonly attachments?: readonly PromptRunRuntimeAttachment[];
}

export class PromptRunRuntimeExecutionReadiness {
  private constructor(private readonly input: {
    readonly runtimeExecutionEnvironment: RuntimeExecutionEnvironment;
  }) {}

  static from(input: {
    readonly runtimeExecutionEnvironment: RuntimeExecutionEnvironment;
  }): PromptRunRuntimeExecutionReadiness {
    return new PromptRunRuntimeExecutionReadiness(input);
  }

  prepare(input: PromptRunRuntimeExecutionReadinessInput): PromptRunRuntimeExecutionReadinessSnapshot {
    const runtimeAccess = PromptRunRuntimeAccessReadiness.prepare({
      providerId: input.providerId,
      modelAuth: input.modelAuth,
      workspacePath: input.workspacePath,
      attachments: input.attachments,
    });
    const { toolPolicy } = runtimeAccess;
    const executionSurface = this.input.runtimeExecutionEnvironment.configuredSurface();
    const runtimeSandbox = this.input.runtimeExecutionEnvironment.filesystemSandboxFor({
      workspacePath: input.workspacePath,
      toolPolicy,
      executionSurface,
    });
    return {
      executionSurface,
      useUnifiedRuntimeDriver: this.input.runtimeExecutionEnvironment.usesUnifiedRuntimeDriver(),
      toolPolicy,
      runtimeSandbox,
      effectiveAttachments: runtimeAccess.effectiveAttachments,
    };
  }
}
