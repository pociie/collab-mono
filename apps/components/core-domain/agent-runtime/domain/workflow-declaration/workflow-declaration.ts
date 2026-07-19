import type { WorkflowSpec } from './workflow-spec.js';
import type { ExecutionPolicy } from './execution-policy.js';
import type { HandoffSpec } from './handoff-spec.js';
import type { WorkflowArtifacts } from './workflow-artifacts.js';
import { artifactsFor } from './workflow-artifacts.js';
import { defaultWorkflowSpec, WorkflowSpecModel } from './workflow-spec.js';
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

export interface WorkflowDeclarationDraftInput {
  readonly id: string;
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly handoff: HandoffSpec;
  readonly spec?: Partial<WorkflowSpec>;
  readonly policy?: Partial<ExecutionPolicy>;
  readonly goalId?: string;
}

export class WorkflowDeclarationDraft {
  private constructor(private readonly input: WorkflowDeclarationDraftInput) {}

  static from(input: WorkflowDeclarationDraftInput): WorkflowDeclarationDraft {
    return new WorkflowDeclarationDraft({
      ...input,
      handoff: { ...input.handoff },
      spec: input.spec ? { ...input.spec } : undefined,
      policy: input.policy ? { ...input.policy } : undefined,
    });
  }

  declaration(): WorkflowDeclaration {
    return flowDeclared(
      this.input.id,
      this.input.fromAgentId,
      this.input.toAgentId,
      this.handoff(),
      this.spec(),
      this.policy(),
      this.input.goalId,
    );
  }

  private handoff(): HandoffSpec {
    return { ...this.input.handoff };
  }

  private spec(): WorkflowSpec {
    return { ...defaultWorkflowSpec, ...(this.input.spec ?? {}) };
  }

  private policy(): ExecutionPolicy {
    return { ...defaultExecutionPolicy, ...(this.input.policy ?? {}) };
  }
}

export class WorkflowDeclarationPresence {
  private constructor(
    private readonly declarationIdValue: string,
    private readonly declarationValue?: WorkflowDeclaration,
  ) {}

  static from(input: {
    readonly declarationId: string;
    readonly declaration?: WorkflowDeclaration;
  }): WorkflowDeclarationPresence {
    return new WorkflowDeclarationPresence(
      input.declarationId,
      input.declaration ? cloneWorkflowDeclaration(input.declaration) : undefined,
    );
  }

  declaration(): WorkflowDeclaration {
    if (!this.declarationValue) {
      throw new Error(`WorkflowDeclaration not found: ${this.declarationIdValue}`);
    }

    return cloneWorkflowDeclaration(this.declarationValue);
  }
}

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
  WorkflowSpecModel.from(decl.spec).requiresApproval();

export const isFullContextPass = (decl: WorkflowDeclaration): boolean =>
  WorkflowSpecModel.from(decl.spec).isFullContextPass();

const cloneWorkflowDeclaration = (decl: WorkflowDeclaration): WorkflowDeclaration => ({
  ...decl,
  spec: { ...decl.spec },
  policy: { ...decl.policy },
  handoff: { ...decl.handoff },
  artifacts: { ...decl.artifacts },
});
