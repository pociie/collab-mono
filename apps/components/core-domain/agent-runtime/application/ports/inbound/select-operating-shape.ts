import type {
  OperatingShapeSelection,
  OperatingShapeSelectionInput,
} from '../../../domain/execution-routing/index.js';

export type SelectOperatingShapeInput = OperatingShapeSelectionInput;

export type SelectedOperatingShape = OperatingShapeSelection;

export interface SelectOperatingShape {
  conduct(input: SelectOperatingShapeInput): SelectedOperatingShape;
}
