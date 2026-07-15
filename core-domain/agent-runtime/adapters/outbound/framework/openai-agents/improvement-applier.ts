import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { ImprovementProposal } from '../../../../domain/quality/improvement-proposal.js';
import type { WorkflowDeclaration } from '../../../../domain/workflow-declaration/workflow-declaration.js';

export type ImprovementDelta =
  | { kind: 'declaration'; declarationId: string; patch: Partial<Pick<WorkflowDeclaration, 'spec' | 'policy'>> }
  | { kind: 'agent';       agentId: string;       instructionAppendix: string }
  | { kind: 'gate';        agentId: string;       gateId: string };

// ImprovementProposal.target → 어떤 AR을 어떻게 바꿔야 하는지의 패치 반환
// ApplyImprovement use case가 이 delta를 각 Repository에 적용한다
export const computeImprovementDelta = (
  proposal: ImprovementProposal,
  declarations: WorkflowDeclaration[],
  agents: AgentDefinition[],
): ImprovementDelta | null => {
  const { target } = proposal;

  switch (target.kind) {
    case 'workflow_spec': {
      const decl = declarations.find(d => d.id === target.declarationId);
      if (!decl) return null;
      return {
        kind: 'declaration',
        declarationId: target.declarationId,
        patch: { spec: { ...decl.spec, [target.field]: target.suggested } },
      };
    }

    case 'execution_policy': {
      const decl = declarations.find(d => d.id === target.declarationId);
      if (!decl) return null;
      return {
        kind: 'declaration',
        declarationId: target.declarationId,
        patch: { policy: { ...decl.policy, [target.field]: target.suggested } },
      };
    }

    case 'agent_instruction': {
      const agent = agents.find(a => a.id === target.agentId);
      if (!agent) return null;
      return {
        kind: 'agent',
        agentId: target.agentId,
        instructionAppendix: target.appendix,
      };
    }

    case 'quality_gate': {
      return {
        kind: 'gate',
        agentId: target.agentId,
        gateId: target.gate.id,
      };
    }

    case 'route_governance_policy':
    case 'validation_depth':
    case 'loop_skill_package':
    case 'observation_schema':
      return null;
  }
};
