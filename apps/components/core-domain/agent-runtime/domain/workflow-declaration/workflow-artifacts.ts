import type { WorkflowSpec } from './workflow-spec.js';
import type { ExecutionPolicy } from './execution-policy.js';
import type { HandoffSpec } from './handoff-spec.js';

export type WorkflowArtifacts = {
  readonly workflowScript: string;
  readonly markdownDoc: string;
};

type ArtifactInput = {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  spec: WorkflowSpec;
  policy: ExecutionPolicy;
  handoff: HandoffSpec;
};

export const artifactsFor = (decl: ArtifactInput): WorkflowArtifacts => {
  const workflowScript = [
    `workflow "${decl.id}" {`,
    `  from "${decl.fromAgentId}"`,
    `  to   "${decl.toAgentId}"`,
    ``,
    `  trigger    ${decl.spec.trigger}`,
    `  context    ${decl.spec.context}`,
    `  auto_route ${decl.spec.autoRoute}`,
    ``,
    `  execution_policy {`,
    `    max_session_wait "${decl.policy.maxSessionWait}"`,
    `    max_coordination ${decl.policy.maxCoordination}`,
    `  }`,
    `}`,
  ].join('\n');

  const markdownDoc = [
    `# ${decl.fromAgentId} -> ${decl.toAgentId}`,
    ``,
    `## Trigger`,
    `${decl.handoff.trigger}`,
    ``,
    `## Handoff Content`,
    `${decl.handoff.content}`,
    ``,
    `## Review Gate`,
    `${decl.handoff.reviewGate}`,
    ``,
    `## Conflict Rule`,
    `${decl.handoff.conflictRule}`,
    ``,
    `## Limits`,
    `- 트리거 조건: ${decl.spec.trigger}`,
    `- 컨텍스트 범위: ${decl.spec.context}`,
    `- 세션 대기 시간: ${decl.policy.maxSessionWait}`,
    `- 최대 조정 횟수: ${decl.policy.maxCoordination}`,
    ``,
    `## Auto Route`,
    `${decl.spec.autoRoute ? 'enabled' : 'manual'}`,
  ].join('\n');

  return { workflowScript, markdownDoc };
};
