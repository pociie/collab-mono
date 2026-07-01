import type {
  DynamicWorkflowPlan,
} from '../ports/inbound/plan-dynamic-workflow.js';
import type {
  AgentExecutionSelection,
  ExecutionSurface,
} from '../ports/outbound/agent-runtime-driver.js';
import type {
  WorkflowAIReasoningEffort,
} from '../ports/outbound/workflow-ai-client.js';
import type {
  ExecutableModelConfig,
} from './model-settings-resolver.js';
import {
  RuntimeExecutionSurfaceSelection,
} from '../../domain/execution-configuration/index.js';

export interface SelectAgentExecutionInput {
  readonly config: ExecutableModelConfig;
  readonly preferredSurface?: ExecutionSurface;
  readonly dynamicWorkflowPlan?: DynamicWorkflowPlan;
  readonly requiresNativeHandoff?: boolean;
  readonly requiresNativeMcp?: boolean;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
}

export interface AgentExecutionSelector {
  select(input: SelectAgentExecutionInput): AgentExecutionSelection;
}

export class DefaultAgentExecutionSelector implements AgentExecutionSelector {
  constructor(
    private readonly surfaceSelectionInputAssembler: AgentExecutionSurfaceSelectionInputAssembly =
      new DefaultAgentExecutionSurfaceSelectionInputAssembler(),
  ) {}

  select(input: SelectAgentExecutionInput): AgentExecutionSelection {
    const material = AgentExecutionSelectionMaterial.from(input);
    const selection = RuntimeExecutionSurfaceSelection.from(
      this.surfaceSelectionInputAssembler.assemble(input),
    ).snapshot();
    return {
      surface: selection.surface,
      framework: selection.framework,
      modelProviderId: material.modelProviderId(),
      model: material.model(),
      reasoningEffort: selection.reasoningEffort,
      fallbackSurfaces: selection.fallbackSurfaces,
      reason: selection.reason,
    };
  }
}

export interface AgentExecutionSurfaceSelectionInputAssembly {
  assemble(input: SelectAgentExecutionInput): Parameters<typeof RuntimeExecutionSurfaceSelection.from>[0];
}

export class DefaultAgentExecutionSurfaceSelectionInputAssembler
implements AgentExecutionSurfaceSelectionInputAssembly {
  assemble(input: SelectAgentExecutionInput): Parameters<typeof RuntimeExecutionSurfaceSelection.from>[0] {
    return AgentExecutionSelectionMaterial.from(input).surfaceSelectionInput();
  }
}

class AgentExecutionSelectionMaterial {
  private constructor(private readonly input: SelectAgentExecutionInput) {}

  static from(input: SelectAgentExecutionInput): AgentExecutionSelectionMaterial {
    return new AgentExecutionSelectionMaterial(input);
  }

  surfaceSelectionInput(): Parameters<typeof RuntimeExecutionSurfaceSelection.from>[0] {
    return {
      preferredSurface: this.input.preferredSurface,
      providerId: this.input.config.providerId,
      providerKind: this.input.config.providerKind,
      model: this.input.config.model,
      connectionMethod: this.input.config.connection.method,
      configReasoningEffort: this.input.config.reasoningEffort,
      requestedReasoningEffort: this.input.reasoningEffort,
      dynamicWorkflowDecision: this.input.dynamicWorkflowPlan?.decision,
      requiresNativeHandoff: this.input.requiresNativeHandoff,
      requiresNativeMcp: this.input.requiresNativeMcp,
    };
  }

  modelProviderId(): string {
    return this.input.config.providerId;
  }

  model(): string {
    return this.input.config.model;
  }
}

export function selectAgentExecution(input: SelectAgentExecutionInput): AgentExecutionSelection {
  return new DefaultAgentExecutionSelector().select(input);
}
