const SAFE_SCOPE_REF = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,255}$/;

export interface ConversationExecutionScopeRefs {
  readonly frameworkRef: string;
  readonly teamRef: string;
  readonly personalTemplateRef: string;
  readonly runtimeAssignmentRef: string;
}

export interface ConversationExecutionScopeBinding extends ConversationExecutionScopeRefs {
  readonly schema: 'conversation-execution-scope-binding/v1';
  readonly personalTemplateBoundary: 'identity_free';
  readonly runtimeAssignmentBoundary: 'private_runtime';
}

export class ConversationExecutionScopeBindingError extends Error {
  readonly name = 'ConversationExecutionScopeBindingError';

  constructor(readonly reason: 'scope_ref_invalid') {
    super(`conversation execution scope binding failed: ${reason}`);
  }
}

export function bindConversationExecutionScope(
  refs: ConversationExecutionScopeRefs,
): ConversationExecutionScopeBinding {
  return Object.freeze({
    schema: 'conversation-execution-scope-binding/v1',
    frameworkRef: scopeRef(refs.frameworkRef),
    teamRef: scopeRef(refs.teamRef),
    personalTemplateRef: scopeRef(refs.personalTemplateRef),
    runtimeAssignmentRef: scopeRef(refs.runtimeAssignmentRef),
    personalTemplateBoundary: 'identity_free',
    runtimeAssignmentBoundary: 'private_runtime',
  });
}

function scopeRef(value: string): string {
  if (!SAFE_SCOPE_REF.test(value)) {
    throw new ConversationExecutionScopeBindingError('scope_ref_invalid');
  }
  return value;
}
