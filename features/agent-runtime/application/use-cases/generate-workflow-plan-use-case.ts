import type { WorkflowAIClient } from '../ports/outbound/workflow-ai-client.js';
import { WORKFLOW_PLAN_SCHEMA } from '../ports/outbound/workflow-ai-client-schema.js';

// ── Domain types ──────────────────────────────────────────────────────────────

export type WorkAreaRole = 'plan' | 'design' | 'front' | 'back'
                         | 'data' | 'devops' | 'review' | 'doc';

export type WorkflowPlanTrigger = 'always' | 'upstream_complete' | 'approval_required';
export type WorkflowPlanGate    = 'auto' | 'confirm';

export interface WorkflowPlanStep {
  goalId:         string;
  agentId:        string;
  agentRole:      WorkAreaRole;
  parallelWith:   string[];
  trigger:        WorkflowPlanTrigger;
  decisionGate:   WorkflowPlanGate;
  harnessFlowId?: string;
  reasoning:      string;
}

export interface WorkflowWarning {
  kind:    'scope_gap' | 'no_harness_flow' | 'low_confidence' | 'cycle_detected';
  message: string;
  goalId?: string;
}

export interface WorkflowPlan {
  missionId:   string;
  generatedAt: string;
  source:      'llm' | 'fallback' | 'manual';
  reasoning:   string;
  steps:       WorkflowPlanStep[];
  confidence:  number;
  risks:       string[];
  warnings:    WorkflowWarning[];
}

// ── Input types ───────────────────────────────────────────────────────────────

export interface GoalSummaryItem {
  goalId: string;
  title: string;
  category: string;
  suggestedAgentKinds: string[];
}

export interface HarnessFlowItem {
  id: string;
  from: string;
  to: string;
  trigger: string;
  reviewGate: string;
  limits: { maxCoordination: number };
}

export interface HarnessContextItem {
  harnessFlows: HarnessFlowItem[];
  harnessSettings: Record<string, string>;
}

export interface AgentEntryItem {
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
}

export interface PersonalOverrideItem {
  agentRole: WorkAreaRole;
  preferredModel?: string;
}

export interface GenerateWorkflowPlanInput {
  missionId: string;
  goals: GoalSummaryItem[];
  teamAgentEntries: AgentEntryItem[];
  harnessContext: HarnessContextItem;
  personalOverrides: PersonalOverrideItem[];
  model?: string;
  provider?: string;
}

// ── Retry config ──────────────────────────────────────────────────────────────

const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [0, 1000, 2000] as const;

// ── Domain error ──────────────────────────────────────────────────────────────

export class WorkflowGenerationError extends Error {
  constructor(
    message: string,
    public readonly cause: unknown,
    public readonly attempts: number,
  ) {
    super(message);
    this.name = 'WorkflowGenerationError';
  }
}

// ── Options ───────────────────────────────────────────────────────────────────

export interface GenerateWorkflowPlanOptions {
  onAttempt?: (attempt: number, maxAttempts: number) => void;
}

// ── Use-case factory ──────────────────────────────────────────────────────────

export function createGenerateWorkflowPlanUseCase(aiClient: WorkflowAIClient) {
  return {
    async execute(
      input: GenerateWorkflowPlanInput,
      options: GenerateWorkflowPlanOptions = {},
    ): Promise<WorkflowPlan> {
      const { system, user } = buildWorkflowPlannerPrompt(input);
      let lastError: unknown;

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        if (RETRY_DELAYS_MS[attempt - 1]! > 0) {
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS_MS[attempt - 1]));
        }

        options.onAttempt?.(attempt, MAX_RETRIES);

        try {
          const raw = await aiClient.generateStructured<
            Omit<WorkflowPlan, 'missionId' | 'generatedAt' | 'source'>
          >({
            system,
            user,
            schema: WORKFLOW_PLAN_SCHEMA as Record<string, unknown>,
            model: input.model,
            provider: input.provider,
          });
          return {
            missionId:   input.missionId,
            generatedAt: new Date().toISOString(),
            source:      'llm',
            ...raw,
          };
        } catch (err) {
          lastError = err;
        }
      }

      throw new WorkflowGenerationError(
        `워크플로를 생성하지 못했습니다. AI가 ${MAX_RETRIES}회 시도 후 응답하지 않았습니다.`,
        lastError,
        MAX_RETRIES,
      );
    },
  };
}

// ── Fallback plan — only called explicitly by the user, never auto-triggered ──

export function buildFallbackPlan(
  goals: GoalSummaryItem[],
  entries: AgentEntryItem[],
  missionId: string,
): WorkflowPlan {
  const steps: WorkflowPlanStep[] = goals.map(g => {
    const role = toWorkAreaRole(g.suggestedAgentKinds[0]) ?? 'plan';
    const entry = entries.find(e => e.agent.scope.includes(role));
    return {
      goalId:       g.goalId,
      agentId:      entry?.agent.id ?? `${role}-agent`,
      agentRole:    role,
      parallelWith: [],
      trigger:      entry?.policy.requiresApproval ? 'approval_required' : 'upstream_complete',
      decisionGate: entry?.policy.requiresApproval ? 'confirm' : 'auto',
      reasoning:    'suggestedAgentKinds 기반 폴백',
    };
  });

  return {
    missionId,
    generatedAt: new Date().toISOString(),
    source:      'fallback',
    reasoning:   'LLM 불가, suggestedAgentKinds 기반 자동 배치',
    steps,
    confidence:  0.5,
    risks:       ['LLM 정제 미적용'],
    warnings:    [],
  };
}

// ── Prompt builder ────────────────────────────────────────────────────────────

function buildWorkflowPlannerPrompt(input: GenerateWorkflowPlanInput): { system: string; user: string } {
  const system = `당신은 AI 에이전트 워크플로 설계자입니다.
주어진 에이전트 설정과 Goal 목록을 분석해 최적의 실행 계획을 JSON으로 반환하세요.

# 사용 가능한 에이전트
${input.teamAgentEntries.map(e => `- ID: ${e.agent.id}  scope: [${e.agent.scope.join(', ')}]
  지침: ${e.agent.instructions?.slice(0, 120) ?? '없음'}
  정책: requiresApproval=${e.policy.requiresApproval}, allowModelOverride=${e.policy.allowModelOverride}
  모델: ${e.policy.preferredModel}  provider: ${e.policy.preferredProvider ?? '팀 기본값'}`).join('\n')}

# 등록된 Harness Flow
${input.harnessContext.harnessFlows.map(f => `- ID: ${f.id}  ${f.from} → ${f.to}
  트리거: ${f.trigger}  게이트: ${f.reviewGate}  최대 조정: ${f.limits.maxCoordination}`).join('\n')}

# 실행 환경 제약
- AI 자동 판단 임계값: ${input.harnessContext.harnessSettings['judge.결정 자동화'] ?? '확신도 ≥ 85%'}
- 런타임: ${input.harnessContext.harnessSettings['code.언어 / 런타임'] ?? 'TypeScript 5.x · Node 20'}

# 개인 선호
${input.personalOverrides.map(o => `- ${o.agentRole}: 모델 = ${o.preferredModel ?? '팀 기본값'}`).join('\n')}`;

  const user = `# 미션 ID: ${input.missionId}
${input.goals.map((g, i) => `${i + 1}. [${g.goalId}] ${g.title}
   카테고리: ${g.category}  제안 scope: ${g.suggestedAgentKinds.join(', ') || '없음'}`).join('\n')}`;

  return { system, user };
}

function toWorkAreaRole(kind: string | undefined): WorkAreaRole | undefined {
  const roles: WorkAreaRole[] = ['plan', 'design', 'front', 'back', 'data', 'devops', 'review', 'doc'];
  return roles.includes(kind as WorkAreaRole) ? (kind as WorkAreaRole) : undefined;
}
