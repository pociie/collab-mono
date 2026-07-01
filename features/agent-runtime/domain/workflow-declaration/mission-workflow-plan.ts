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
}

export interface GoalSummaryItem {
  readonly goalId: string;
  readonly title: string;
  readonly category: string;
  readonly suggestedAgentKinds: readonly string[];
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
    return new WorkflowPlanGenerationResult(cloneWorkflowPlan({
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
    }));
  }

  snapshot(): WorkflowPlan {
    return cloneWorkflowPlan(this.value);
  }
}

export class WorkflowPlanFallback {
  private constructor(private readonly value: WorkflowPlan) {}

  static from(input: WorkflowPlanFallbackInput): WorkflowPlanFallback {
    return new WorkflowPlanFallback(WorkflowPlanGenerationResult.from({
      missionId: input.missionId,
      generatedAt: input.generatedAt,
      source: 'fallback',
      plan: {
        reasoning: 'LLM 불가, suggestedAgentKinds 기반 자동 배치',
        confidence: 0.5,
        risks: ['LLM 정제 미적용'],
        warnings: [],
        steps: input.goals.map(goal => fallbackStepFor({
          goal,
          entries: input.entries,
        })),
      },
    }).snapshot());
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
${this.input.personalOverrides.map(personalOverrideLine).join('\n')}`;
  }

  user(): string {
    return `# 미션 ID: ${this.input.missionId}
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
   카테고리: ${goal.category}  제안 scope: ${goal.suggestedAgentKinds.join(', ') || '없음'}`;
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
  const roles: readonly WorkAreaRole[] = ['plan', 'design', 'front', 'back', 'data', 'devops', 'review', 'doc'];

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
  };
}

function cloneGenerateWorkflowPlanInput(input: GenerateWorkflowPlanInput): GenerateWorkflowPlanInput {
  return {
    ...input,
    goals: input.goals.map(goal => ({
      ...goal,
      suggestedAgentKinds: [...goal.suggestedAgentKinds],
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
