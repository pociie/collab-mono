import {
  RuntimePreparation,
  type RuntimePreparationCreateInput,
  type RuntimePreparationSnapshot,
} from './runtime-preparation.js';

export interface RuntimePreparationFactory {
  create(input: RuntimePreparationCreateInput): RuntimePreparation;
  rehydrate(snapshot: RuntimePreparationSnapshot): RuntimePreparation;
}

export class DefaultRuntimePreparationFactory implements RuntimePreparationFactory {
  create(input: RuntimePreparationCreateInput): RuntimePreparation {
    return RuntimePreparation.create(input);
  }

  rehydrate(snapshot: RuntimePreparationSnapshot): RuntimePreparation {
    return RuntimePreparation.rehydrate(snapshot);
  }
}
