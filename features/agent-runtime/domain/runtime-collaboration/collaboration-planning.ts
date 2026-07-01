import type {
  AgentCapabilityCoverageReport,
  AgentCapabilityScore,
  DynamicWorkflowRoleNeed,
} from '../confidence/index.js';
import {
  dynamicWorkflowRoleNeedOf,
} from '../confidence/index.js';
import type {
  DynamicWorkflowMaterializationExpectedOutput,
  DynamicWorkflowMaterializationAgentCandidate,
} from '../workflow-declaration/index.js';
import {
  Collaboration,
} from './collaboration.js';
import {
  Participant,
} from './participant.js';
import {
  Rejection,
} from './rejection.js';
import {
  Step,
} from './step.js';
import {
  type CompanionSpawnBudgetDecision,
  type PrimaryAgentCoverageDecision,
  PrimaryCoveragePolicy,
  type RegisteredAgentSelectionDecision,
  RegisteredCoveragePolicy,
  SpawnBudgetPolicy,
} from './collaboration-policies.js';

export interface CollaborationCapabilityCoverage {
  match(input: {
    readonly need: DynamicWorkflowRoleNeed;
    readonly agents: readonly DynamicWorkflowMaterializationAgentCandidate[];
    readonly usedAgentIds?: ReadonlySet<string>;
  }): AgentCapabilityCoverageReport;
}

export interface CollaborationPlanningPolicy {
  readonly primaryCoverageThreshold: number;
  readonly registeredCoverageThreshold: number;
}

export interface CollaborationSpawnBudget {
  readonly limit: number;
  readonly maxCompanionNodes: number;
}

export interface CollaborationPlanningInput {
  readonly collaboration: Collaboration;
  readonly needs: readonly DynamicWorkflowRoleNeed[];
  readonly availableAgents: readonly DynamicWorkflowMaterializationAgentCandidate[];
  readonly primaryAgent?: DynamicWorkflowMaterializationAgentCandidate;
  readonly primaryExpectedOutput: DynamicWorkflowMaterializationExpectedOutput;
  readonly spawnBudget: CollaborationSpawnBudget;
  readonly policy: CollaborationPlanningPolicy;
}

export interface CollaborationPlanning {
  plan(input: CollaborationPlanningInput): void;
}

export class CollaborationPrimaryAgentCoverage {
  private constructor(
    private readonly coverageRatioValue: number,
    private readonly thresholdValue: number,
    private readonly coversNeedValue: boolean,
    private readonly rejectionReasonValue: string | undefined,
  ) {}

  static fromDecision(decision: PrimaryAgentCoverageDecision): CollaborationPrimaryAgentCoverage {
    const snapshot = decision.snapshot();
    return new CollaborationPrimaryAgentCoverage(
      snapshot.coverageRatio,
      snapshot.threshold,
      snapshot.coversNeed,
      snapshot.rejectionReason,
    );
  }

  coversNeed(): boolean {
    return this.coversNeedValue;
  }

  rejectionReason(): string | undefined {
    return this.rejectionReasonValue;
  }

  snapshot(): {
    readonly coverageRatio: number;
    readonly threshold: number;
    readonly coversNeed: boolean;
    readonly rejectionReason?: string;
  } {
    return {
      coverageRatio: this.coverageRatioValue,
      threshold: this.thresholdValue,
      coversNeed: this.coversNeedValue,
      rejectionReason: this.rejectionReasonValue,
    };
  }
}

export class CollaborationRegisteredAgentSelection {
  private constructor(
    private readonly selectedCandidateValue: AgentCapabilityScore | undefined,
    private readonly selectedAgentValue: DynamicWorkflowMaterializationAgentCandidate | undefined,
    private readonly rejectionReasonValue: string | undefined,
  ) {}

  static from(input: {
    readonly decision: RegisteredAgentSelectionDecision<AgentCapabilityScore>;
    readonly agents: readonly DynamicWorkflowMaterializationAgentCandidate[];
  }): CollaborationRegisteredAgentSelection {
    const selectedCandidate = input.decision.selectedCandidate();
    const selectedAgent = selectedCandidate
      ? CollaborationRegisteredAgentSelection.agentForCandidate(selectedCandidate, input.agents)
      : undefined;
    return new CollaborationRegisteredAgentSelection(
      selectedCandidate ? cloneCapabilityScore(selectedCandidate) : undefined,
      selectedAgent,
      input.decision.rejectionReason() ??
        CollaborationRegisteredAgentSelection.missingSelectedAgentReason(selectedCandidate, selectedAgent),
    );
  }

  selected(): boolean {
    return this.selectedCandidateValue !== undefined && this.selectedAgentValue !== undefined;
  }

  selectedCandidate(): AgentCapabilityScore | undefined {
    return this.selectedCandidateValue
      ? cloneCapabilityScore(this.selectedCandidateValue)
      : undefined;
  }

  agent(): DynamicWorkflowMaterializationAgentCandidate | undefined {
    return this.selectedAgentValue
      ? cloneAgentCandidate(this.selectedAgentValue)
      : undefined;
  }

  rejectionReason(): string | undefined {
    return this.selected()
      ? undefined
      : this.rejectionReasonValue;
  }

  private static agentForCandidate(
    candidate: AgentCapabilityScore,
    agents: readonly DynamicWorkflowMaterializationAgentCandidate[],
  ): DynamicWorkflowMaterializationAgentCandidate | undefined {
    const agent = agents.find(item => item.id === candidate.agentId);
    return agent ? cloneAgentCandidate(agent) : undefined;
  }

  private static missingSelectedAgentReason(
    candidate: AgentCapabilityScore | undefined,
    agent: DynamicWorkflowMaterializationAgentCandidate | undefined,
  ): string | undefined {
    if (!candidate || agent) {
      return undefined;
    }

    return `selected registered agent ${candidate.agentId} is not available.`;
  }
}

export class CollaborationCompanionCapacity {
  private constructor(
    private readonly canAcceptCompanionValue: boolean,
    private readonly rejectionReasonValue: string | undefined,
  ) {}

  static fromDecision(decision: CompanionSpawnBudgetDecision): CollaborationCompanionCapacity {
    return new CollaborationCompanionCapacity(
      decision.canAddCompanion(),
      decision.rejectionReason(),
    );
  }

  canAcceptCompanion(): boolean {
    return this.canAcceptCompanionValue;
  }

  rejectionReason(): string | undefined {
    return this.rejectionReasonValue;
  }
}

export class DefaultCollaborationPlanning implements CollaborationPlanning {
  constructor(
    private readonly capabilityCoverage: CollaborationCapabilityCoverage,
    private readonly primaryCoveragePolicy: PrimaryCoveragePolicy,
    private readonly spawnBudgetPolicy: SpawnBudgetPolicy,
    private readonly registeredCoveragePolicy: RegisteredCoveragePolicy,
  ) {}

  plan(input: CollaborationPlanningInput): void {
    this.assignPrimary(input);
    for (const need of input.needs) {
      this.applyNeed({ ...input, need });
    }
  }

  private assignPrimary(input: CollaborationPlanningInput): void {
    if (!input.primaryAgent) return;
    input.collaboration.assignPrimary(
      Participant.registered({
        id: 'participant-primary',
        agentId: input.primaryAgent.id,
        tier: input.primaryAgent.tier ?? 'team',
      }),
      Step.assign({
        id: 'node-primary',
        participantRef: 'participant-primary',
        role: input.primaryAgent.scope?.[0] ?? 'primary',
        purpose: '사용자 요청의 primary execution owner입니다.',
        requiredContextKinds: ['workspace_root', 'agent_instruction'],
        expectedOutput: input.primaryExpectedOutput,
      }),
    );
  }

  private applyNeed(input: CollaborationPlanningInput & {
    readonly need: DynamicWorkflowRoleNeed;
  }): void {
    if (this.primaryCoverageFor(input.need, input.primaryAgent, input.policy).coversNeed()) return;
    const composition = input.collaboration.workflowComposition();
    const spawnBudget = this.spawnBudgetPolicy.decisionFor({
      composition,
      limit: input.spawnBudget.limit,
      maxCompanionNodes: input.spawnBudget.maxCompanionNodes,
    });
    const companionCapacity = CollaborationCompanionCapacity.fromDecision(spawnBudget);
    if (!companionCapacity.canAcceptCompanion()) {
      input.collaboration.rejectOption(Rejection.because({
        role: input.need.role,
        reason: companionCapacity.rejectionReason() ?? this.spawnBudgetPolicy.rejectionReason({
          limit: input.spawnBudget.limit,
        }),
      }));
      return;
    }

    const coverage = this.capabilityCoverage.match({
      need: input.need,
      agents: input.availableAgents,
      usedAgentIds: input.collaboration.agentUsage().usedAgentIds(),
    });
    const selection = this.registeredCoveragePolicy.decisionFor({
      candidates: coverage.candidateScores,
      threshold: input.policy.registeredCoverageThreshold,
    });
    const registeredSelection = CollaborationRegisteredAgentSelection.from({
      decision: selection,
      agents: input.availableAgents,
    });
    const registered = registeredSelection.agent();
    if (registered) {
      this.assignRegistered(input.collaboration, input.need, registered);
      return;
    }
    if (input.need.priority === 'optional') {
      input.collaboration.rejectOption(Rejection.because({
        role: input.need.role,
        reason: `registered agent coverage ${coverage.coverageRatio.toFixed(2)}가 optional role 기준에 부족합니다.`,
      }));
      return;
    }
    this.assignDynamic(input.collaboration, input.need);
  }

  private primaryCoverageFor(
    need: DynamicWorkflowRoleNeed,
    primaryAgent: DynamicWorkflowMaterializationAgentCandidate | undefined,
    policy: CollaborationPlanningPolicy,
  ): CollaborationPrimaryAgentCoverage {
    const primaryCoverage = primaryAgent
      ? this.capabilityCoverage.match({ need, agents: [primaryAgent] }).coverageRatio
      : 0;
    return CollaborationPrimaryAgentCoverage.fromDecision(this.primaryCoveragePolicy.decisionFor({
      coverageRatio: primaryCoverage,
      threshold: policy.primaryCoverageThreshold,
    }));
  }

  private assignRegistered(
    collaboration: Collaboration,
    need: DynamicWorkflowRoleNeed,
    agent: DynamicWorkflowMaterializationAgentCandidate,
  ): void {
    const roleNeed = dynamicWorkflowRoleNeedOf(need);
    const participantRef = `participant-${need.role}-${agent.id}`;
    collaboration.assignRegistered(
      Participant.registered({
        id: participantRef,
        agentId: agent.id,
        tier: agent.tier ?? 'team',
      }),
      Step.assign({
        id: `node-${need.role}`,
        participantRef,
        role: need.role,
        purpose: roleNeed.purposeWithEvidenceReason(),
        requiredContextKinds: need.requiredContextKinds,
        expectedOutput: need.expectedOutput,
      }),
    );
  }

  private assignDynamic(
    collaboration: Collaboration,
    need: DynamicWorkflowRoleNeed,
  ): void {
    const roleNeed = dynamicWorkflowRoleNeedOf(need);
    collaboration.assignDynamic(Step.assign({
      id: `node-dynamic-${need.role}`,
      participantRef: `participant-dynamic-${need.role}`,
      role: need.role,
      purpose: roleNeed.purposeWithEvidenceReason(),
      requiredContextKinds: need.requiredContextKinds,
      expectedOutput: need.expectedOutput,
    }));
  }
}

function cloneAgentCandidate(
  candidate: DynamicWorkflowMaterializationAgentCandidate,
): DynamicWorkflowMaterializationAgentCandidate {
  return {
    ...candidate,
    scope: candidate.scope ? [...candidate.scope] : undefined,
    skills: candidate.skills ? [...candidate.skills] : undefined,
    mcps: candidate.mcps ? [...candidate.mcps] : undefined,
    assistantHooks: candidate.assistantHooks ? [...candidate.assistantHooks] : undefined,
    preferredRoutes: candidate.preferredRoutes ? [...candidate.preferredRoutes] : undefined,
    outputKinds: candidate.outputKinds ? [...candidate.outputKinds] : undefined,
  };
}

function cloneCapabilityScore(score: AgentCapabilityScore): AgentCapabilityScore {
  return {
    ...score,
    matchedCapabilities: [...score.matchedCapabilities],
    matchedOutputKinds: [...score.matchedOutputKinds],
    matchedContextKinds: [...score.matchedContextKinds],
    reasons: [...score.reasons],
  };
}
