import { describe, expect, it } from 'vitest';
import {
  WorkflowPlanFallback,
  WorkflowPlanGenerationResult,
  WorkflowPlanGenerationRetryDelay,
  WorkflowPlanGenerationRetrySchedule,
  WorkflowPlannerPrompt,
  type GenerateWorkflowPlanInput,
  type GeneratedWorkflowPlanBody,
  type WorkflowPlan,
} from './index.js';

type MutableGenerateWorkflowPlanInput = {
  missionId: string;
  mission?: {
    title: string;
    purpose?: string;
    deliverable?: string;
    dependencies?: string;
    completionCriteria?: string;
    validation?: string;
    stopConditions?: string;
  };
  goals: Array<{
    goalId: string;
    title: string;
    category: string;
    suggestedAgentKinds: string[];
  }>;
  teamAgentEntries: Array<{
    agent: {
      id: string;
      scope: string[];
      instructions?: string;
      skills?: string[];
    };
    policy: {
      requiresApproval: boolean;
      allowModelOverride: boolean;
      allowInstructionAppend: boolean;
      preferredModel: string;
      preferredProvider?: string;
    };
  }>;
  harnessContext: {
    harnessFlows: Array<{
      id: string;
      from: string;
      to: string;
      trigger: string;
      reviewGate: string;
      limits: {
        maxCoordination: number;
      };
    }>;
    harnessSettings: Record<string, string>;
  };
  personalOverrides: Array<{
    agentRole: GenerateWorkflowPlanInput['personalOverrides'][number]['agentRole'];
    preferredModel?: string;
  }>;
  model?: string;
  provider?: string;
};

function input(): GenerateWorkflowPlanInput {
  return {
    missionId: 'mission-1',
    mission: {
      title: 'Refactor workspace runtime',
      purpose: 'Keep execution reliable.',
      deliverable: 'Validated runtime',
      dependencies: 'The domain contract precedes runtime changes.',
      completionCriteria: 'All accepted goals settle.',
      validation: 'Typecheck and focused tests',
      stopConditions: 'Stop on missing authority.',
    },
    goals: [
      {
        goalId: 'goal-1',
        title: 'Workspace runtime refactor',
        category: 'engineering',
        suggestedAgentKinds: ['back', 'review'],
      },
    ],
    teamAgentEntries: [
      {
        agent: {
          id: 'agent-backend',
          scope: ['back', 'runtime'],
          instructions: 'Keep domain rich and application thin.'.repeat(10),
          skills: ['refactoring'],
        },
        policy: {
          requiresApproval: true,
          allowModelOverride: false,
          allowInstructionAppend: true,
          preferredModel: 'gpt-test',
          preferredProvider: 'openai',
        },
      },
    ],
    harnessContext: {
      harnessFlows: [
        {
          id: 'flow-review',
          from: 'planner',
          to: 'reviewer',
          trigger: 'approval_required',
          reviewGate: 'confirm',
          limits: {
            maxCoordination: 2,
          },
        },
      ],
      harnessSettings: {
        'judge.결정 자동화': '확신도 >= 90%',
        'code.언어 / 런타임': 'TypeScript 5.x · Node 22',
      },
    },
    personalOverrides: [
      {
        agentRole: 'review',
        preferredModel: 'gpt-review',
      },
    ],
  };
}

describe('WorkflowPlannerPrompt', () => {
  it('renders workflow planning prompt material from mission planning input', () => {
    const prompt = WorkflowPlannerPrompt.from(input()).snapshot();

    expect(prompt.system).toContain('AI 에이전트 워크플로 설계자');
    expect(prompt.system).toContain('- ID: agent-backend  scope: [back, runtime]');
    expect(prompt.system).toContain('정책: requiresApproval=true, allowModelOverride=false');
    expect(prompt.system).toContain('모델: gpt-test  provider: openai');
    expect(prompt.system).toContain('- ID: flow-review  planner → reviewer');
    expect(prompt.system).toContain('- AI 자동 판단 임계값: 확신도 >= 90%');
    expect(prompt.system).toContain('- 런타임: TypeScript 5.x · Node 22');
    expect(prompt.system).toContain('- review: 모델 = gpt-review');
    expect(prompt.system).toContain('# Loop Architecture planning context');
    expect(prompt.system).toContain(
      'artifacts/loop-architecture/components/work-pattern-context-resolution/component.json',
    );
    expect(prompt.system).toContain(
      'artifacts/loop-architecture/components/execution-plan-admission/component.json',
    );
    expect(prompt.system).toContain('도메인 관심사와 competency question');
    expect(prompt.system).toContain('Workflow는 제어 흐름, Agent Architecture는 정적 책임 관계');
    expect(prompt.system).toContain('선택은 operation이 아니며 Agent 수, Goal 수');
    expect(prompt.system).toContain('# Loop Architecture Workflow pattern');
    expect(prompt.system).toContain('generator_validator');
    expect(prompt.system).toContain('hierarchical_delegation');
    expect(prompt.system).toContain('Goal 수나 worker 수만으로 고르지 마세요');
    expect(prompt.system).toContain('기존 Team Agent 중 Goal의 suggested scope를');
    expect(prompt.system).toContain(
      '충족하는 Agent가 없을 때만 run-private dynamic Agent를 제안할 수 있습니다',
    );
    expect(prompt.system).toContain('mission-<role>-<goalId>');
    expect(prompt.system).toContain('<goalId>는 그 step의 goalId와 정확히 같아야 합니다');
    expect(prompt.system).toContain('# Agent Architecture / Agent Swarm 제안');
    expect(prompt.system).toContain(
      'workflowPatternDecision과 agentTopologyProposal은 서로 다른 결정',
    );
    expect(prompt.system).toContain(
      'topologyRequirement가 architecture_only이면 swarmCandidate는 반드시 null',
    );
    expect(prompt.system).toContain('report-only run-private 후보');
    expect(prompt.user).toContain('- ID: mission-1');
    expect(prompt.user).toContain('- 목적: Keep execution reliable.');
    expect(prompt.user).toContain('- 결과물: Validated runtime');
    expect(prompt.user).toContain('- 의존성: The domain contract precedes runtime changes.');
    expect(prompt.user).toContain('1. [goal-1] Workspace runtime refactor');
    expect(prompt.user).toContain('제안 scope: back, review');
  });

  it('keeps prompt material isolated from source mutation', () => {
    const source = input() as MutableGenerateWorkflowPlanInput;
    const prompt = WorkflowPlannerPrompt.from(source);
    source.goals[0]!.suggestedAgentKinds.push('mutated');
    source.teamAgentEntries[0]!.agent.scope.push('mutated');
    source.harnessContext.harnessFlows[0]!.limits.maxCoordination = 99;
    (source.harnessContext.harnessSettings as Record<string, string>)['code.언어 / 런타임'] =
      'mutated';

    const snapshot = prompt.snapshot();

    expect(snapshot.system).toContain('scope: [back, runtime]');
    expect(snapshot.system).toContain('최대 조정: 2');
    expect(snapshot.system).toContain('- 런타임: TypeScript 5.x · Node 22');
    expect(snapshot.user).toContain('제안 scope: back, review');
  });

  it('uses domain defaults when optional workflow planning material is missing', () => {
    const source = input() as MutableGenerateWorkflowPlanInput;
    source.teamAgentEntries[0]!.agent.instructions = undefined;
    source.teamAgentEntries[0]!.policy.preferredProvider = undefined;
    source.harnessContext.harnessSettings = {};
    source.personalOverrides[0]!.preferredModel = undefined;
    source.goals[0]!.suggestedAgentKinds = [];

    const prompt = WorkflowPlannerPrompt.from(source).snapshot();

    expect(prompt.system).toContain('지침: 없음');
    expect(prompt.system).toContain('provider: 팀 기본값');
    expect(prompt.system).toContain('- AI 자동 판단 임계값: 확신도 ≥ 85%');
    expect(prompt.system).toContain('- 런타임: TypeScript 5.x · Node 20');
    expect(prompt.system).toContain('- review: 모델 = 팀 기본값');
    expect(prompt.user).toContain('제안 scope: 없음');
  });
});

describe('WorkflowPlanGenerationResult', () => {
  it('attaches workflow generation identity material to the generated plan body', () => {
    const generated = WorkflowPlanGenerationResult.from({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      source: 'llm',
      plan: planBody(),
    }).snapshot();

    expect(generated).toMatchObject({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      source: 'llm',
      reasoning: 'Use a backend agent and reviewer in parallel.',
      confidence: 0.82,
      risks: ['approval may be needed'],
      warnings: [
        {
          kind: 'low_confidence',
          message: 'Needs review',
          goalId: 'goal-1',
        },
      ],
    });
    expect(generated.steps).toHaveLength(1);
    expect(generated.steps[0]).toMatchObject({
      goalId: 'goal-1',
      agentId: 'agent-backend',
      parallelWith: ['review-step'],
    });
  });

  it('keeps generated workflow plan snapshots isolated from mutation', () => {
    const body = planBody();
    const generated = WorkflowPlanGenerationResult.from({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      source: 'llm',
      plan: body,
    });

    const firstSnapshot = generated.snapshot() as MutableWorkflowPlan;
    firstSnapshot.steps[0]!.parallelWith.push('mutated');
    firstSnapshot.risks.push('mutated');
    firstSnapshot.warnings[0]!.message = 'mutated';
    (firstSnapshot.agentTopologyProposal!.architectureCandidate.agentIds as string[]).push(
      'mutated',
    );

    const secondSnapshot = generated.snapshot();

    expect(secondSnapshot.steps[0]!.parallelWith).toEqual(['review-step']);
    expect(secondSnapshot.risks).toEqual(['approval may be needed']);
    expect(secondSnapshot.warnings[0]!.message).toBe('Needs review');
    expect(secondSnapshot.agentTopologyProposal?.architectureCandidate.agentIds).toEqual([
      'mission-orchestrator',
      'agent-backend',
    ]);
  });
});

describe('WorkflowPlanGenerationRetrySchedule', () => {
  it('owns workflow generation retry attempts and delay material', () => {
    const schedule = WorkflowPlanGenerationRetrySchedule.defaults();
    const firstRead = schedule.attempts() as Array<{ number: number; delayMs: number }>;

    firstRead[0] = { number: 99, delayMs: 99 };

    expect(schedule.maxAttempts()).toBe(3);
    expect(schedule.attempts()).toEqual([
      { number: 1, delayMs: 0 },
      { number: 2, delayMs: 1000 },
      { number: 3, delayMs: 2000 },
    ]);
    expect(WorkflowPlanGenerationRetrySchedule.fromDelays([0, -1, 5]).attempts()).toEqual([
      { number: 1, delayMs: 0 },
      { number: 2, delayMs: 0 },
      { number: 3, delayMs: 5 },
    ]);
  });

  it('selects immediate and delayed retry wait paths as domain material', () => {
    type RetryDelayPath =
      | { readonly path: 'immediate' }
      | { readonly path: 'delayed'; readonly delayMs: number };

    const immediate = WorkflowPlanGenerationRetryDelay.fromAttempt({
      number: 1,
      delayMs: -10,
    }).select<RetryDelayPath>({
      immediate: () => ({ path: 'immediate' as const }),
      delayed: delayMs => ({ path: 'delayed' as const, delayMs }),
    });
    const delayed = WorkflowPlanGenerationRetryDelay.fromAttempt({
      number: 2,
      delayMs: 250,
    }).select<RetryDelayPath>({
      immediate: () => ({ path: 'immediate' as const }),
      delayed: delayMs => ({ path: 'delayed' as const, delayMs }),
    });

    expect(immediate).toEqual({ path: 'immediate' });
    expect(delayed).toEqual({ path: 'delayed', delayMs: 250 });
  });
});

describe('WorkflowPlanFallback', () => {
  it('creates fallback workflow plan material from suggested agent kinds', () => {
    const fallback = WorkflowPlanFallback.from({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      goals: input().goals,
      entries: input().teamAgentEntries,
    }).snapshot();

    expect(fallback).toMatchObject({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      source: 'fallback',
      reasoning: 'LLM 불가, suggestedAgentKinds 기반 자동 배치',
      confidence: 0.5,
      risks: ['LLM 정제 미적용'],
      warnings: [],
    });
    expect(fallback.steps).toEqual([
      {
        goalId: 'goal-1',
        agentId: 'agent-backend',
        agentRole: 'back',
        parallelWith: [],
        trigger: 'approval_required',
        decisionGate: 'confirm',
        reasoning: 'suggestedAgentKinds 기반 폴백',
      },
    ]);
  });

  it('uses plan fallback role when suggested agent kind is not a work area', () => {
    const source = input() as MutableGenerateWorkflowPlanInput;
    source.goals[0]!.suggestedAgentKinds = ['unknown'];

    const fallback = WorkflowPlanFallback.from({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      goals: source.goals,
      entries: source.teamAgentEntries,
    }).snapshot();

    expect(fallback.steps[0]).toMatchObject({
      agentId: 'plan-agent',
      agentRole: 'plan',
      trigger: 'upstream_complete',
      decisionGate: 'auto',
    });
  });

  it('keeps fallback workflow snapshots isolated from mutation', () => {
    const fallback = WorkflowPlanFallback.from({
      missionId: 'mission-1',
      generatedAt: '2026-07-01T00:00:00.000Z',
      goals: input().goals,
      entries: input().teamAgentEntries,
    });

    const firstSnapshot = fallback.snapshot() as MutableWorkflowPlan;
    firstSnapshot.steps[0]!.parallelWith.push('mutated');
    firstSnapshot.risks.push('mutated');

    const secondSnapshot = fallback.snapshot();

    expect(secondSnapshot.steps[0]!.parallelWith).toEqual([]);
    expect(secondSnapshot.risks).toEqual(['LLM 정제 미적용']);
  });
});

type MutableWorkflowPlan = Omit<WorkflowPlan, 'steps' | 'risks' | 'warnings'> & {
  steps: Array<
    Omit<WorkflowPlan['steps'][number], 'parallelWith'> & {
      parallelWith: string[];
    }
  >;
  risks: string[];
  warnings: Array<{
    kind: WorkflowPlan['warnings'][number]['kind'];
    message: string;
    goalId?: string;
  }>;
};

function planBody(): GeneratedWorkflowPlanBody {
  return {
    reasoning: 'Use a backend agent and reviewer in parallel.',
    confidence: 0.82,
    steps: [
      {
        goalId: 'goal-1',
        agentId: 'agent-backend',
        agentRole: 'back',
        parallelWith: ['review-step'],
        trigger: 'always',
        decisionGate: 'confirm',
        harnessFlowId: 'flow-review',
        reasoning: 'Backend owns implementation.',
      },
    ],
    risks: ['approval may be needed'],
    warnings: [
      {
        kind: 'low_confidence',
        message: 'Needs review',
        goalId: 'goal-1',
      },
    ],
    agentTopologyProposal: {
      architectureCandidate: {
        candidateId: 'mission-architecture:mission-1',
        kind: 'run_private_candidate',
        patternBinding: 'primary',
        aggregationOwnerAgentId: 'mission-orchestrator',
        roleIds: ['mission-orchestrator', 'back'],
        agentIds: ['mission-orchestrator', 'agent-backend'],
        relations: [
          {
            fromAgentId: 'agent-backend',
            toAgentId: 'mission-orchestrator',
            kind: 'handoff',
          },
        ],
        rationale: 'one bounded implementation role',
      },
      swarmCandidate: null,
      dynamicAgentBlueprints: [],
    },
  };
}
