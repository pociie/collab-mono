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

export type AdjustmentSurface = {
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

export type AdjustmentResponse =
  | { kind: 'option_selected'; optionId: string }
  | { kind: 'form_submitted';  answers: Record<string, string> };

export const isBlocking = (surface: AdjustmentSurface): boolean =>
  surface.blocking;

export const requiresSelection = (surface: AdjustmentSurface): boolean =>
  surface.kind === 'single_select' ||
  surface.kind === 'visual_select' ||
  surface.kind === 'code_direction';

export const requiresInput = (surface: AdjustmentSurface): boolean =>
  surface.kind === 'form' ||
  surface.kind === 'qa_review';

/** 사용자가 옵션을 선택함 */
export const optionChosen = (optionId: string): AdjustmentResponse =>
  ({ kind: 'option_selected', optionId });

/** 사용자가 폼을 작성 완료함 */
export const formCompleted = (answers: Record<string, string>): AdjustmentResponse =>
  ({ kind: 'form_submitted', answers });
