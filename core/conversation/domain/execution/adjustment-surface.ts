export type CoordinationKind =
  | 'single_select'
  | 'visual_select'
  | 'code_direction'
  | 'qa_review'
  | 'form';

export type CoordinationOption = {
  id: string;
  label: string;
  description?: string;
  preview?: string;
  complexity?: 1 | 2 | 3 | 4;
  tags?: string[];
};

export type CoordinationField = {
  id: string;
  label: string;
  placeholder?: string;
};

export type AdjustmentSurfaceSnapshot = {
  id: string;
  executionId: string;
  stepId: string;
  question: string;
  kind: CoordinationKind;
  blocking: boolean;
  options?: CoordinationOption[];
  fields?: CoordinationField[];
  requestedAt: Date;
};

export interface AdjustmentSurface extends AdjustmentSurfaceSnapshot {
  isBlocking(): boolean;
  responseRequirement(): AdjustmentResponseRequirement;
  requiresSelection(): boolean;
  requiresInput(): boolean;
  toSnapshot(): AdjustmentSurfaceSnapshot;
}

export type AdjustmentResponse =
  | { kind: 'option_selected'; optionId: string }
  | { kind: 'form_submitted';  answers: Record<string, string> };

export type AdjustmentResponseRequirementSnapshot = {
  readonly surfaceId: string;
  readonly kind: CoordinationKind;
  readonly blocking: boolean;
  readonly requiredResponse: 'selection' | 'input';
};

export class AdjustmentResponseRequirement {
  private constructor(private readonly snapshot: AdjustmentResponseRequirementSnapshot) {}

  static selection(input: {
    readonly surfaceId: string;
    readonly kind: CoordinationKind;
    readonly blocking: boolean;
  }): AdjustmentResponseRequirement {
    return new AdjustmentResponseRequirement({
      surfaceId: input.surfaceId,
      kind: input.kind,
      blocking: input.blocking,
      requiredResponse: 'selection',
    });
  }

  static input(input: {
    readonly surfaceId: string;
    readonly kind: CoordinationKind;
    readonly blocking: boolean;
  }): AdjustmentResponseRequirement {
    return new AdjustmentResponseRequirement({
      surfaceId: input.surfaceId,
      kind: input.kind,
      blocking: input.blocking,
      requiredResponse: 'input',
    });
  }

  requiresSelection(): boolean {
    return this.snapshot.requiredResponse === 'selection';
  }

  requiresInput(): boolean {
    return this.snapshot.requiredResponse === 'input';
  }

  isBlocking(): boolean {
    return this.snapshot.blocking;
  }

  toSnapshot(): AdjustmentResponseRequirementSnapshot {
    return { ...this.snapshot };
  }
}

abstract class BaseAdjustmentSurface implements AdjustmentSurface {
  protected constructor(private readonly props: AdjustmentSurfaceSnapshot) {}

  get id(): string { return this.props.id; }
  get executionId(): string { return this.props.executionId; }
  get stepId(): string { return this.props.stepId; }
  get question(): string { return this.props.question; }
  get kind(): CoordinationKind { return this.props.kind; }
  get blocking(): boolean { return this.props.blocking; }
  get options(): CoordinationOption[] | undefined { return this.props.options ? [...this.props.options] : undefined; }
  get fields(): CoordinationField[] | undefined { return this.props.fields ? [...this.props.fields] : undefined; }
  get requestedAt(): Date { return new Date(this.props.requestedAt); }

  isBlocking(): boolean {
    return this.props.blocking;
  }

  toSnapshot(): AdjustmentSurfaceSnapshot {
    return {
      ...this.props,
      options: this.props.options ? [...this.props.options] : undefined,
      fields: this.props.fields ? [...this.props.fields] : undefined,
      requestedAt: new Date(this.props.requestedAt),
    };
  }

  protected requirementInput(): {
    readonly surfaceId: string;
    readonly kind: CoordinationKind;
    readonly blocking: boolean;
  } {
    return {
      surfaceId: this.props.id,
      kind: this.props.kind,
      blocking: this.props.blocking,
    };
  }

  abstract responseRequirement(): AdjustmentResponseRequirement;
  abstract requiresSelection(): boolean;
  abstract requiresInput(): boolean;
}

export class SingleSelectAdjustmentSurface extends BaseAdjustmentSurface {
  constructor(props: Omit<AdjustmentSurfaceSnapshot, 'kind'>) {
    super({ ...props, kind: 'single_select' });
  }

  requiresSelection(): boolean {
    return this.responseRequirement().requiresSelection();
  }

  requiresInput(): boolean {
    return this.responseRequirement().requiresInput();
  }

  responseRequirement(): AdjustmentResponseRequirement {
    return AdjustmentResponseRequirement.selection(this.requirementInput());
  }
}

export class VisualSelectAdjustmentSurface extends BaseAdjustmentSurface {
  constructor(props: Omit<AdjustmentSurfaceSnapshot, 'kind'>) {
    super({ ...props, kind: 'visual_select' });
  }

  requiresSelection(): boolean {
    return this.responseRequirement().requiresSelection();
  }

  requiresInput(): boolean {
    return this.responseRequirement().requiresInput();
  }

  responseRequirement(): AdjustmentResponseRequirement {
    return AdjustmentResponseRequirement.selection(this.requirementInput());
  }
}

export class CodeDirectionAdjustmentSurface extends BaseAdjustmentSurface {
  constructor(props: Omit<AdjustmentSurfaceSnapshot, 'kind'>) {
    super({ ...props, kind: 'code_direction' });
  }

  requiresSelection(): boolean {
    return this.responseRequirement().requiresSelection();
  }

  requiresInput(): boolean {
    return this.responseRequirement().requiresInput();
  }

  responseRequirement(): AdjustmentResponseRequirement {
    return AdjustmentResponseRequirement.selection(this.requirementInput());
  }
}

export class QaReviewAdjustmentSurface extends BaseAdjustmentSurface {
  constructor(props: Omit<AdjustmentSurfaceSnapshot, 'kind'>) {
    super({ ...props, kind: 'qa_review' });
  }

  requiresSelection(): boolean {
    return this.responseRequirement().requiresSelection();
  }

  requiresInput(): boolean {
    return this.responseRequirement().requiresInput();
  }

  responseRequirement(): AdjustmentResponseRequirement {
    return AdjustmentResponseRequirement.input(this.requirementInput());
  }
}

export class FormAdjustmentSurface extends BaseAdjustmentSurface {
  constructor(props: Omit<AdjustmentSurfaceSnapshot, 'kind'>) {
    super({ ...props, kind: 'form' });
  }

  requiresSelection(): boolean {
    return this.responseRequirement().requiresSelection();
  }

  requiresInput(): boolean {
    return this.responseRequirement().requiresInput();
  }

  responseRequirement(): AdjustmentResponseRequirement {
    return AdjustmentResponseRequirement.input(this.requirementInput());
  }
}

export const adjustmentSurfaceFromSnapshot = (
  snapshot: AdjustmentSurfaceSnapshot,
): AdjustmentSurface => {
  const props = { ...snapshot, requestedAt: new Date(snapshot.requestedAt) };
  switch (snapshot.kind) {
    case 'single_select': return new SingleSelectAdjustmentSurface(props);
    case 'visual_select': return new VisualSelectAdjustmentSurface(props);
    case 'code_direction': return new CodeDirectionAdjustmentSurface(props);
    case 'qa_review': return new QaReviewAdjustmentSurface(props);
    case 'form': return new FormAdjustmentSurface(props);
  }
};

/**
 * @deprecated Use `surface.responseRequirement().isBlocking()` when reading
 * adjustment response requirements.
 */
export const isBlocking = (surface: AdjustmentSurface): boolean =>
  surface.isBlocking();

/**
 * @deprecated Use `surface.responseRequirement().requiresSelection()` when
 * reading adjustment response requirements.
 */
export const requiresSelection = (surface: AdjustmentSurface): boolean =>
  surface.responseRequirement().requiresSelection();

/**
 * @deprecated Use `surface.responseRequirement().requiresInput()` when reading
 * adjustment response requirements.
 */
export const requiresInput = (surface: AdjustmentSurface): boolean =>
  surface.responseRequirement().requiresInput();

/** 사용자가 옵션을 선택함 */
export const optionChosen = (optionId: string): AdjustmentResponse =>
  ({ kind: 'option_selected', optionId });

/** 사용자가 폼을 작성 완료함 */
export const formCompleted = (answers: Record<string, string>): AdjustmentResponse =>
  ({ kind: 'form_submitted', answers });
