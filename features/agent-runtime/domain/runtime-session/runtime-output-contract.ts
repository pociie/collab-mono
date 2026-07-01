export type RuntimeWorkflowExpectedOutput =
  | 'implementation_plan'
  | 'workspace_edit_plan'
  | 'risk_review'
  | 'test_plan'
  | 'design_feedback'
  | 'context_request'
  | 'final_answer';

export type RuntimeAgentOutput =
  | {
      readonly kind: 'text';
      readonly content: string;
      readonly summary?: string;
    }
  | {
      readonly kind: 'structured';
      readonly value: unknown;
      readonly summary?: string;
    }
  | {
      readonly kind: 'workspace_edit_plan';
      readonly value: unknown;
      readonly summary?: string;
      readonly requiresApproval: true;
    };

export class RuntimeAgentOutputRecord<TOutput extends RuntimeAgentOutput = RuntimeAgentOutput> {
  private constructor(private readonly outputValue: TOutput) {}

  static emptyText(): RuntimeAgentOutputRecord<Extract<RuntimeAgentOutput, { readonly kind: 'text' }>> {
    return new RuntimeAgentOutputRecord({
      kind: 'text',
      content: '',
      summary: 'No runtime output was produced.',
    });
  }

  static from<TOutput extends RuntimeAgentOutput>(
    output: TOutput,
  ): RuntimeAgentOutputRecord<TOutput> {
    return new RuntimeAgentOutputRecord(cloneUnknown(output) as TOutput);
  }

  output(): TOutput {
    return cloneUnknown(this.outputValue) as TOutput;
  }
}

export type RuntimeDriverOutputContract =
  | { readonly kind: 'text'; readonly summary?: string }
  | { readonly kind: 'structured'; readonly schemaName?: string; readonly schema?: Record<string, unknown> }
  | { readonly kind: 'workspace_edit_plan'; readonly requiresApproval: true };

export type RuntimeOutputContractSnapshot = {
  readonly kind: 'text' | 'structured' | 'workspace_edit_plan';
  readonly summary?: string;
  readonly schemaName?: string;
  readonly schema?: Record<string, unknown>;
  readonly requiresApproval?: boolean;
  readonly requiresVerification?: boolean;
};

export type RuntimeStructuredOutputDescriptor = {
  readonly schemaName?: string;
  readonly schema: Record<string, unknown>;
};

export type RuntimeOutputRequirementSnapshot = {
  readonly kind: RuntimeOutputContractSnapshot['kind'];
  readonly requiresStructuredGeneration: boolean;
  readonly requiresHumanApproval: boolean;
  readonly requiresVerification: boolean;
  readonly workflowExpectedOutput: RuntimeWorkflowExpectedOutput;
};

export interface RuntimeOutputVerificationEvidenceSnapshot {
  readonly required: boolean;
  readonly evidenceIds: readonly string[];
}

export interface RuntimeTaskProfileOutputMaterial {
  readonly kind: RuntimeOutputContractSnapshot['kind'];
  readonly hasContract: boolean;
  readonly verification: RuntimeOutputVerificationEvidence;
}

export interface RuntimeWorkspaceEditPlanningRouteSource {
  producesWorkspaceEditPlan(): boolean;
}

export interface RuntimeWorkspaceEditPlanningOutputSource {
  workflowExpectedOutput(): RuntimeWorkflowExpectedOutput;
}

export class RuntimeWorkflowOutputPurpose {
  private constructor(private readonly expectedOutput: RuntimeWorkflowExpectedOutput) {}

  static from(expectedOutput: RuntimeWorkflowExpectedOutput): RuntimeWorkflowOutputPurpose {
    return new RuntimeWorkflowOutputPurpose(expectedOutput);
  }

  requiresWorkspaceEditPlanning(): boolean {
    return this.expectedOutput === 'workspace_edit_plan';
  }

  expectedOutputKind(): RuntimeWorkflowExpectedOutput {
    return this.expectedOutput;
  }
}

export class RuntimeWorkspaceEditPlanningNeed {
  private constructor(private readonly requiredValue: boolean) {}

  static from(input: {
    readonly route: RuntimeWorkspaceEditPlanningRouteSource;
    readonly output: RuntimeWorkspaceEditPlanningOutputSource;
  }): RuntimeWorkspaceEditPlanningNeed {
    const outputPurpose = RuntimeWorkflowOutputPurpose.from(input.output.workflowExpectedOutput());

    return new RuntimeWorkspaceEditPlanningNeed(
      input.route.producesWorkspaceEditPlan() ||
      outputPurpose.requiresWorkspaceEditPlanning(),
    );
  }

  required(): boolean {
    return this.requiredValue;
  }
}

export class RuntimeOutputEvidence {
  private constructor(private readonly output: RuntimeOutputContractModel) {}

  static fromContract(contract: RuntimeOutputContractSnapshot): RuntimeOutputEvidence {
    return new RuntimeOutputEvidence(runtimeOutputContractOf(contract));
  }

  kindLabel(): RuntimeOutputContractSnapshot['kind'] {
    return this.output.outputKindLabel();
  }

  schemaName(): string | undefined {
    return this.output.schemaName();
  }

  declaresContract(): boolean {
    return this.output.declaresOutputContract();
  }

  verificationEvidence(): RuntimeOutputVerificationEvidence {
    return this.output.requirement().verificationEvidence();
  }

  taskProfileMaterial(): RuntimeTaskProfileOutputMaterial {
    return {
      kind: this.kindLabel(),
      hasContract: this.declaresContract(),
      verification: this.verificationEvidence(),
    };
  }

  workspaceEditPlanningNeed(
    route: RuntimeWorkspaceEditPlanningRouteSource,
  ): RuntimeWorkspaceEditPlanningNeed {
    return RuntimeWorkspaceEditPlanningNeed.from({
      route,
      output: this.output,
    });
  }
}

export class RuntimeOutputVerificationEvidence {
  private constructor(private readonly value: RuntimeOutputVerificationEvidenceSnapshot) {}

  static fromRequirement(input: {
    readonly requiresVerification: boolean;
  }): RuntimeOutputVerificationEvidence {
    return new RuntimeOutputVerificationEvidence({
      required: input.requiresVerification,
      evidenceIds: input.requiresVerification
        ? ['output_contract.requires_verification']
        : [],
    });
  }

  required(): boolean {
    return this.value.required;
  }

  evidenceIds(): readonly string[] {
    return [...this.value.evidenceIds];
  }

  snapshot(): RuntimeOutputVerificationEvidenceSnapshot {
    return {
      required: this.value.required,
      evidenceIds: [...this.value.evidenceIds],
    };
  }
}

export class RuntimeOutputRequirement {
  private constructor(private readonly value: RuntimeOutputRequirementSnapshot) {}

  static from(input: RuntimeOutputRequirementSnapshot): RuntimeOutputRequirement {
    return new RuntimeOutputRequirement({ ...input });
  }

  requiresStructuredGeneration(): boolean {
    return this.value.requiresStructuredGeneration;
  }

  requiresHumanApproval(): boolean {
    return this.value.requiresHumanApproval;
  }

  requiresVerification(): boolean {
    return this.value.requiresVerification;
  }

  verificationEvidence(): RuntimeOutputVerificationEvidence {
    return RuntimeOutputVerificationEvidence.fromRequirement({
      requiresVerification: this.requiresVerification(),
    });
  }

  verificationEvidenceIds(): readonly string[] {
    return this.verificationEvidence().evidenceIds();
  }

  workflowExpectedOutput(): RuntimeWorkflowExpectedOutput {
    return this.value.workflowExpectedOutput;
  }

  outputKind(): RuntimeOutputContractSnapshot['kind'] {
    return this.value.kind;
  }

  snapshot(): RuntimeOutputRequirementSnapshot {
    return { ...this.value };
  }
}

export abstract class RuntimeOutputContractModel {
  protected constructor(snapshot: RuntimeOutputContractSnapshot) {
    this.snapshot = cloneRuntimeOutputContractSnapshot(snapshot);
  }

  protected readonly snapshot: RuntimeOutputContractSnapshot;

  abstract readonly kind: RuntimeOutputContractSnapshot['kind'];

  requirement(): RuntimeOutputRequirement {
    return RuntimeOutputRequirement.from({
      kind: this.kind,
      requiresStructuredGeneration: false,
      requiresHumanApproval: Boolean(this.snapshot.requiresApproval),
      requiresVerification: Boolean(this.snapshot.requiresVerification),
      workflowExpectedOutput: 'final_answer',
    });
  }

  requiresStructuredGeneration(): boolean {
    return this.requirement().requiresStructuredGeneration();
  }

  requiresHumanApproval(): boolean {
    return this.requirement().requiresHumanApproval();
  }

  requiresVerification(): boolean {
    return this.requirement().requiresVerification();
  }

  workflowExpectedOutput(): RuntimeWorkflowExpectedOutput {
    return this.requirement().workflowExpectedOutput();
  }

  structuredOutput(): RuntimeStructuredOutputDescriptor | undefined {
    return undefined;
  }

  promptFor(basePrompt: string): string {
    return basePrompt;
  }

  outputFromText(text: string): RuntimeAgentOutput {
    return {
      kind: 'text',
      content: text,
      summary: this.snapshot.summary,
    };
  }

  outputFromStructuredValue(value: unknown): RuntimeAgentOutput {
    return {
      kind: 'structured',
      value: cloneUnknown(value),
      summary: this.snapshot.schemaName,
    };
  }

  outputKindLabel(): RuntimeOutputContractSnapshot['kind'] {
    return this.kind;
  }

  declaresOutputContract(): boolean {
    return this.outputKindLabel() !== undefined || this.schemaName() !== undefined;
  }

  schemaName(): string | undefined {
    return this.snapshot.schemaName;
  }

  toRuntimeDto(): RuntimeDriverOutputContract {
    return { kind: 'text', summary: this.snapshot.summary };
  }
}

export class TextRuntimeOutputContract extends RuntimeOutputContractModel {
  readonly kind = 'text' as const;

  constructor(snapshot: RuntimeOutputContractSnapshot) {
    super(snapshot);
  }

  toRuntimeDto(): RuntimeDriverOutputContract {
    return { kind: 'text', summary: this.snapshot.summary };
  }
}

export class StructuredRuntimeOutputContract extends RuntimeOutputContractModel {
  readonly kind = 'structured' as const;

  constructor(snapshot: RuntimeOutputContractSnapshot) {
    super(snapshot);
  }

  requirement(): RuntimeOutputRequirement {
    return RuntimeOutputRequirement.from({
      kind: this.kind,
      requiresStructuredGeneration: true,
      requiresHumanApproval: Boolean(this.snapshot.requiresApproval),
      requiresVerification: Boolean(this.snapshot.requiresVerification),
      workflowExpectedOutput: 'final_answer',
    });
  }

  requiresStructuredGeneration(): boolean {
    return this.requirement().requiresStructuredGeneration();
  }

  structuredOutput(): RuntimeStructuredOutputDescriptor {
    return {
      schemaName: this.snapshot.schemaName,
      schema: cloneRecord(this.snapshot.schema ?? {}),
    };
  }

  promptFor(basePrompt: string): string {
    return [
      basePrompt,
      'Return only one valid JSON object matching this schema.',
      JSON.stringify(this.structuredOutput().schema, null, 2),
    ].join('\n\n');
  }

  outputFromStructuredValue(value: unknown): RuntimeAgentOutput {
    return {
      kind: 'structured',
      value: cloneUnknown(value),
      summary: this.snapshot.schemaName,
    };
  }

  toRuntimeDto(): RuntimeDriverOutputContract {
    return {
      kind: 'structured',
      schemaName: this.snapshot.schemaName,
      schema: this.snapshot.schema ? cloneRecord(this.snapshot.schema) : undefined,
    };
  }
}

export class WorkspaceEditPlanRuntimeOutputContract extends RuntimeOutputContractModel {
  readonly kind = 'workspace_edit_plan' as const;

  constructor(snapshot: RuntimeOutputContractSnapshot) {
    super(snapshot);
  }

  requirement(): RuntimeOutputRequirement {
    return RuntimeOutputRequirement.from({
      kind: this.kind,
      requiresStructuredGeneration: false,
      requiresHumanApproval: true,
      requiresVerification: true,
      workflowExpectedOutput: 'workspace_edit_plan',
    });
  }

  requiresHumanApproval(): boolean {
    return this.requirement().requiresHumanApproval();
  }

  requiresVerification(): boolean {
    return this.requirement().requiresVerification();
  }

  workflowExpectedOutput(): RuntimeWorkflowExpectedOutput {
    return this.requirement().workflowExpectedOutput();
  }

  outputFromText(text: string): RuntimeAgentOutput {
    return {
      kind: 'workspace_edit_plan',
      value: text,
      summary: 'workspace edit plan',
      requiresApproval: true,
    };
  }

  toRuntimeDto(): RuntimeDriverOutputContract {
    return { kind: 'workspace_edit_plan', requiresApproval: true };
  }
}

export function runtimeOutputContractOf(
  contract: RuntimeOutputContractSnapshot,
): RuntimeOutputContractModel {
  switch (contract.kind) {
    case 'structured':
      return new StructuredRuntimeOutputContract(contract);
    case 'workspace_edit_plan':
      return new WorkspaceEditPlanRuntimeOutputContract(contract);
    case 'text':
      return new TextRuntimeOutputContract(contract);
  }
}

function cloneRuntimeOutputContractSnapshot(
  snapshot: RuntimeOutputContractSnapshot,
): RuntimeOutputContractSnapshot {
  return {
    ...snapshot,
    schema: snapshot.schema ? cloneRecord(snapshot.schema) : undefined,
  };
}

function cloneRecord(record: Record<string, unknown>): Record<string, unknown> {
  return cloneUnknown(record) as Record<string, unknown>;
}

function cloneUnknown(value: unknown): unknown {
  if (value instanceof Date) {
    return new Date(value);
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
