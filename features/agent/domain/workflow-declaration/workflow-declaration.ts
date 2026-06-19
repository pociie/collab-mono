import type { WorkflowSpec } from './workflow-spec.js';
import type { ExecutionPolicy } from './execution-policy.js';
import type { HandoffSpec } from './handoff-spec.js';
import type { WorkflowArtifacts } from './workflow-artifacts.js';
import { artifactsFor } from './workflow-artifacts.js';
import { defaultWorkflowSpec } from './workflow-spec.js';
import { defaultExecutionPolicy } from './execution-policy.js';

export type WorkflowDeclaration = {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  /** goal 모듈이 WorkflowDeclarationImproved 이벤트 수신 시 캐시 무효화에 사용 */
  goalId?: string;
  spec: WorkflowSpec;
  policy: ExecutionPolicy;
  handoff: HandoffSpec;
  artifacts: WorkflowArtifacts;
};

export const flowDeclared = (
  id: string,
  fromAgentId: string,
  toAgentId: string,
  handoff: HandoffSpec,
  spec: WorkflowSpec = defaultWorkflowSpec,
  policy: ExecutionPolicy = defaultExecutionPolicy,
  goalId?: string,
): WorkflowDeclaration => {
  const base = { id, fromAgentId, toAgentId, goalId, spec, policy, handoff };
  return { ...base, artifacts: artifactsFor(base) };
};

export const flowSpecAdjusted = (
  decl: WorkflowDeclaration,
  spec: Partial<WorkflowSpec>,
): WorkflowDeclaration =>
  flowArtifactsRefreshed({ ...decl, spec: { ...decl.spec, ...spec } });

export const flowPolicyAdjusted = (
  decl: WorkflowDeclaration,
  policy: Partial<ExecutionPolicy>,
): WorkflowDeclaration =>
  flowArtifactsRefreshed({ ...decl, policy: { ...decl.policy, ...policy } });

export const flowArtifactsRefreshed = (decl: WorkflowDeclaration): WorkflowDeclaration =>
  ({ ...decl, artifacts: artifactsFor(decl) });

export const workflowScriptEdited = (decl: WorkflowDeclaration, script: string): WorkflowDeclaration =>
  ({ ...decl, artifacts: { ...decl.artifacts, workflowScript: script } });

export const markdownDocEdited = (decl: WorkflowDeclaration, doc: string): WorkflowDeclaration =>
  ({ ...decl, artifacts: { ...decl.artifacts, markdownDoc: doc } });

export const requiresApproval = (decl: WorkflowDeclaration): boolean =>
  decl.spec.trigger === 'approval_required';

export const isFullContextPass = (decl: WorkflowDeclaration): boolean =>
  decl.spec.context === 'full_mission';
