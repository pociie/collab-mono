export type WorkAreaRole =
  | 'plan'
  | 'design'
  | 'front'
  | 'back'
  | 'data'
  | 'devops'
  | 'review'
  | 'doc';

export type WorkflowPlanTrigger = 'always' | 'upstream_complete' | 'approval_required';
export type WorkflowPlanGate = 'auto' | 'confirm';
export type WorkflowPatternId =
  | 'pipeline'
  | 'fan_out_fan_in'
  | 'expert_pool'
  | 'generator_validator'
  | 'supervisor'
  | 'hierarchical_delegation';
export type WorkflowTopologyRequirement = 'architecture_only' | 'architecture_and_swarm';
export type WorkflowTopologyPatternBinding = 'primary' | 'nested';
export type WorkflowSwarmSelectionMode = 'static' | 'bounded_dynamic';
export type WorkflowSwarmScheduling = 'dependency_ordered' | 'bounded_parallel';
export type WorkflowCoordinationPatternId =
  | 'ordered_handoff'
  | 'independent_fan_in'
  | 'capability_route_selection'
  | 'bounded_revision'
  | 'adaptive_supervision'
  | 'hierarchical_synthesis';
export type WorkflowAgentArchitectureRelationKind =
  | 'handoff'
  | 'advice'
  | 'validation'
  | 'dispatch'
  | 'delegation';

export interface WorkflowAgentArchitectureRelation {
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly kind: WorkflowAgentArchitectureRelationKind;
}

export interface WorkflowPatternDecision {
  readonly workflowPattern: WorkflowPatternId;
  readonly coordinationPolicyRef: string;
  readonly topologyRequirement: WorkflowTopologyRequirement;
  readonly aggregationOwnerAgentId?: string;
  readonly rationale: string;
  readonly activationEvidence: readonly string[];
  readonly rejectedPatternIds: readonly WorkflowPatternId[];
}

export interface WorkflowAgentArchitectureCandidate {
  readonly candidateId: string;
  readonly kind: 'run_private_candidate';
  readonly patternBinding: WorkflowTopologyPatternBinding;
  readonly aggregationOwnerAgentId: string;
  readonly roleIds: readonly string[];
  readonly agentIds: readonly string[];
  readonly relations: readonly WorkflowAgentArchitectureRelation[];
  readonly rationale: string;
}

export interface WorkflowAgentSwarmCandidate {
  readonly candidateId: string;
  readonly kind: 'run_private_candidate';
  readonly selectionMode: WorkflowSwarmSelectionMode;
  readonly coordinationPattern: WorkflowCoordinationPatternId;
  readonly scheduling: WorkflowSwarmScheduling;
  readonly maximumConcurrency: number;
  readonly decisionOwnerAgentId: string;
  readonly memberAgentIds: readonly string[];
  readonly rationale: string;
}

export interface WorkflowDynamicAgentBlueprint {
  readonly agentId: string;
  readonly role: WorkAreaRole;
  readonly goalIds: readonly string[];
  readonly responsibility: string;
  readonly expectedContribution: string;
  readonly validationResponsibility: string;
  readonly dependsOnAgentIds: readonly string[];
}

/**
 * AI-authored, run-private topology material. It is a report-only candidate and
 * does not activate an Agent Architecture or Agent Swarm by itself.
 */
export interface WorkflowAgentTopologyProposal {
  readonly architectureCandidate: WorkflowAgentArchitectureCandidate;
  readonly swarmCandidate: WorkflowAgentSwarmCandidate | null;
  readonly dynamicAgentBlueprints: readonly WorkflowDynamicAgentBlueprint[];
}

export interface WorkflowPlanStep {
  readonly goalId: string;
  readonly agentId: string;
  readonly agentRole: WorkAreaRole;
  readonly parallelWith: readonly string[];
  readonly trigger: WorkflowPlanTrigger;
  readonly decisionGate: WorkflowPlanGate;
  readonly harnessFlowId?: string;
  readonly reasoning: string;
}

export interface WorkflowWarning {
  readonly kind: 'scope_gap' | 'no_harness_flow' | 'low_confidence' | 'cycle_detected';
  readonly message: string;
  readonly goalId?: string;
}

export interface WorkflowPlan {
  readonly missionId: string;
  readonly generatedAt: string;
  readonly source: 'llm' | 'fallback' | 'manual';
  readonly reasoning: string;
  readonly steps: readonly WorkflowPlanStep[];
  readonly confidence: number;
  readonly risks: readonly string[];
  readonly warnings: readonly WorkflowWarning[];
  readonly workflowPatternDecision?: WorkflowPatternDecision;
  readonly agentTopologyProposal?: WorkflowAgentTopologyProposal;
}

export interface GoalSummaryItem {
  readonly goalId: string;
  readonly title: string;
  readonly category: string;
  readonly suggestedAgentKinds: readonly string[];
  readonly purpose?: string;
  readonly deliverable?: string;
  readonly dependencies?: string;
  readonly completionCriteria?: string;
  readonly validation?: string;
  readonly stopConditions?: string;
  readonly dependsOn?: readonly string[];
  readonly effectClaims?: readonly {
    readonly resource: string;
    readonly mode: 'read' | 'write' | 'exclusive';
  }[];
}

export interface MissionSummaryItem {
  readonly title: string;
  readonly purpose?: string;
  readonly deliverable?: string;
  readonly dependencies?: string;
  readonly completionCriteria?: string;
  readonly validation?: string;
  readonly stopConditions?: string;
}

export interface HarnessFlowItem {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly trigger: string;
  readonly reviewGate: string;
  readonly limits: {
    readonly maxCoordination: number;
  };
}

export interface HarnessContextItem {
  readonly harnessFlows: readonly HarnessFlowItem[];
  readonly harnessSettings: Readonly<Record<string, string>>;
}

export interface AgentEntryItem {
  readonly agent: {
    readonly id: string;
    readonly scope: readonly string[];
    readonly instructions?: string;
    readonly skills?: readonly string[];
  };
  readonly policy: {
    readonly requiresApproval: boolean;
    readonly allowModelOverride: boolean;
    readonly allowInstructionAppend: boolean;
    readonly preferredModel: string;
    readonly preferredProvider?: string;
  };
}

export interface PersonalOverrideItem {
  readonly agentRole: WorkAreaRole;
  readonly preferredModel?: string;
}

export interface GenerateWorkflowPlanInput {
  readonly missionId: string;
  readonly mission?: MissionSummaryItem;
  readonly goals: readonly GoalSummaryItem[];
  readonly teamAgentEntries: readonly AgentEntryItem[];
  readonly harnessContext: HarnessContextItem;
  readonly personalOverrides: readonly PersonalOverrideItem[];
  readonly model?: string;
  readonly provider?: string;
}

export type GeneratedWorkflowPlanBody = Omit<WorkflowPlan, 'missionId' | 'generatedAt' | 'source'>;

export interface WorkflowPlanFallbackInput {
  readonly missionId: string;
  readonly generatedAt: string;
  readonly goals: readonly GoalSummaryItem[];
  readonly entries: readonly AgentEntryItem[];
}

export interface WorkflowPlanGenerationResultInput {
  readonly missionId: string;
  readonly generatedAt: string;
  readonly source: WorkflowPlan['source'];
  readonly plan: GeneratedWorkflowPlanBody;
}

export interface WorkflowPlanGenerationAttempt {
  readonly number: number;
  readonly delayMs: number;
}

export interface WorkflowPlanGenerationRetryDelaySelection<T> {
  immediate(): T;
  delayed(delayMs: number): T;
}

export class WorkflowPlanGenerationRetryDelay {
  private constructor(private readonly delayMsValue: number) {}

  static fromAttempt(attempt: WorkflowPlanGenerationAttempt): WorkflowPlanGenerationRetryDelay {
    return new WorkflowPlanGenerationRetryDelay(Math.max(0, attempt.delayMs));
  }

  select<T>(selection: WorkflowPlanGenerationRetryDelaySelection<T>): T {
    if (this.delayMsValue <= 0) {
      return selection.immediate();
    }

    return selection.delayed(this.delayMsValue);
  }

  delayMs(): number {
    return this.delayMsValue;
  }
}

export class WorkflowPlanGenerationRetrySchedule {
  private constructor(private readonly attemptsValue: readonly WorkflowPlanGenerationAttempt[]) {}

  static defaults(): WorkflowPlanGenerationRetrySchedule {
    return WorkflowPlanGenerationRetrySchedule.fromDelays([0, 1000, 2000]);
  }

  static fromDelays(delaysMs: readonly number[]): WorkflowPlanGenerationRetrySchedule {
    return new WorkflowPlanGenerationRetrySchedule(
      delaysMs.map((delayMs, index) => ({
        number: index + 1,
        delayMs: Math.max(0, delayMs),
      })),
    );
  }

  attempts(): readonly WorkflowPlanGenerationAttempt[] {
    return this.attemptsValue.map(attempt => ({ ...attempt }));
  }

  maxAttempts(): number {
    return this.attemptsValue.length;
  }
}

export class WorkflowPlanGenerationResult {
  private constructor(private readonly value: WorkflowPlan) {}

  static from(input: WorkflowPlanGenerationResultInput): WorkflowPlanGenerationResult {
    return new WorkflowPlanGenerationResult(
      cloneWorkflowPlan({
        missionId: input.missionId,
        generatedAt: input.generatedAt,
        source: input.source,
        reasoning: input.plan.reasoning,
        steps: input.plan.steps.map(step => ({
          ...step,
          parallelWith: [...step.parallelWith],
        })),
        confidence: input.plan.confidence,
        risks: [...input.plan.risks],
        warnings: input.plan.warnings.map(warning => ({ ...warning })),
        ...(input.plan.workflowPatternDecision
          ? {
              workflowPatternDecision: cloneWorkflowPatternDecision(
                input.plan.workflowPatternDecision,
              ),
            }
          : {}),
        ...(input.plan.agentTopologyProposal
          ? {
              agentTopologyProposal: cloneWorkflowAgentTopologyProposal(
                input.plan.agentTopologyProposal,
              ),
            }
          : {}),
      }),
    );
  }

  snapshot(): WorkflowPlan {
    return cloneWorkflowPlan(this.value);
  }
}

export class WorkflowPlanFallback {
  private constructor(private readonly value: WorkflowPlan) {}

  static from(input: WorkflowPlanFallbackInput): WorkflowPlanFallback {
    return new WorkflowPlanFallback(
      WorkflowPlanGenerationResult.from({
        missionId: input.missionId,
        generatedAt: input.generatedAt,
        source: 'fallback',
        plan: {
          reasoning: 'LLM 불가, suggestedAgentKinds 기반 자동 배치',
          confidence: 0.5,
          risks: ['LLM 정제 미적용'],
          warnings: [],
          workflowPatternDecision: {
            workflowPattern: 'pipeline',
            coordinationPolicyRef:
              'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json',
            topologyRequirement: 'architecture_only',
            aggregationOwnerAgentId: 'mission-orchestrator',
            rationale:
              'suggestedAgentKinds 폴백은 Goal 순서를 보존하는 가장 단순한 ordered handoff 후보를 사용합니다.',
            activationEvidence: ['ordered_dependency', 'single_aggregation_owner'],
            rejectedPatternIds: [],
          },
          agentTopologyProposal: fallbackTopologyProposal(input),
          steps: input.goals.map(goal =>
            fallbackStepFor({
              goal,
              entries: input.entries,
            }),
          ),
        },
      }).snapshot(),
    );
  }

  snapshot(): WorkflowPlan {
    return cloneWorkflowPlan(this.value);
  }
}

export interface WorkflowPlannerPromptSnapshot {
  readonly system: string;
  readonly user: string;
}

export class WorkflowPlannerPrompt {
  private constructor(private readonly input: GenerateWorkflowPlanInput) {}

  static from(input: GenerateWorkflowPlanInput): WorkflowPlannerPrompt {
    return new WorkflowPlannerPrompt(cloneGenerateWorkflowPlanInput(input));
  }

  system(): string {
    return `당신은 AI 에이전트 워크플로 설계자입니다.
주어진 에이전트 설정과 Goal 목록을 분석해 최적의 실행 계획을 JSON으로 반환하세요.

# 사용 가능한 에이전트
${this.input.teamAgentEntries.map(agentEntryLine).join('\n')}

# 등록된 Harness Flow
${this.input.harnessContext.harnessFlows.map(harnessFlowLine).join('\n')}

# 실행 환경 제약
- AI 자동 판단 임계값: ${this.harnessSetting('judge.결정 자동화', '확신도 ≥ 85%')}
- 런타임: ${this.harnessSetting('code.언어 / 런타임', 'TypeScript 5.x · Node 20')}

# 개인 선호
${this.input.personalOverrides.map(personalOverrideLine).join('\n')}

# Loop Architecture planning context
다음 Loop Architecture 소유 지침의 의미를 함께 적용하세요.
- domain/work pattern: artifacts/loop-architecture/components/work-pattern-context-resolution/component.json
- plan admission: artifacts/loop-architecture/components/execution-plan-admission/component.json
- Workflow pattern: artifacts/loop-architecture/components/agentic-architecture/component.json
- topology selection: artifacts/loop-architecture/components/agent-execution-topology-selection/component.json
- coordination: artifacts/loop-architecture/components/agent-architecture-coordination/component.json
- responsibility boundary: artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md

도메인 이해에서는 미션·Goal의 목적, 결과물, 의존성, effect, 완료 기준, 검증, 중단 조건과
알려지지 않은 사실·충돌을 보존하세요. 도메인 관심사와 competency question, material
contribution, 책임 역할, 런타임 Agent 수는 서로 다른 축입니다. 역할명이나 도메인 수만으로
전문성, 책임 분할 또는 topology를 추정하지 말고, 필요한 질문을 기여물·역량 근거·출력
계약·독립 검증·aggregation에 연결하세요.

작업 계획은 objective → bounded contribution → dependency → output/evidence → validator →
aggregation → stop/settlement 순서를 명시하되, 이 응답은 plan admission이나 실행 권한이 아닌
report-only 후보입니다. 누락·충돌·검증 불가 사실을 숨기지 말고 warnings/risks에 남기며,
무한 retry·암묵적 승인·완료 주장을 만들지 마세요.

다중 Agent 구성은 서로 다른 material contribution, 독립성, 격리, latency 또는 검증된
capability 가치가 있을 때만 사용하고, 가장 단순한 충분 구조와 명시적 fan-in owner를
선택하세요. Workflow는 제어 흐름, Agent Architecture는 정적 책임 관계, Agent Swarm은
필요한 경우의 유한 런타임 협의 정책입니다. 선택은 operation이 아니며 Agent 수, Goal 수,
role 이름 또는 descriptor 존재만으로 Swarm을 만들지 마세요. validator 독립성, 유한한
coordination/revision/concurrency, attributable output, aggregation과 stop 조건을 보존하세요.

# Loop Architecture Workflow pattern
- pipeline: 순서가 있는 단일 소유 handoff chain
- fan_out_fan_in: 독립 기여를 병렬 수집한 뒤 한 owner가 무손실 수렴
- expert_pool: 검증된 전문 역량의 자문을 한 decision owner가 수렴
- generator_validator: 작성자와 독립 validator를 분리하고 유한 revision 수행
- supervisor: 한 supervisor가 경계가 있는 동적 member set을 라우팅
- hierarchical_delegation: 선언된 다단계 ownership을 하향 위임하고 상향 수렴

패턴은 Goal 수나 worker 수만으로 고르지 마세요. 선택한 패턴의 activation evidence와
다른 패턴을 기각한 근거를 workflowPatternDecision에 기록하고, 가장 단순한 적격 패턴을
선택하세요. aggregationOwnerAgentId는 mission-orchestrator로 명시하세요. Goal dependency,
독립 validator, effect claim 충돌, aggregation owner를 서로 대조하고, 동적 membership 또는
다단계 contribution이 실제로 필요할 때만 topologyRequirement를
architecture_and_swarm으로 지정하세요. 각 step은 한 Goal과 한 Agent 역할을 결합하고,
parallelWith에는 상호 독립이며 effect가 충돌하지 않는 Goal만 기록하세요. 기존 Agent를
사용할 때는 제공된 ID를 그대로 쓰세요. 기존 Team Agent 중 Goal의 suggested scope를
충족하는 Agent가 없을 때만 run-private dynamic Agent를 제안할 수 있습니다. 이 경우
agentId는 정확히 mission-<role>-<goalId> 형식이어야 하고, <role>은 해당 Goal의
suggested scope 중 하나이며 <goalId>는 그 step의 goalId와 정확히 같아야 합니다. 한 동적
Agent를 다른 Goal이나 허용되지 않은 role로 확장하지 마세요.

# Agent Architecture / Agent Swarm 제안
workflowPatternDecision과 agentTopologyProposal은 서로 다른 결정입니다.
- architectureCandidate는 정적 역할·관계 후보입니다. kind는 run_private_candidate,
  candidateId는 mission-architecture:<missionId>, patternBinding은 primary로 지정하세요.
  agentIds에는 mission-orchestrator와 모든 step의 고유 agentId를, roleIds에는
  mission-orchestrator와 모든 step의 고유 agentRole을 정확히 한 번씩 기록하세요. relations는
  이 Agent 사이의 실제 방향 관계를 handoff, advice, validation, dispatch, delegation 중 하나로
  표현하고 모든 member Agent를 적어도 한 관계에 포함하세요.
- topologyRequirement가 architecture_only이면 swarmCandidate는 반드시 null입니다.
- architecture_and_swarm이면 swarmCandidate를 작성하세요. candidateId는
  mission-swarm:<missionId>, decisionOwnerAgentId는 mission-orchestrator이며 memberAgentIds는
  step의 고유 agentId와 정확히 일치해야 합니다. supervisor는 bounded_dynamic /
  adaptive_supervision, hierarchical_delegation은 static / hierarchical_synthesis를 사용하세요.
  maximumConcurrency는 1 이상이고 min(4, 고유 memberAgentIds 수) 이하여야 하며 scheduling은
  bounded_parallel로 지정하세요.
- dynamicAgentBlueprints는 기존 Team Agent에 없는 step agent만 포함합니다. 각 blueprint는
  한 Goal만 소유하고 step의 agentId·role과 일치해야 하며 dependsOnAgentIds에는 그 Goal의
  명시 의존 Goal을 맡은 Agent만 기록하세요.

이 제안은 report-only run-private 후보이며 실행, 권한, 승인 또는 settlement를 주장하지
않습니다. Workflow pattern, Agent Architecture, Agent Swarm을 하나의 이름으로 합치지 마세요.`;
  }

  user(): string {
    return `# 미션
- ID: ${this.input.missionId}
- 제목: ${this.input.mission?.title ?? '미지정'}
- 목적: ${this.input.mission?.purpose ?? '미지정'}
- 결과물: ${this.input.mission?.deliverable ?? '미지정'}
- 의존성: ${this.input.mission?.dependencies ?? '미지정'}
- 완료 기준: ${this.input.mission?.completionCriteria ?? '미지정'}
- 검증: ${this.input.mission?.validation ?? '미지정'}
- 중단 조건: ${this.input.mission?.stopConditions ?? '미지정'}

# Goals
${this.input.goals.map(goalLine).join('\n')}`;
  }

  snapshot(): WorkflowPlannerPromptSnapshot {
    return {
      system: this.system(),
      user: this.user(),
    };
  }

  private harnessSetting(key: string, fallback: string): string {
    return this.input.harnessContext.harnessSettings[key] ?? fallback;
  }
}

function agentEntryLine(entry: AgentEntryItem): string {
  return `- ID: ${entry.agent.id}  scope: [${entry.agent.scope.join(', ')}]
  지침: ${entry.agent.instructions?.slice(0, 120) ?? '없음'}
  정책: requiresApproval=${entry.policy.requiresApproval}, allowModelOverride=${entry.policy.allowModelOverride}
  모델: ${entry.policy.preferredModel}  provider: ${entry.policy.preferredProvider ?? '팀 기본값'}`;
}

function harnessFlowLine(flow: HarnessFlowItem): string {
  return `- ID: ${flow.id}  ${flow.from} → ${flow.to}
  트리거: ${flow.trigger}  게이트: ${flow.reviewGate}  최대 조정: ${flow.limits.maxCoordination}`;
}

function personalOverrideLine(override: PersonalOverrideItem): string {
  return `- ${override.agentRole}: 모델 = ${override.preferredModel ?? '팀 기본값'}`;
}

function goalLine(goal: GoalSummaryItem, index: number): string {
  return `${index + 1}. [${goal.goalId}] ${goal.title}
   카테고리: ${goal.category}  제안 scope: ${goal.suggestedAgentKinds.join(', ') || '없음'}
   목적: ${goal.purpose ?? '미지정'}
   결과물: ${goal.deliverable ?? '미지정'}
   의존성 설명: ${goal.dependencies ?? '미지정'}
   완료 기준: ${goal.completionCriteria ?? '미지정'}
   검증: ${goal.validation ?? '미지정'}
   중단 조건: ${goal.stopConditions ?? '미지정'}
   명시 의존성: ${goal.dependsOn?.join(', ') || '없음'}
   effect claims: ${goal.effectClaims?.map(claim => `${claim.resource}:${claim.mode}`).join(', ') || '없음'}`;
}

function fallbackStepFor(input: {
  readonly goal: GoalSummaryItem;
  readonly entries: readonly AgentEntryItem[];
}): WorkflowPlanStep {
  const role = workAreaRoleFor(input.goal.suggestedAgentKinds[0]) ?? 'plan';
  const entry = input.entries.find(candidate => candidate.agent.scope.includes(role));

  return {
    goalId: input.goal.goalId,
    agentId: entry?.agent.id ?? `${role}-agent`,
    agentRole: role,
    parallelWith: [],
    trigger: entry?.policy.requiresApproval ? 'approval_required' : 'upstream_complete',
    decisionGate: entry?.policy.requiresApproval ? 'confirm' : 'auto',
    reasoning: 'suggestedAgentKinds 기반 폴백',
  };
}

function workAreaRoleFor(kind: string | undefined): WorkAreaRole | undefined {
  const roles: readonly WorkAreaRole[] = [
    'plan',
    'design',
    'front',
    'back',
    'data',
    'devops',
    'review',
    'doc',
  ];

  if (roles.includes(kind as WorkAreaRole)) {
    return kind as WorkAreaRole;
  }

  return undefined;
}

function cloneWorkflowPlan(plan: WorkflowPlan): WorkflowPlan {
  return {
    ...plan,
    steps: plan.steps.map(step => ({
      ...step,
      parallelWith: [...step.parallelWith],
    })),
    risks: [...plan.risks],
    warnings: plan.warnings.map(warning => ({ ...warning })),
    ...(plan.workflowPatternDecision
      ? { workflowPatternDecision: cloneWorkflowPatternDecision(plan.workflowPatternDecision) }
      : {}),
    ...(plan.agentTopologyProposal
      ? { agentTopologyProposal: cloneWorkflowAgentTopologyProposal(plan.agentTopologyProposal) }
      : {}),
  };
}

function cloneWorkflowPatternDecision(decision: WorkflowPatternDecision): WorkflowPatternDecision {
  return {
    ...decision,
    activationEvidence: [...decision.activationEvidence],
    rejectedPatternIds: [...decision.rejectedPatternIds],
  };
}

function cloneWorkflowAgentTopologyProposal(
  proposal: WorkflowAgentTopologyProposal,
): WorkflowAgentTopologyProposal {
  return {
    architectureCandidate: {
      ...proposal.architectureCandidate,
      roleIds: [...proposal.architectureCandidate.roleIds],
      agentIds: [...proposal.architectureCandidate.agentIds],
      relations: proposal.architectureCandidate.relations.map(relation => ({ ...relation })),
    },
    swarmCandidate: proposal.swarmCandidate
      ? {
          ...proposal.swarmCandidate,
          memberAgentIds: [...proposal.swarmCandidate.memberAgentIds],
        }
      : null,
    dynamicAgentBlueprints: proposal.dynamicAgentBlueprints.map(blueprint => ({
      ...blueprint,
      goalIds: [...blueprint.goalIds],
      dependsOnAgentIds: [...blueprint.dependsOnAgentIds],
    })),
  };
}

function fallbackTopologyProposal(input: WorkflowPlanFallbackInput): WorkflowAgentTopologyProposal {
  const steps = input.goals.map(goal => fallbackStepFor({ goal, entries: input.entries }));
  return {
    architectureCandidate: {
      candidateId: `mission-architecture:${input.missionId}`,
      kind: 'run_private_candidate',
      patternBinding: 'primary',
      aggregationOwnerAgentId: 'mission-orchestrator',
      roleIds: ['mission-orchestrator', ...new Set(steps.map(step => step.agentRole))],
      agentIds: ['mission-orchestrator', ...new Set(steps.map(step => step.agentId))],
      relations: fallbackArchitectureRelations(steps),
      rationale: 'Goal 순서와 기존 Team Agent 배치를 보존한 report-only 폴백 후보입니다.',
    },
    swarmCandidate: null,
    dynamicAgentBlueprints: [],
  };
}

function fallbackArchitectureRelations(
  steps: readonly WorkflowPlanStep[],
): readonly WorkflowAgentArchitectureRelation[] {
  const agentIds = [...new Set(steps.map(step => step.agentId))];
  if (agentIds.length === 0) return [];
  return [
    ...agentIds.slice(1).map((agentId, index) => ({
      fromAgentId: agentIds[index]!,
      toAgentId: agentId,
      kind: 'handoff' as const,
    })),
    {
      fromAgentId: agentIds[agentIds.length - 1]!,
      toAgentId: 'mission-orchestrator',
      kind: 'handoff' as const,
    },
  ];
}

function cloneGenerateWorkflowPlanInput(
  input: GenerateWorkflowPlanInput,
): GenerateWorkflowPlanInput {
  return {
    ...input,
    mission: input.mission ? { ...input.mission } : undefined,
    goals: input.goals.map(goal => ({
      ...goal,
      suggestedAgentKinds: [...goal.suggestedAgentKinds],
      dependsOn: goal.dependsOn ? [...goal.dependsOn] : undefined,
      effectClaims: goal.effectClaims?.map(claim => ({ ...claim })),
    })),
    teamAgentEntries: input.teamAgentEntries.map(entry => ({
      agent: {
        ...entry.agent,
        scope: [...entry.agent.scope],
        skills: entry.agent.skills ? [...entry.agent.skills] : undefined,
      },
      policy: { ...entry.policy },
    })),
    harnessContext: {
      harnessFlows: input.harnessContext.harnessFlows.map(flow => ({
        ...flow,
        limits: { ...flow.limits },
      })),
      harnessSettings: { ...input.harnessContext.harnessSettings },
    },
    personalOverrides: input.personalOverrides.map(override => ({ ...override })),
  };
}
