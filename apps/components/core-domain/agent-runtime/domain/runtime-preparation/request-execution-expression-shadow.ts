export type RuntimeRequestExecutionExpressionShadowStatus =
  | 'disabled'
  | 'ready'
  | 'hold'
  | 'invalid'
  | 'superseded';

export interface RuntimeRequestExecutionExpressionShadowSnapshot {
  readonly kind: 'runtime-request-execution-expression-shadow/v1';
  readonly status: RuntimeRequestExecutionExpressionShadowStatus;
  readonly reportOnly: true;
  readonly authorityEffect: 'none';
  readonly acceptedAsExecutionEvidence: false;
  readonly consumerRef: string;
  readonly projectionId?: string;
  readonly expressionDigest?: string;
  readonly requestRevision?: string;
  readonly requestDigest?: string;
  readonly compositionRef?: string;
  readonly compositionDigest?: string;
  readonly mode?: string;
  readonly topologyRequirement?: string;
  readonly expressionDisposition?: 'complete_expression' | 'hold' | 'superseded';
  readonly missingFactCount?: number;
  readonly conflictCount?: number;
  readonly findingCodes: readonly string[];
  readonly rollbackDisposition: 'disable_request_execution_expression_shadow';
}
