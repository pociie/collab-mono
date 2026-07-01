import {
  Gate,
  type GateCreateInput,
  type GateSnapshot,
} from './gate.js';

export interface GateFactory {
  create(input: GateCreateInput): Gate;
  rehydrate(snapshot: GateSnapshot): Gate;
}

export class DefaultGateFactory implements GateFactory {
  create(input: GateCreateInput): Gate {
    return Gate.create(input);
  }

  rehydrate(snapshot: GateSnapshot): Gate {
    return Gate.rehydrate(snapshot);
  }
}
