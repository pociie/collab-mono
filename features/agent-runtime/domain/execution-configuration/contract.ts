import {
  ApprovalExposure,
} from './approval-exposure.js';

export type ContractKind =
  | 'text'
  | 'structured'
  | 'workspace_edit_plan';

export interface ContractSnapshot {
  readonly kind: ContractKind;
  readonly schemaName?: string;
  readonly requiresApproval: boolean;
  readonly requiresVerification: boolean;
}

export interface ContractResultFitSnapshot {
  readonly accepted: boolean;
  readonly expectedKind: ContractKind;
  readonly actualKind: ContractKind;
  readonly reasons: readonly string[];
}

export class ContractResultFit {
  private constructor(
    private readonly acceptedValue: boolean,
    private readonly expectedKindValue: ContractKind,
    private readonly actualKindValue: ContractKind,
    private readonly reasonValues: readonly string[],
  ) {}

  static accepted(input: {
    readonly expectedKind: ContractKind;
    readonly actualKind: ContractKind;
  }): ContractResultFit {
    return new ContractResultFit(true, input.expectedKind, input.actualKind, []);
  }

  static rejected(input: {
    readonly expectedKind: ContractKind;
    readonly actualKind: ContractKind;
  }): ContractResultFit {
    return new ContractResultFit(
      false,
      input.expectedKind,
      input.actualKind,
      [`Runtime output kind ${input.actualKind} does not satisfy ${input.expectedKind} contract.`],
    );
  }

  accepted(): boolean {
    return this.acceptedValue;
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  summary(): string | undefined {
    return this.reasons()[0];
  }

  snapshot(): ContractResultFitSnapshot {
    return {
      accepted: this.acceptedValue,
      expectedKind: this.expectedKindValue,
      actualKind: this.actualKindValue,
      reasons: this.reasons(),
    };
  }
}

export class Contract {
  private constructor(private readonly props: ContractSnapshot) {}

  static text(input: Partial<ContractSnapshot> = {}): Contract {
    return new Contract({
      kind: 'text',
      requiresApproval: input.requiresApproval ?? false,
      requiresVerification: input.requiresVerification ?? false,
      schemaName: input.schemaName,
    });
  }

  static structured(input: {
    readonly schemaName?: string;
    readonly requiresVerification?: boolean;
  } = {}): Contract {
    return new Contract({
      kind: 'structured',
      schemaName: input.schemaName,
      requiresApproval: false,
      requiresVerification: input.requiresVerification ?? true,
    });
  }

  static workspaceEditPlan(input: {
    readonly schemaName?: string;
  } = {}): Contract {
    return new Contract({
      kind: 'workspace_edit_plan',
      schemaName: input.schemaName,
      requiresApproval: true,
      requiresVerification: true,
    });
  }

  static fromSnapshot(snapshot: ContractSnapshot): Contract {
    if (snapshot.kind === 'workspace_edit_plan') {
      return Contract.workspaceEditPlan({ schemaName: snapshot.schemaName });
    }
    return new Contract({ ...snapshot });
  }

  requiresApproval(): boolean {
    return this.approvalExposure().required();
  }

  approvalExposure(): ApprovalExposure {
    return this.props.requiresApproval
      ? ApprovalExposure.required('Runtime output contract requires approval.')
      : ApprovalExposure.none();
  }

  resultFit(resultShape: ContractKind): ContractResultFit {
    if (this.props.kind === resultShape) {
      return ContractResultFit.accepted({
        expectedKind: this.props.kind,
        actualKind: resultShape,
      });
    }

    return ContractResultFit.rejected({
      expectedKind: this.props.kind,
      actualKind: resultShape,
    });
  }

  accepts(resultShape: ContractKind): boolean {
    return this.resultFit(resultShape).accepted();
  }

  snapshot(): ContractSnapshot {
    return { ...this.props };
  }
}
