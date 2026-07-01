export type SessionWait = '30m' | '1h' | '4h' | '24h' | 'unlimited';
export type CoordinationLimit = 1 | 2 | 3 | 5 | 'unlimited';

export type ExecutionPolicy = {
  readonly maxSessionWait: SessionWait;
  readonly maxCoordination: CoordinationLimit;
};

export const defaultExecutionPolicy: ExecutionPolicy = {
  maxSessionWait: '4h',
  maxCoordination: 3,
};
