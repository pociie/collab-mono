import type {
  RuntimeExecutionRoute,
} from './runtime-execution-plan.js';

export type RuntimeWorkspaceRequirementReason =
  | 'workspace_edit_plan_route'
  | 'workspace_path_provided';

export interface RuntimeWorkspaceRequirementSnapshot {
  readonly required: boolean;
  readonly workspacePath?: string;
  readonly reasons: readonly RuntimeWorkspaceRequirementReason[];
}

export interface RuntimeWorkspaceRequirementInput {
  readonly route: RuntimeExecutionRoute;
  readonly workspacePath?: string;
}

export class RuntimeWorkspaceRequirementReasons {
  private constructor(private readonly values: readonly RuntimeWorkspaceRequirementReason[]) {}

  static from(input: RuntimeWorkspaceRequirementInput): RuntimeWorkspaceRequirementReasons {
    return new RuntimeWorkspaceRequirementReasons([
      ...(input.route === 'workspace_edit_plan'
        ? ['workspace_edit_plan_route' as const]
        : []),
      ...(input.workspacePath
        ? ['workspace_path_provided' as const]
        : []),
    ]);
  }

  required(): boolean {
    return this.values.length > 0;
  }

  reasonCodes(): readonly RuntimeWorkspaceRequirementReason[] {
    return [...this.values];
  }
}

export class RuntimeWorkspaceRequirement {
  private constructor(private readonly value: RuntimeWorkspaceRequirementSnapshot) {}

  static from(input: RuntimeWorkspaceRequirementInput): RuntimeWorkspaceRequirement {
    const reasons = RuntimeWorkspaceRequirementReasons.from(input);

    return new RuntimeWorkspaceRequirement({
      required: reasons.required(),
      workspacePath: input.workspacePath,
      reasons: reasons.reasonCodes(),
    });
  }

  required(): boolean {
    return this.value.required;
  }

  workspacePath(): string | undefined {
    return this.value.workspacePath;
  }

  missingRequiredPath(): boolean {
    return this.required() && this.value.workspacePath === undefined;
  }

  reasons(): readonly RuntimeWorkspaceRequirementReason[] {
    return this.value.reasons;
  }

  snapshot(): RuntimeWorkspaceRequirementSnapshot {
    return {
      required: this.value.required,
      workspacePath: this.value.workspacePath,
      reasons: [...this.value.reasons],
    };
  }
}
