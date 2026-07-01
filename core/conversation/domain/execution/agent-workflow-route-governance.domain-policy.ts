import type { InstructionIntent } from '../input/instruction-intent.js';
import type { ConversationInstructionRoute } from './instruction-correlation.js';
import type {
  AgentWorkflowActionAuthority,
  GovernedRouteDecision,
  LlmRouteJudgement,
} from './agent-workflow-route-contract.js';

export type RouteGovernanceInput = {
  readonly judgement: LlmRouteJudgement;
  readonly intent: InstructionIntent;
  readonly route: ConversationInstructionRoute;
  readonly hasWorkspacePath: boolean;
  readonly hasWriteAccess: boolean;
};

export function governRouteDecision(input: RouteGovernanceInput): GovernedRouteDecision {
  return RouteGovernance.decide(input);
}

export class RouteGovernance {
  private finalAuthority: AgentWorkflowActionAuthority;
  private allowed = true;
  private blockedReason: string | undefined;
  private readonly adjustments: GovernedRouteDecision['policyAdjustments'][number][] = [];

  private constructor(private readonly input: RouteGovernanceInput) {
    this.finalAuthority = input.judgement.actionAuthority;
  }

  static decide(input: RouteGovernanceInput): GovernedRouteDecision {
    const governance = new RouteGovernance(input);
    for (const protection of [
      new WriteDenial(),
      new WorkspaceWriteAccess(),
      new AgentConfigurationApproval(),
      new HighRiskApproval(),
    ]) {
      protection.apply(governance);
    }
    return governance.toDecision();
  }

  intent(): InstructionIntent {
    return this.input.intent;
  }

  route(): ConversationInstructionRoute {
    return this.input.route;
  }

  judgement(): LlmRouteJudgement {
    return this.input.judgement;
  }

  hasWorkspacePath(): boolean {
    return this.input.hasWorkspacePath;
  }

  hasWriteAccess(): boolean {
    return this.input.hasWriteAccess;
  }

  authority(): AgentWorkflowActionAuthority {
    return this.finalAuthority;
  }

  isWriteAuthority(): boolean {
    return isWriteAuthority(this.finalAuthority);
  }

  changeAuthority(
    ruleId: string,
    to: AgentWorkflowActionAuthority,
    reason: string,
  ): void {
    if (this.finalAuthority === to) return;
    this.adjustments.push({
      ruleId,
      from: this.finalAuthority,
      to,
      reason,
    });
    this.finalAuthority = to;
  }

  block(reason: string): void {
    this.allowed = false;
    this.blockedReason = reason;
  }

  toDecision(): GovernedRouteDecision {
    return {
      judgement: this.input.judgement,
      allowed: this.allowed,
      finalAuthority: this.finalAuthority,
      policyAdjustments: this.adjustments,
      blockedReason: this.blockedReason,
    };
  }
}

interface RouteProtection {
  apply(governance: RouteGovernance): void;
}

export class WriteDenial implements RouteProtection {
  apply(governance: RouteGovernance): void {
    if (governance.intent().writePermission !== 'denied' || !governance.isWriteAuthority()) return;
    governance.changeAuthority(
      'write-denied-cannot-upgrade',
      'plan_only',
      '사용자가 쓰기 금지를 명시했으므로 실행 권한을 계획 전용으로 낮췄습니다.',
    );
  }
}

export class WorkspaceWriteAccess implements RouteProtection {
  apply(governance: RouteGovernance): void {
    if (governance.route() !== 'workspace_edit_plan') return;
    if (!governance.hasWorkspacePath() || !governance.hasWriteAccess()) {
      governance.changeAuthority(
        'workspace-write-requires-access',
        'plan_only',
        '워크스페이스 경로 또는 쓰기 권한이 없어 파일 수정 실행 대신 컨텍스트 요청으로 전환했습니다.',
      );
    }
    if (governance.hasWorkspacePath() && !governance.hasWriteAccess()) {
      governance.block('워크스페이스 쓰기 권한이 없습니다.');
    }
  }
}

export class AgentConfigurationApproval implements RouteProtection {
  apply(governance: RouteGovernance): void {
    if (governance.route() !== 'agent_configuration' || governance.authority() !== 'write_granted') return;
    governance.changeAuthority(
      'agent-config-requires-approval',
      'configuration_after_approval',
      '에이전트 설정 변경은 명시적 승인 후에만 적용합니다.',
    );
  }
}

export class HighRiskApproval implements RouteProtection {
  apply(governance: RouteGovernance): void {
    if (governance.judgement().risk !== 'high' || governance.authority() !== 'write_granted') return;
    governance.changeAuthority(
      'high-risk-requires-human-interrupt',
      'write_after_approval',
      '고위험 변경은 승인 또는 human interrupt를 거칩니다.',
    );
  }
}

function isWriteAuthority(authority: AgentWorkflowActionAuthority): boolean {
  return authority === 'write_after_approval' ||
    authority === 'write_granted' ||
    authority === 'configuration_after_approval';
}
