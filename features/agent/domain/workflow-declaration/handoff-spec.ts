export type HandoffSpec = {
  readonly trigger: string;
  readonly content: string;
  readonly reviewGate: string;
  readonly conflictRule: string;
};
