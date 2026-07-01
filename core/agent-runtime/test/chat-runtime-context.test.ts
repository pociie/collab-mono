import { describe, expect, it } from 'vitest';
import {
  budgetItemsFromRuntimeContext,
  compactChatRuntimeContextRefs,
  confidenceTransitionSummary,
  createChatRuntimeManifestSnapshot,
  inferChatRuntimeTaskClass,
  loadedContextItemsFromRuntimeContext,
} from '../application/index.js';

describe('chat runtime context', () => {
  it('compacts oversized runtime context refs without dropping the ref identity', () => {
    const content = 'a'.repeat(50_000);
    const result = compactChatRuntimeContextRefs([{
      kind: 'workspace_file',
      path: 'src/App.tsx',
      name: 'App.tsx',
      content,
    }]);

    expect(result.compactedKinds).toEqual(['explicitFileRefs']);
    expect(result.refs[0]).toMatchObject({
      kind: 'workspace_file',
      path: 'src/App.tsx',
      truncated: true,
    });
    expect(result.refs[0].content?.length).toBeLessThan(content.length);
  });

  it('creates budget usage and loaded-context summaries from runtime refs', () => {
    const refs = [{
      kind: 'mission_doc' as const,
      id: 'mission-1',
      label: 'Mission',
      body: 'mission body',
      excerpt: 'mission',
    }];

    expect(budgetItemsFromRuntimeContext(refs, 'agent instructions')).toEqual([
      { kind: 'agentInstructions', chars: 18 },
      { kind: 'explicitFileRefs', chars: 12 },
    ]);
    expect(loadedContextItemsFromRuntimeContext({
      workspacePath: '/workspace',
      agent: { id: 'planner', name: 'Planner', instructions: 'Plan carefully.' },
      contextRefs: refs,
    })).toMatchObject([
      { kind: 'workspace_root', label: '연결된 워크스페이스 루트', path: '/workspace' },
      { kind: 'agent_instruction', label: 'Planner 지침' },
      { kind: 'mission_doc', label: 'Mission', excerpt: 'mission' },
    ]);
  });
});

describe('chat runtime confidence', () => {
  it('infers task class and transition summary from execution context', () => {
    expect(inferChatRuntimeTaskClass({
      intent: 'model_response',
      agentScope: ['design'],
    })).toBe('ui_design');

    expect(confidenceTransitionSummary({
      score: 0.42,
      threshold: 0.7,
      decision: 'request_context',
      action: 'request_context',
      recommendedAgents: ['reviewer'],
    })).toBe('신뢰도 42%가 기준 70%보다 낮아 추가 컨텍스트 요청로 전환합니다. · 후보 reviewer');
  });
});

describe('chat runtime manifest', () => {
  it('materializes runtime manifest from agent, profile, handoff, and context', () => {
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-1',
      runId: 'run-1',
      providerId: 'codex',
      model: 'o4-mini',
      workspacePath: '/workspace',
      instructions: 'system',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      agent: {
        id: 'frontend',
        name: 'Frontend Agent',
        instructions: 'Build UI',
        skills: ['react'],
        mcps: ['filesystem'],
        initScript: 'npm test',
      },
      contextRefs: [{ kind: 'workspace_file', path: 'src/App.tsx', name: 'App.tsx', content: 'content' }],
      handoffFlow: {
        id: 'front-review',
        fromAgentId: 'frontend',
        toAgentId: 'review',
        spec: { trigger: 'review', context: 'diff' },
        policy: { maxSessionWait: 'PT5M', maxCoordination: 2 },
        confidencePolicy: { threshold: 0.7, spawnBudgetHint: 1, lowConfidenceAction: 'add_review_agent' },
      },
      agentRuntimeProfile: {
        kind: 'collab-agent-runtime-profile',
        version: 1,
        scope: 'personal',
        profileId: 'active',
        generatedAt: '2026-06-28T00:00:00.000Z',
        activeTeamId: 'product',
        activeProjectId: 'workspace',
        assignedWorkAreaIds: ['front'],
        overrides: [{ agentRole: 'front' }],
        modelConnections: [{ providerId: 'openai', authenticated: true }],
      },
    });

    expect(manifest).toMatchObject({
      id: 'manifest-1',
      runId: 'run-1',
      toolPolicy: '{"workspaceEdit":"proposalOnly"}',
      skills: [{ name: 'react', source: 'team-settings' }],
      mcps: [{ name: 'filesystem', transport: 'stdio' }],
      initScripts: ['team-settings:initScript'],
      handoff: { flowId: 'front-review', fromAgentId: 'frontend', toAgentId: 'review' },
      agentProfile: { activeTeamId: 'product', authenticatedModelCount: 1 },
    });
  });
});
