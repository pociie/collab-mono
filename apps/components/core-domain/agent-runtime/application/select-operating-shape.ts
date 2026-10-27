import { selectOperatingShape } from '../domain/execution-routing/index.js';
import type {
  SelectedOperatingShape,
  SelectOperatingShape,
  SelectOperatingShapeInput,
} from './ports/inbound/select-operating-shape.js';

export class SelectOperatingShapeUseCase implements SelectOperatingShape {
  conduct(input: SelectOperatingShapeInput): SelectedOperatingShape {
    return selectOperatingShape(input);
  }
}
