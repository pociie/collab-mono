import { describe, expect, it } from 'vitest';
import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type { PersonalAgentSettingsDto, TeamAgentSettingsDto } from '@collab/app-admin';
import { mergeWorkflow } from './merge-workflow';

const fallbackPlan: WorkflowPlan = {
  missionId: 'mission-1',
  generatedAt: '2026-10-27T00:00:00.000Z',
  source: 'fallback',
  reasoning: 'mission goal binding',
  confidence: 0.5,
  risks: [],
  warnings: [],
  steps: [
    {
      goalId: 'goal-1',
      agentId: 'data-agent',
      agentRole: 'data',
      parallelWith: [],
      trigger: 'upstream_complete',
      decisionGate: 'auto',
      reasoning: 'suggested role',
    },
  ],
};

const team: TeamAgentSettingsDto = {
  teamId: 'team-1',
  defaultModel: 'codex-mini-latest',
  modelProviders: [
    { id: 'claude', kind: 'anthropic', models: ['claude-sonnet'] },
    { id: 'codex', kind: 'openai', models: ['codex-mini-latest', 'gpt-5.6-sol'] },
  ],
  entries: [],
  declarations: [],
};

const personal: PersonalAgentSettingsDto = {
  userId: 'user-1',
  overrides: [],
  modelAuth: [
    {
      providerId: 'codex',
      connectionMethod: 'cli',
      credentialStatus: 'ready',
      authenticated: true,
      selectedModel: 'gpt-5.6-sol',
    },
  ],
};

describe('mergeWorkflow', () => {
  it('binds a fallback goal to a run-private dynamic agent and the executable runtime model', () => {
    const [step] = mergeWorkflow(
      fallbackPlan,
      [{ id: 'goal-1', title: '기준별 통계 산출' }],
      team,
      personal,
    );

    expect(step).toMatchObject({
      goalId: 'goal-1',
      agentId: 'data-agent',
      agentRole: 'data',
      provider: 'codex',
      model: 'gpt-5.6-sol',
      validationStatus: 'approved',
    });
    expect(step?.systemPrompt).toContain('Run-private dynamic data agent');
    expect(step?.systemPrompt).toContain('기준별 통계 산출');
  });

  it('does not admit an unknown LLM agent without a configured instruction', () => {
    const [step] = mergeWorkflow(
      { ...fallbackPlan, source: 'llm' },
      [{ id: 'goal-1', title: '기준별 통계 산출' }],
      team,
      personal,
    );

    expect(step?.validationStatus).toBe('blocked');
    expect(step?.systemPrompt).toBe('');
  });

  it('materializes a server-qualified dynamic AI agent as a bounded run-private step', () => {
    const plan: WorkflowPlan = {
      ...fallbackPlan,
      source: 'llm',
      steps: fallbackPlan.steps.map(step => ({ ...step, agentId: 'dynamic-data-researcher' })),
    };

    const [step] = mergeWorkflow(
      plan,
      [{ id: 'goal-1', title: '기준별 통계 산출' }],
      team,
      personal,
    );

    expect(step).toMatchObject({
      agentId: 'dynamic-data-researcher',
      provider: 'codex',
      model: 'gpt-5.6-sol',
      validationStatus: 'approved',
    });
    expect(step?.systemPrompt).toContain('Run-private dynamic data agent');
  });
});
